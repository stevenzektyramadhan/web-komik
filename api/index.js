// ============================================================
// Proxy serverless Vercel untuk SoftKomik (sumber utama),
// MangaDex, dan gambar Komiku.
// ------------------------------------------------------------
// SoftKomik:
//   /api/softkomik/list?page=&limit=&sortBy=&type=&status=&genre=&name=
//       → SSR softkomik.app (/komik/library atau /komik?name=), fallback API v2
//   /api/softkomik/detail/{slug}
//       → SSR softkomik.app/{slug}; data __NEXT_DATA__ dienkripsi
//         (_stk, AES-256-CBC) lalu didekripsi; fallback mirror v2.
//   /api/softkomik/chapter/{slug}/{chapter}
//       → SSR chapter; daftar gambar dari imgList atau API imgs v2.
//   /api/softkomik-img/{path}?base=image|psy1
//       → proxy gambar (wajib Referer https://softkomik.app/ +
//         User-Agent browser; tanpa itu CDN memberi trap redirect).
//
// MangaDex (legacy):
//   /api/mangadex/*   → api.mangadex.org
//   /api/img/*        → uploads.mangadex.org
//   /api/komiku-img/* → img.komiku.org (legacy, upstream mati)
//
// Satu fungsi di api/index.js + rewrite vercel.json:
//   { "source": "/api/(.*)", "destination": "/api/index" }
// ============================================================

import crypto from 'node:crypto';

const API_ORIGIN = 'https://api.mangadex.org';
const UPLOADS_ORIGIN = 'https://uploads.mangadex.org';
const KOMIKU_IMG_ORIGIN = 'https://img.komiku.org';

const SOFTKOMIK_WEB = 'https://softkomik.app';
const SOFTKOMIK_MIRROR = 'https://v2.softkomik.online';
const SOFTKOMIK_API = 'https://v2.softkomik.org';
const SOFTKOMIK_IMAGE_CDN = 'https://image.komik.im/softkomik';
const SOFTKOMIK_PSY_CDN = 'https://psy1.komik.im';
const SOFTKOMIK_IMAGE_ID = 'T4Kmwztku';
const SOFTKOMIK_PASSPHRASE = 'nYTInq9MwR4pWa8yeXtu/2iO3t9nGP65WHpWEvqpEdU=';
const SOFTKOMIK_COVER_CDN = 'https://cover.softdevices.my.id/softkomik-cover';
const SOFTKOMIK_SSR_PAGE_SIZE = 24;

const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const SOFT_WEB_HEADERS = {
  'User-Agent': BROWSER_UA,
  Accept: 'application/json',
  'Content-Type': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
  Origin: SOFTKOMIK_WEB,
  Referer: `${SOFTKOMIK_WEB}/`,
};

const IMAGE_ACCEPT =
  'image/avif,image/webp,image/apng,image/jpeg,image/png,*/*;q=0.8';

const stripPath = (req) => {
  let raw = req.url;
  if (raw.startsWith('http')) {
    try {
      const parsed = new URL(raw);
      raw = parsed.pathname + (parsed.search || '');
    } catch {
      raw = req.url;
    }
  }
  return raw;
};

// Pilih origin target berdasarkan prefix path request (legacy proxy).
const route = (path) => {
  if (path.startsWith('/api/mangadex')) {
    return { origin: API_ORIGIN, rest: path.slice('/api/mangadex'.length) || '/' };
  }
  if (path.startsWith('/api/img')) {
    return { origin: UPLOADS_ORIGIN, rest: path.slice('/api/img'.length) || '/' };
  }
  if (path.startsWith('/api/komiku-img')) {
    return { origin: KOMIKU_IMG_ORIGIN, rest: path.slice('/api/komiku-img'.length) || '/' };
  }
  return null;
};

// ---------------- Response helpers (Vercel & Node/Vite) ----------------

const setCors = (res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
};

const send = (res, status, body, headers = {}) => {
  res.statusCode = status;
  setCors(res);
  Object.entries(headers).forEach(([key, value]) => {
    res.setHeader(key, value);
  });
  res.end(body);
};

const sendJson = (res, status, payload) => {
  send(res, status, JSON.stringify(payload), {
    'Content-Type': 'application/json; charset=utf-8',
  });
};

const apiError = (status, message, code) => {
  const error = new Error(message);
  error.statusCode = status;
  error.code = code;
  return error;
};

const decodePart = (value) => {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
};

// ---------------- Fetch & timeout ----------------

