import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getChapterImages, getChapters } from './softkomik';

describe('softkomik client', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mempertahankan slug chapter asli (0010 dan 68.5.2) tanpa menulis ulang', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const s = String(url);
      const chapterId = s.split('/').pop();
      return new Response(
        JSON.stringify({
          chapterId,
          base: 'image',
          images: ['page-1.webp'],
          prev: null,
          next: null,
          loginRequired: false,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    });

    const ch0010 = await getChapterImages('0010', 'demo');
    const ch6852 = await getChapterImages('68.5.2', 'demo');

    expect(String(fetchSpy.mock.calls[0][0])).toBe('/api/softkomik/chapter/demo/0010');
    expect(String(fetchSpy.mock.calls[1][0])).toBe('/api/softkomik/chapter/demo/68.5.2');
    expect(ch0010.chapterId).toBe('0010');
    expect(ch6852.chapterId).toBe('68.5.2');
  });

  it('mengurutkan chapter multi-segmen dengan benar', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          manga: { id: 'demo', title: 'Demo' },
          chapters: [
            { id: '068.5', chapter: '68.5', title: '' },
            { id: '68.5.2', chapter: '68.5.2', title: '' },
            { id: '0010', chapter: '10', title: '' },
            { id: '001', chapter: '1', title: '' },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    );

    const chapters = await getChapters('demo');
    expect(chapters.map((c) => c.id)).toEqual(['001', '0010', '068.5', '68.5.2']);
  });
});
