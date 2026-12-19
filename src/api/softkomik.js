import { getCache, setCache } from '../lib/cache';

const BASE = '/api/softkomik';
const TTL_LIST = 10 * 60 * 1000;
const TTL_DETAIL = 60 * 60 * 1000;
const TTL_CHAPTER = 60 * 60 * 1000;
const REQUEST_TIMEOUT = 25000;

const GENRES = [
  'Action',
  'Adventure',
  'Comedy',
  'Cooking',
  'Drama',
  'Ecchi',
  'Fantasy',
  'Gender Bender',
  'Harem',
  'Historical',
  'Horror',
  'Isekai',
  'Josei',
  'Martial Arts',
  'Mature',
  'Mecha',
  'Medical',
  'Military',
  'Mystery',
  'Police',
  'Psychological',
  'Reincarnation',
  'Romance',
  'School Life',
  'Sci-fi',
  'Seinen',
  'Shoujo',
  'Shounen',
  'Slice of Life',
  'Sports',
  'Supernatural',
  'Tragedy',
];

function normalizeChapter(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const match = raw.match(/^0*(\d+)(\..*)?(.*)$/);
  if (!match) return raw;
  return `${match[1].padStart(3, '0')}${match[2] || ''}${match[3] || ''}`;
}

function chapterSortValue(id) {
  const value = Number.parseFloat(id);
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}

async function fetchJson(url, { ttl = 0, cacheKey = url } = {}) {
  if (ttl > 0) {
    const cached = getCache(cacheKey);
    if (cached !== null) return cached;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT);
  try {
    let response;
    try {
      response = await fetch(url, { signal: controller.signal });
    } catch (err) {
      if (err?.name === 'AbortError') {
        const error = new Error('Koneksi lambat atau server sibuk');
        error.code = 'TIMEOUT';
        throw error;
      }
      const error = new Error('Koneksi lambat atau server sibuk');
      error.code = 'NETWORK_ERROR';
      throw error;
    }

    if (!response.ok) {
      let data = null;
      try {
        data = await response.json();
      } catch {
      }
      const error = new Error(data?.error || 'Terjadi kendala saat memuat data. Silakan coba lagi.');
      error.status = response.status;
      error.code = data?.code || (response.status === 404 ? 'NOT_FOUND' : 'UPSTREAM_ERROR');
      throw error;
    }

    const data = await response.json();
    if (ttl > 0) setCache(cacheKey, data, ttl);
    return data;
  } finally {
    clearTimeout(timer);
  }
}

function listUrl(options = {}) {
  const params = new URLSearchParams();
  params.set('page', String(options.page || 1));
  params.set('limit', String(options.limit || 24));
  params.set('sortBy', options.sortBy || 'newKomik');
  if (options.type) params.set('type', options.type);
  if (options.status) params.set('status', options.status);
  if (options.genre) params.set('genre', options.genre);
  const name = String(options.name || '').trim();
  if (name) params.set('name', name);
  return `${BASE}/list?${params.toString()}`;
}

async function fetchList(options = {}) {
  const data = await fetchJson(listUrl(options), { ttl: TTL_LIST });
  return {
    results: Array.isArray(data?.data) ? data.data : [],
    page: Number(data?.page) || options.page || 1,
    maxPage: Math.max(1, Number(data?.maxPage) || 1),
  };
}

export async function getLatest(limit = 18, offset = 0) {
  const page = Math.floor((offset || 0) / limit) + 1;
  return fetchList({ page, limit, sortBy: 'newKomik' });
}

export async function getPopular(limit = 18, offset = 0) {
  const page = Math.floor((offset || 0) / limit) + 1;
  return fetchList({ page, limit, sortBy: 'popular' });
}

export async function searchManga(query, limit = 24, offset = 0) {
  const page = Math.floor((offset || 0) / limit) + 1;
  return fetchList({ page, limit, sortBy: 'newKomik', name: query });
}

export async function getByFormat(format, limit = 24, offset = 0, tagId = null) {
  const page = Math.floor((offset || 0) / limit) + 1;
  return fetchList({ page, limit, sortBy: 'newKomik', type: format, genre: tagId || '' });
}

export async function getGenres() {
  return GENRES.map((genre) => ({ id: genre, name: genre }));
}

const pendingDetails = new Map();

function fetchDetail(slug) {
  const url = `${BASE}/detail/${encodeURIComponent(slug)}`;
  const cached = getCache(url);
  if (cached !== null) return Promise.resolve(cached);
  if (pendingDetails.has(url)) return pendingDetails.get(url);

  const promise = fetchJson(url, { ttl: TTL_DETAIL }).finally(() => {
    pendingDetails.delete(url);
  });
  pendingDetails.set(url, promise);
  return promise;
}

export async function getManga(slug) {
  const data = await fetchDetail(slug);
  return data.manga;
}

export async function getChapters(slug) {
  const data = await fetchDetail(slug);
  const chapters = Array.isArray(data?.chapters) ? data.chapters : [];
  return [...chapters].sort(
    (a, b) => chapterSortValue(a.id) - chapterSortValue(b.id)
  );
}

export async function getChapterImages(chapterId, slug) {
  if (!slug) throw new Error('Slug komik diperlukan untuk memuat chapter');
  const chapter = normalizeChapter(chapterId) || String(chapterId || '');
  const url = `${BASE}/chapter/${encodeURIComponent(slug)}/${encodeURIComponent(chapter)}`;
  const data = await fetchJson(url, { ttl: TTL_CHAPTER });
  const base = data?.base === 'psy1' ? 'psy1' : 'image';
  const files = Array.isArray(data?.images) ? data.images : [];
  const encodeImagePath = (file) =>
    String(file)
      .replace(/^\/+/, '')
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/');

  return {
    files,
    base,
    prev: data?.prev || null,
    next: data?.next || null,
    loginRequired: Boolean(data?.loginRequired),
    getImageUrl: (file) =>
      `${BASE}-img/${encodeImagePath(file)}?base=${encodeURIComponent(base)}`,
  };
}