const fetchWithTimeout = async (url, options = {}, timeoutMs = 15000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

// ---------------- SoftKomik session ----------------

let softSession = null;

const cleanToken = (token) => {
  const raw = String(token || '').split('=')[0];
  const remainder = raw.length % 4;
  return remainder ? raw.padEnd(raw.length + (4 - remainder), '=') : raw;
};

const cleanSign = (sign) => String(sign || '').split('|')[0].slice(0, 64);

const getSetCookies = (response) => {
  if (typeof response.headers.getSetCookie === 'function') {
    return response.headers.getSetCookie();
  }
  const raw = response.headers.get('set-cookie');
  if (!raw) return [];
  return raw.split(/,(?=[^;]+=)/);
};

const cookieHeaderFrom = (response) =>
  getSetCookies(response)
    .map((cookie) => cookie.split(';')[0].trim())
    .filter(Boolean)
    .join('; ');

const getSoftSession = async (force = false) => {
  if (!force && softSession && softSession.ex > Date.now() + 60_000) {
    return softSession;
  }

  // 1. Ambil cookie sesi dari halaman depan.
  const home = await fetchWithTimeout(
    `${SOFTKOMIK_WEB}/`,
    {
      headers: {
        'User-Agent': BROWSER_UA,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    },
    15000
  );
  const cookies = cookieHeaderFrom(home);
  const withCookies = (headers = {}) =>
    cookies ? { ...headers, Cookie: cookies } : headers;

  // 2. /api/me (404 wajar untuk tamu; tujuannya memastikan cookie terpasang).
  try {
    await fetchWithTimeout(
      `${SOFTKOMIK_WEB}/api/me`,
      {
        headers: withCookies({
          ...SOFT_WEB_HEADERS,
          Accept: 'application/json, text/plain, */*',
        }),
      },
      10000
    );
  } catch {
    // abaikan — tetap lanjut ke endpoint sesi
  }

  // 3. Ambil token & sign.
  const sessionResponse = await fetchWithTimeout(
    `${SOFTKOMIK_WEB}/api/session/aksjkas`,
    { headers: withCookies(SOFT_WEB_HEADERS) },
    15000
  );
  if (!sessionResponse.ok) {
    throw new Error(`Gagal membuka sesi SoftKomik (${sessionResponse.status})`);
  }
  const data = await sessionResponse.json();
  if (!data?.token || !data?.sign) {
    throw new Error('Sesi SoftKomik tidak valid');
  }
  softSession = {
    token: data.token,
    sign: data.sign,
    ex: Number(data.ex) || Date.now() + 60 * 60 * 1000,
  };
  return softSession;
};

const softApiFetch = async (path, attempt = 0) => {
  const session = await getSoftSession(attempt > 0);
  const headers = {
    ...SOFT_WEB_HEADERS,
    'X-Token': cleanToken(session.token),
    'X-Sign': cleanSign(session.sign),
  };
  const response = await fetchWithTimeout(
    `${SOFTKOMIK_API}${path}`,
    { headers },
    15000
  );
  if ([401, 403, 404].includes(response.status) && attempt === 0) {
    softSession = null;
    return softApiFetch(path, 1);
  }
  if (!response.ok) {
    throw new Error(`SoftKomik API error: ${response.status}`);
  }
  return response.json();
};

// ---------------- SoftKomik data helpers ----------------

// SoftKomik menulis chapter < 100 dengan 3 digit (050, 010). Beberapa data
// punya typo 4 digit (mis. "0010" untuk chapter 10) → normalisasi ke 3 digit.
const normalizeChapter = (value) => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const match = raw.match(/^0*(\d+)(\..*)?(.*)$/);
  if (!match) return raw;
  return `${match[1].padStart(3, '0')}${match[2] || ''}${match[3] || ''}`;
};

const displayChapter = (value) => {
  const normalized = normalizeChapter(value);
  const match = normalized.match(/^0+(\d.*)$/);
  return match ? match[1] : normalized;
};

const extractNextData = (html) => {
  const match = html.match(
    /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
  );
  if (!match) throw new Error('Data halaman tidak ditemukan');
  return JSON.parse(match[1]);
};

const evpBytesToKey = (passphrase, salt, keyLen, ivLen) => {
  const passBuf = Buffer.from(passphrase, 'utf8');
  let derived = Buffer.alloc(0);
  let previous = Buffer.alloc(0);
  while (derived.length < keyLen + ivLen) {
    previous = crypto
      .createHash('md5')
      .update(Buffer.concat([previous, passBuf, salt]))
      .digest();
    derived = Buffer.concat([derived, previous]);
  }
  return {
    key: derived.subarray(0, keyLen),
    iv: derived.subarray(keyLen, keyLen + ivLen),
  };
};

// Decrypt pageProps._stk (CryptoJS AES-256-CBC, format OpenSSL "Salted__").
const decryptSoftPayload = (stk) => {
  const raw = Buffer.from(String(stk), 'base64');
  if (raw.subarray(0, 8).toString('latin1') !== 'Salted__') {
    throw new Error('Format data SoftKomik tidak dikenal');
  }
  const salt = raw.subarray(8, 16);
  const ciphertext = raw.subarray(16);
  const { key, iv } = evpBytesToKey(SOFTKOMIK_PASSPHRASE, salt, 32, 16);
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  const plain = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(plain.toString('utf8'));
};

const fetchSoftPageProps = async (urlPath) => {
  const targets = [`${SOFTKOMIK_WEB}${urlPath}`, `${SOFTKOMIK_MIRROR}${urlPath}`];
  let lastError = null;
  for (const target of targets) {
    try {
      const response = await fetchWithTimeout(
        target,
        {
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
          },
        },
        15000
      );
      if (!response.ok) {
        lastError = response.status === 404
          ? apiError(404, 'Data tidak ditemukan', 'NOT_FOUND')
          : apiError(502, 'Koneksi ke sumber komik sedang bermasalah', 'UPSTREAM_ERROR');
        continue;
      }
      const html = await response.text();
      const nextData = extractNextData(html);
      const pageProps = nextData?.props?.pageProps;
      if (!pageProps) throw new Error('Data SoftKomik tidak ditemukan');
      if (pageProps._stk) return decryptSoftPayload(pageProps._stk);
      return pageProps;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError || new Error('Gagal mengambil halaman SoftKomik');
};

const normalizeSlug = (raw) => {
  const slug = decodePart(raw || '').trim();
  if (!slug || slug.includes('/') || slug.includes('..')) {
    throw apiError(400, 'Slug komik tidak valid');
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(slug)) {
    throw apiError(400, 'Slug komik tidak valid');
  }
  return slug;
};

const normalizeChapterParam = (raw) => {
  const value = normalizeChapter(decodePart(raw || '').trim());
  if (!value || value.includes('/') || value.includes('..') || !/^[0-9A-Za-z._-]+$/.test(value)) {
    throw apiError(400, 'Nomor chapter tidak valid');
  }
  return value;
};

const normalizeCover = (gambar) => {
  if (!gambar) return '';
  if (/^https?:\/\//i.test(gambar)) return gambar;
  return `${SOFTKOMIK_COVER_CDN}/${String(gambar).replace(/^\/+/, '')}`;
};

const normalizeListedManga = (item) => {
  const slug = item?.title_slug || item?.slug || '';
  return {
    id: slug,
    slug,
    title: item?.title || 'Tanpa Judul',
    cover: normalizeCover(item?.gambar || item?.cover),
    type: item?.type || '',
    status: item?.status || '',
    year: item?.tahun || item?.year || '',
    latestChapter: item?.latest_chapter ?? item?.latestChapter ?? '',
    updatedAt: item?.updated_at || '',
  };
};

const normalizeDetailManga = (detail, slug) => {
  const altTitles = String(detail?.title_alt || '')
    .split(' / ')
    .map((title) => title.trim())
    .filter(Boolean)
    .slice(0, 5);
  return {
    id: detail?.title_slug || slug,
    slug: detail?.title_slug || slug,
    title: detail?.title || 'Tanpa Judul',
    altTitles,
    description: detail?.sinopsis || detail?.description || '',
    cover: normalizeCover(detail?.gambar),
    year: detail?.tahun || detail?.year || '',
    status: String(detail?.status || '').toLowerCase(),
    originalLanguage: detail?.type || '',
    type: detail?.type || '',
    authors: detail?.author ? [detail.author] : [],
    artists: [],
    genres: Array.isArray(detail?.Genre) ? detail.Genre : [],
    rating: detail?.rating?.value ?? detail?.rating ?? null,
  };
};

const normalizeChapterList = (rawList) => {
  const seen = new Set();
  const chapters = [];
  for (const item of Array.isArray(rawList) ? rawList : []) {
    const raw = typeof item === 'string' ? item : item?.chapter;
    const id = normalizeChapter(raw);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    chapters.push({ id, chapter: displayChapter(id), title: '' });
  }
  return chapters;
};

const chapterFromRef = (ref) => {
  if (!ref) return '';
  if (Array.isArray(ref)) return ref[0]?.chapter ?? '';
  return ref.chapter ?? '';
};

const fetchSoftChapterList = async (slug) => {
  const json = await softApiFetch(
    `/komik/${encodeURIComponent(slug)}/chapter?limit=9999999`
  );
  return Array.isArray(json?.chapter) ? json.chapter : [];
};

const buildSoftListSsrPath = (ssrPage, { sortBy, type, status, genre, name }) => {
  const params = new URLSearchParams();
  if (name) {
    params.set('name', name);
    params.set('page', String(ssrPage));
    return `/komik?${params.toString()}`;
  }
  params.set('page', String(ssrPage));
  params.set('sortBy', sortBy);
  if (type) params.set('type', type);
  if (status) params.set('status', status);
  if (genre) params.set('genre', genre);
  return `/komik/library?${params.toString()}`;
};

const fetchSoftListSsrPage = async (ssrPage, filters) => {
  const pageProps = await fetchSoftPageProps(buildSoftListSsrPath(ssrPage, filters));
  const payload = pageProps?.libData || pageProps?.initialData || pageProps?.data;
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error('Data daftar SoftKomik tidak ditemukan');
  }
  return {
    page: Number(payload.page) || ssrPage,
    maxPage: Math.max(1, Number(payload.maxPage) || 1),
    data: payload.data,
  };
};

const fetchSoftListSsr = async ({ page, limit, sortBy, type, status, genre, name }) => {
  const filters = { sortBy, type, status, genre, name };
  const start = (page - 1) * limit;
  const end = start + limit;
  const firstSsrPage = Math.floor(start / SOFTKOMIK_SSR_PAGE_SIZE) + 1;
  const lastSsrPage = Math.floor((end - 1) / SOFTKOMIK_SSR_PAGE_SIZE) + 1;

  const first = await fetchSoftListSsrPage(firstSsrPage, filters);
  const ssrMaxPage = first.maxPage;

  let combined = first.data;
  let finalPageData = first.data;
  let fetchedLastSsrPage = firstSsrPage;
  const targetLastSsrPage = Math.min(lastSsrPage, ssrMaxPage);

  if (targetLastSsrPage > firstSsrPage) {
    const extraPromises = [];
    for (let p = firstSsrPage + 1; p <= targetLastSsrPage; p += 1) {
      extraPromises.push(fetchSoftListSsrPage(p, filters));
    }
    const extras = await Promise.all(extraPromises);
    for (const extra of extras) {
      combined = combined.concat(extra.data);
      finalPageData = extra.data;
      fetchedLastSsrPage = extra.page;
    }
  }

  const sliceStart = start - (firstSsrPage - 1) * SOFTKOMIK_SSR_PAGE_SIZE;
  const items =
    firstSsrPage > ssrMaxPage ? [] : combined.slice(sliceStart, sliceStart + limit);
  const maxPage =
    fetchedLastSsrPage === ssrMaxPage
      ? Math.max(
          1,
          Math.ceil(
            ((ssrMaxPage - 1) * SOFTKOMIK_SSR_PAGE_SIZE + finalPageData.length) / limit
          )
        )
      : Math.max(1, Math.ceil((ssrMaxPage * SOFTKOMIK_SSR_PAGE_SIZE) / limit));

  return { page, maxPage, data: items };
};

// ---------------- SoftKomik handlers ----------------

const handleSoftList = async (res, searchParams) => {
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(
    40,
    Math.max(1, parseInt(searchParams.get('limit') || '24', 10) || 24)
  );
  const requestedSort = searchParams.get('sortBy') || 'newKomik';
  const sortBy = ['newKomik', 'popular', 'new'].includes(requestedSort)
    ? requestedSort
    : 'newKomik';
  const type = (searchParams.get('type') || '').trim();
  const status = (searchParams.get('status') || '').trim();
  const genre = (searchParams.get('genre') || '').trim();
  const name = (searchParams.get('name') || '').trim();

  try {
    const ssrResult = await fetchSoftListSsr({
      page,
      limit,
      sortBy,
      type,
      status,
      genre,
      name,
    });
    sendJson(res, 200, {
      page: ssrResult.page,
      maxPage: ssrResult.maxPage,
      data: ssrResult.data.map(normalizeListedManga),
    });
    return;
  } catch (ssrError) {
    try {
      const upstream = new URLSearchParams();
      upstream.set('page', String(page));
      upstream.set('limit', String(limit));
      upstream.set('sortBy', sortBy);
      if (type) upstream.set('type', type);
      if (status) upstream.set('status', status);
      if (genre) upstream.set('genre', genre);
      if (name) upstream.set('name', name);

      const json = await softApiFetch(`/komik?${upstream.toString()}`);
      sendJson(res, 200, {
        page: Number(json?.page) || page,
        maxPage: Number(json?.maxPage) || 1,
        data: (Array.isArray(json?.data) ? json.data : []).map(normalizeListedManga),
      });
      return;
    } catch {
      throw ssrError;
    }
  }
};

const handleSoftDetail = async (res, rawSlug) => {
  const slug = normalizeSlug(rawSlug);
  const page = await fetchSoftPageProps(`/${encodeURIComponent(slug)}`);
  const detail = page?.data;
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)) {
    throw apiError(404, 'Komik tidak ditemukan', 'NOT_FOUND');
  }

  let rawChapters = Array.isArray(page?.chapterData?.chapter)
    ? page.chapterData.chapter
    : [];
  if (rawChapters.length === 0) {
    rawChapters = await fetchSoftChapterList(slug);
  }

  sendJson(res, 200, {
    manga: normalizeDetailManga(detail, slug),
    chapters: normalizeChapterList(rawChapters),
  });
};

