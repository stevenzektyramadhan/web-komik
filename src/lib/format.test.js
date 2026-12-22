import { describe, expect, it } from 'vitest';
import {
  compareChapterIds,
  filterAndSortChapters,
  formatPosisi,
  parseChapterLabel,
  progressPersen,
} from '../lib/format';

describe('formatPosisi', () => {
  it('memformat posisi mode halaman', () => {
    expect(formatPosisi({ pageIdx: 2, totalPages: 20 })).toBe('Hlm. 3/20');
  });

  it('membatasi halaman tidak melebihi total', () => {
    expect(formatPosisi({ pageIdx: 99, totalPages: 20 })).toBe('Hlm. 20/20');
  });

  it('memformat posisi mode scroll (persen)', () => {
    expect(formatPosisi({ progress: 50 })).toBe('50%');
  });

  it('membatasi persen scroll di 99%', () => {
    expect(formatPosisi({ progress: 123 })).toBe('99%');
  });

  it('mengembalikan string kosong jika posisi tidak tersedia', () => {
    expect(formatPosisi({})).toBe('');
    expect(formatPosisi(null)).toBe('');
    expect(formatPosisi(undefined)).toBe('');
  });
});

describe('progressPersen', () => {
  it('menghitung persen dari mode halaman', () => {
    expect(progressPersen({ pageIdx: 0, totalPages: 10 })).toBe(10);
    expect(progressPersen({ pageIdx: 9, totalPages: 10 })).toBe(100);
  });

  it('memakai nilai progress langsung untuk mode scroll', () => {
    expect(progressPersen({ progress: 50 })).toBe(50);
    expect(progressPersen({ progress: 100.5 })).toBe(100);
  });

  it('mengembalikan null jika posisi tidak tersedia', () => {
    expect(progressPersen({})).toBeNull();
    expect(progressPersen(null)).toBeNull();
  });
});

describe('parseChapterLabel', () => {
  it('memisahkan penanda End/Tamat dari nomor chapter', () => {
    expect(parseChapterLabel('111.End')).toEqual({ label: 'Ch. 111', isEnd: true });
    expect(parseChapterLabel('050-END')).toEqual({ label: 'Ch. 50', isEnd: true });
    expect(parseChapterLabel('050 Tamat')).toEqual({ label: 'Ch. 50', isEnd: true });
  });

  it('menghapus angka nol di depan dan prefix Ch.', () => {
    expect(parseChapterLabel('025')).toEqual({ label: 'Ch. 25', isEnd: false });
    expect(parseChapterLabel('179.6')).toEqual({ label: 'Ch. 179.6', isEnd: false });
    expect(parseChapterLabel('Ch. 007')).toEqual({ label: 'Ch. 7', isEnd: false });
  });

  it('mengembalikan kosong jika input tidak valid', () => {
    expect(parseChapterLabel('')).toEqual({ label: '', isEnd: false });
    expect(parseChapterLabel(null)).toEqual({ label: '', isEnd: false });
  });
});

describe('filterAndSortChapters', () => {
  const sample = [
    { id: '031', chapter: '31', title: '' },
    { id: '010', chapter: '10', title: '' },
    { id: '001', chapter: '1', title: '' },
    { id: '019', chapter: '19', title: '' },
    { id: '001.5', chapter: '1.5', title: '' },
    { id: '021', chapter: '21', title: '' },
    { id: '011', chapter: '11', title: '' },
    { id: '005', chapter: '5', title: 'Part 1' },
  ];

  it('mengurutkan exact match lalu prefix lalu substring saat mencari "1"', () => {
    const result = filterAndSortChapters(sample, '1', true).map((c) => c.chapter);
    expect(result).toEqual(['1', '1.5', '10', '11', '19', '21', '31', '5']);
  });

  it('menghormati arah sortir saat query kosong', () => {
    expect(filterAndSortChapters(sample, '', true)[0].chapter).toBe('31');
    expect(filterAndSortChapters(sample, '', false)[0].chapter).toBe('1');
  });
});

describe('compareChapterIds', () => {
  it('mengurutkan chapter multi-segmen dan zero-padded secara deterministik', () => {
    const list = ['209.5.2', '0010', '68.5.2', '209.5', '68.5', '001'];
    expect([...list].sort(compareChapterIds)).toEqual([
      '001',
      '0010',
      '68.5',
      '68.5.2',
      '209.5',
      '209.5.2',
    ]);
  });
});
