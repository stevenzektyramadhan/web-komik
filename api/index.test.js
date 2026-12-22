import { afterEach, describe, expect, it, vi } from 'vitest';
import handler, {
  buildChapterCandidates,
  detectImageMime,
  normalizeChapterList,
  sanitizeChapterParam,
} from './index.js';

const mockNextHtml = (pageProps) =>
  `<html><head><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: { pageProps },
  })}</script></head><body></body></html>`;

function createMockRes() {
  const headers = {};
  let body = null;
  const res = {
    statusCode: 200,
    headersSent: false,
    writableEnded: false,
    setHeader(key, value) {
      headers[key.toLowerCase()] = value;
    },
    getHeader(key) {
      return headers[key.toLowerCase()];
    },
    end(chunk) {
      body = chunk ?? null;
      this.headersSent = true;
      this.writableEnded = true;
    },
    get json() {
      return body ? JSON.parse(String(body)) : null;
    },
    get headers() {
      return headers;
    },
    get rawBody() {
      return body;
    },
  };
  return res;
}

function createMockReq(url, ip = '10.0.0.1') {
  return {
    method: 'GET',
    url,
    headers: {
      host: 'localhost:5173',
      'x-forwarded-for': ip,
    },
    socket: { remoteAddress: ip },
  };
}

describe('api/index.js helpers', () => {
  it('normalizeChapterList mempertahankan slug unik 0010 dan 68.5.2 serta menduplikasi 0010/010 ke 010', () => {
    expect(
      normalizeChapterList([{ chapter: '0010' }, { chapter: '68.5.2' }, { chapter: '001' }])
    ).toEqual([
      { id: '0010', chapter: '10', title: '' },
      { id: '68.5.2', chapter: '68.5.2', title: '' },
      { id: '001', chapter: '1', title: '' },
    ]);

    expect(
      normalizeChapterList([{ chapter: '0010' }, { chapter: '010' }])
    ).toEqual([{ id: '010', chapter: '10', title: '' }]);
  });

  it('sanitizeChapterParam mempertahankan slug asli dan menolak path berbahaya', () => {
    expect(sanitizeChapterParam('0010')).toBe('0010');
    expect(sanitizeChapterParam('68.5.2')).toBe('68.5.2');
    expect(() => sanitizeChapterParam('../etc')).toThrow('Nomor chapter tidak valid');
    expect(() => sanitizeChapterParam('a/b')).toThrow('Nomor chapter tidak valid');
  });

  it('buildChapterCandidates menghasilkan urutan kandidat fallback yang benar', () => {
    expect(buildChapterCandidates('010')).toEqual(['010', '10', '0010']);
    expect(buildChapterCandidates('0010')).toEqual(['0010', '010', '10']);
    expect(buildChapterCandidates('68.5.2')).toEqual(['68.5.2', '068.5.2']);
    expect(buildChapterCandidates('068.5.2')).toEqual(['068.5.2', '68.5.2']);
  });

  it('detectImageMime mendeteksi magic bytes gambar dan menolak HTML/XML', () => {
    const webp = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const gif = Buffer.from('GIF89a\x01\x00', 'latin1');
    const xml = Buffer.from('<?xml version="1.0"?><Error></Error>', 'utf8');
    const html = Buffer.from('<html><body>error</body></html>', 'utf8');

    expect(detectImageMime(webp)).toBe('image/webp');
    expect(detectImageMime(jpeg)).toBe('image/jpeg');
    expect(detectImageMime(png)).toBe('image/png');
    expect(detectImageMime(gif)).toBe('image/gif');
    expect(detectImageMime(xml)).toBeNull();
    expect(detectImageMime(html)).toBeNull();
  });
});

describe('api/index.js handler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('meminta /chapter/0010 secara langsung dan memakai base image saat backBS3 tidak ada', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        mockNextHtml({
          data: {
            komik: { title: 'Demo Komik' },
            chapter: '0010',
            data: { _id: 'abc', chapter: '0010' },
            prevChapter: { chapter: '009' },
            nextChapter: { chapter: '011' },
          },
          imgList: ['uploads/demo/0010/page-1.webp'],
        }),
        { status: 200, headers: { 'content-type': 'text/html' } }
      )
    );

    const req = createMockReq('/api/softkomik/chapter/demo/0010', '10.0.0.10');
    const res = createMockRes();
    await handler(req, res);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0][0])).toContain('/demo/chapter/0010');
    expect(res.statusCode).toBe(200);
    expect(res.json.base).toBe('image');
    expect(res.json.chapterId).toBe('0010');
    expect(res.json.images).toEqual(['uploads/demo/0010/page-1.webp']);
    expect(res.json.loginRequired).toBe(false);
  });

  it('melakukan fallback dari 010 (503) ke 0010 (200) secara otomatis', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.endsWith('/chapter/010') || s.endsWith('/chapter/10')) {
        return new Response('Service Unavailable', { status: 503 });
      }
      if (s.endsWith('/chapter/0010')) {
        return new Response(
          mockNextHtml({
            data: {
              komik: { title: 'Demo Komik' },
              chapter: '0010',
              data: { _id: 'abc', chapter: '0010' },
            },
            imgList: ['uploads/demo/0010/page-1.webp'],
          }),
          { status: 200, headers: { 'content-type': 'text/html' } }
        );
      }
      return new Response('Not Found', { status: 404 });
    });

    const req = createMockReq('/api/softkomik/chapter/demo/010', '10.0.0.11');
    const res = createMockRes();
    await handler(req, res);

    expect(fetchSpy.mock.calls.map((c) => String(c[0]))).toEqual([
      'https://softkomik.app/demo/chapter/010',
      'https://softkomik.app/demo/chapter/10',
      'https://softkomik.app/demo/chapter/0010',
    ]);
    expect(res.statusCode).toBe(200);
    expect(res.json.chapterId).toBe('0010');
    expect(res.json.images).toEqual(['uploads/demo/0010/page-1.webp']);
  });

  it('mengembalikan 200 dengan loginRequired: true jika imgList kosong dan fallback API gagal', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      if (s.includes('/chapter/005')) {
        return new Response(
          mockNextHtml({
            data: {
              komik: { title: 'Demo Komik' },
              chapter: '005',
              data: { _id: 'ch5-id', chapter: '005' },
            },
            imgList: [],
          }),
          { status: 200, headers: { 'content-type': 'text/html' } }
        );
      }
      return new Response('Forbidden', { status: 403 });
    });

    const req = createMockReq('/api/softkomik/chapter/demo/005', '10.0.0.12');
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.json.loginRequired).toBe(true);
    expect(res.json.images).toEqual([]);
  });

  it('menerima gambar application/octet-stream yang berisi magic bytes WebP valid', async () => {
    const webp = Buffer.from([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(webp, {
        status: 200,
        headers: { 'content-type': 'application/octet-stream' },
      })
    );

    const req = createMockReq(
      '/api/softkomik-img/img-file/00-hello/sample.webp?base=psy1',
      '10.0.0.13'
    );
    const res = createMockRes();
    await handler(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toBe('image/webp');
    expect(Buffer.isBuffer(res.rawBody)).toBe(true);
    expect(res.rawBody.equals(webp)).toBe(true);
  });
});