const handleSoftChapter = async (res, rawSlug, rawChapter) => {
  const slug = normalizeSlug(rawSlug);
  const chapter = normalizeChapterParam(rawChapter);
  const page = await fetchSoftPageProps(
    `/${encodeURIComponent(slug)}/chapter/${encodeURIComponent(chapter)}`
  );
  const info = page?.data;
  if (!info || typeof info !== 'object') {
    throw apiError(404, 'Chapter tidak ditemukan', 'NOT_FOUND');
  }

  const dbInfo = info.data && typeof info.data === 'object' ? info.data : {};
  const chapterSlug = normalizeChapter(dbInfo.chapter || info.chapter || chapter);

  let images = Array.isArray(page?.imgList) ? page.imgList : [];
  if (images.length === 0 && dbInfo._id) {
    const json = await softApiFetch(
      `/komik/${encodeURIComponent(slug)}/chapter/${encodeURIComponent(
        chapterSlug
      )}/imgs/${encodeURIComponent(dbInfo._id)}`
    );
    const fallback = json?._doc?.imageSrc || json?.imageSrc || [];
    if (Array.isArray(fallback)) images = fallback;
  }

  const imagePaths = images
    .filter((image) => typeof image === 'string' && image.trim())
    .map((image) => image.replace(/^\/+/, ''));

  const base =
    dbInfo.backBS3 === true
      ? 'psy1'
      : dbInfo.storageInter2 === true
        ? 'image'
        : 'psy1';

  const prev = normalizeChapter(chapterFromRef(info.prevChapter)) || null;
  const next = normalizeChapter(chapterFromRef(info.nextChapter)) || null;

  sendJson(res, 200, {
    slug,
    chapter: displayChapter(chapterSlug),
    chapterId: chapterSlug,
    title: info.komik?.title || '',
    images: imagePaths,
    base,
    prev,
    next,
    loginRequired: imagePaths.length === 0,
  });
};

const handleSoftImage = async (res, rawRest, searchParams) => {
  const decoded = decodePart(rawRest || '').replace(/^\/+/, '');
  if (
    !decoded ||
    decoded.includes('..') ||
    decoded.includes('\\') ||
    decoded.includes('://') ||
    /^[a-z][a-z0-9+.-]*:/i.test(decoded)
  ) {
    throw apiError(400, 'Path gambar tidak valid');
  }

  const encodedPath = decoded
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
  const requestedBase = searchParams.get('base') === 'psy1' ? 'psy1' : 'image';
  const bases =
    requestedBase === 'psy1' ? ['psy1', 'image'] : ['image', 'psy1'];

  for (const base of bases) {
    const origin = base === 'psy1' ? SOFTKOMIK_PSY_CDN : SOFTKOMIK_IMAGE_CDN;
    const target = `${origin}/${encodedPath}?id=${SOFTKOMIK_IMAGE_ID}`;
    try {
      const response = await fetchWithTimeout(
        target,
        {
          headers: {
            'User-Agent': BROWSER_UA,
            Accept: IMAGE_ACCEPT,
            Referer: `${SOFTKOMIK_WEB}/`,
          },
          redirect: 'manual',
        },
        30000
      );
      // Redirect = trap image / hotlink ditolak; jangan diikuti.
      if (response.status >= 300 && response.status < 400) continue;
      if (!response.ok) continue;
      const contentType = response.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) continue;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0) continue;
      send(res, 200, buffer, {
        'Content-Type': contentType,
        'Content-Length': String(buffer.length),
        'Cache-Control': 'public, max-age=2592000, immutable',
      });
      return;
    } catch {
      // coba host berikutnya
    }
  }

  throw apiError(502, 'Gagal memuat gambar SoftKomik');
};

// ---------------- Main handler ----------------

export default async function handler(req, res) {
  try {
    if (req.method === 'OPTIONS') {
      setCors(res);
      res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', '*');
      res.statusCode = 204;
      res.end();
      return;
    }

    // Path relatif root-relative, mis. "/api/mangadex/manga?limit=1"
    const raw = stripPath(req);
    const question = raw.indexOf('?');
    const path = (question >= 0 ? raw.slice(0, question) : raw).replace(/\/+$/, '') || '/';
    // url.search mempertahankan query string asli termasuk bracket [] literal
    const search = question >= 0 ? raw.slice(question) : '';
    const searchParams = new URLSearchParams(question >= 0 ? raw.slice(question + 1) : '');

    if (path === '/api/softkomik/list') {
      await handleSoftList(res, searchParams);
      return;
    }
    if (path.startsWith('/api/softkomik/detail/')) {
      await handleSoftDetail(
        res,
        path.slice('/api/softkomik/detail/'.length)
      );
      return;
    }
    if (path.startsWith('/api/softkomik/chapter/')) {
      const rest = path.slice('/api/softkomik/chapter/'.length);
      const parts = rest.split('/');
      if (parts.length !== 2) throw apiError(400, 'Path chapter tidak valid');
      await handleSoftChapter(res, parts[0], parts[1]);
      return;
    }
    if (path.startsWith('/api/softkomik-img/')) {
      await handleSoftImage(
        res,
        path.slice('/api/softkomik-img/'.length),
        searchParams
      );
      return;
    }

    const r = route(path);
    if (!r) {
      sendJson(res, 404, { error: 'Unknown API route' });
      return;
    }

    const target = `${r.origin}${r.rest}${search}`;
    const isImage = r.origin === UPLOADS_ORIGIN || r.origin === KOMIKU_IMG_ORIGIN;
    const headers = {
      'User-Agent': 'WebKomik/1.0 (web-komik-dun.vercel.app)',
      Accept: isImage ? IMAGE_ACCEPT : 'application/json',
    };
    // img.komiku.org anti-hotlink: butuh Referer komiku.org agar tidak 403.
    if (r.origin === KOMIKU_IMG_ORIGIN) {
      headers.Referer = 'https://komiku.org/';
    }

    const response = await fetchWithTimeout(target, {
      method: req.method || 'GET',
      headers,
    });

    const contentType =
      response.headers.get('content-type') || (isImage ? 'image/jpeg' : 'application/json');
    // Untuk gambar, teruskan body binary apa adanya.
    const body = isImage ? Buffer.from(await response.arrayBuffer()) : await response.text();
    const extraHeaders = { 'Content-Type': contentType };
    if (isImage) {
      extraHeaders['Cache-Control'] = 'public, max-age=31536000, immutable';
    }
    send(res, response.status, body, extraHeaders);
  } catch (err) {
    const status =
      Number(err?.statusCode) >= 400 && Number(err?.statusCode) < 600
        ? Number(err.statusCode)
        : 502;
    if (status >= 500) console.error('SoftKomik upstream failure:', err);
    if (!res.headersSent) {
      const code = err?.code || (status === 504 ? 'TIMEOUT' : status >= 500 ? 'UPSTREAM_ERROR' : undefined);
      const message = status === 404
        ? err.message
        : status === 504
          ? 'Koneksi ke sumber komik terlalu lama'
          : status >= 500
            ? 'Koneksi ke sumber komik sedang bermasalah'
            : err?.message || 'Terjadi kesalahan pada server';
      sendJson(res, status, { error: message, ...(code ? { code } : {}) });
    } else if (!res.writableEnded) {
      res.end();
    }
  }
}
