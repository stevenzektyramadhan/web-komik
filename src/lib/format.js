// ============================================================
// Helper format posisi baca dari riwayat (dipakai bersama di
// halaman Riwayat & widget Lanjutkan Baca, serta unit test).
// ============================================================

// "Hlm. 3/20" (mode halaman) atau "50%" (mode scroll).
// Mengembalikan string kosong jika posisi belum tersedia.
export function formatPosisi(r) {
  if (typeof r?.pageIdx === 'number' && r.totalPages) {
    return `Hlm. ${Math.min(r.pageIdx + 1, r.totalPages)}/${r.totalPages}`;
  }
  if (typeof r?.progress === 'number') {
    return `${Math.max(0, Math.min(99, r.progress))}%`;
  }
  return '';
}

// Persentase progress (0–100) untuk progress bar.
// Mengembalikan null jika posisi belum tersedia.
export function progressPersen(r) {
  if (typeof r?.pageIdx === 'number' && r.totalPages) {
    return Math.max(
      0,
      Math.min(100, Math.round(((r.pageIdx + 1) / r.totalPages) * 100))
    );
  }
  if (typeof r?.progress === 'number') {
    return Math.max(0, Math.min(100, Math.round(r.progress)));
  }
  return null;
}

// Memisahkan nomor chapter dari penanda tamat (mis. "111.End" -> { label: "Ch. 111", isEnd: true }).
export function parseChapterLabel(chapter) {
  if (chapter === null || chapter === undefined || chapter === '') {
    return { label: '', isEnd: false };
  }
  let cleaned = String(chapter).trim().replace(/^ch\.?\s*/i, '');
  let isEnd = false;
  if (/(?:[.\s_-]+|\b)(?:end|tamat|final)$/i.test(cleaned)) {
    isEnd = true;
    cleaned = cleaned.replace(/(?:[.\s_-]+|\b)(?:end|tamat|final)$/i, '').trim();
  }
  cleaned = cleaned.replace(/[.\s_-]+$/, '').replace(/^0+(\d)/, '$1');
  return {
    label: cleaned ? `Ch. ${cleaned}` : '',
    isEnd,
  };
}

export function getChapterNumber(chapter) {
  const raw = String(chapter?.chapter ?? chapter?.id ?? '')
    .trim()
    .replace(/^ch\.?\s*/i, '')
    .replace(/^0+(?=\d)/, '');
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : Number.NaN;
}

function parseChapterSegments(value) {
  const cleaned = String(value ?? '')
    .trim()
    .replace(/^ch\.?\s*/i, '');
  if (!cleaned) return [];
  const rawParts = cleaned.split('.');
  const segments = [];
  for (const part of rawParts) {
    const match = part.match(/^0*(\d+)/);
    if (!match) break;
    segments.push(Number.parseInt(match[1], 10));
  }
  return segments;
}

export function compareChapterIds(a, b) {
  const aSegs = parseChapterSegments(a);
  const bSegs = parseChapterSegments(b);
  if (aSegs.length > 0 && bSegs.length > 0) {
    const len = Math.min(aSegs.length, bSegs.length);
    for (let i = 0; i < len; i += 1) {
      if (aSegs[i] !== bSegs[i]) return aSegs[i] - bSegs[i];
    }
    if (aSegs.length !== bSegs.length) return aSegs.length - bSegs.length;
  }
  return String(a ?? '').localeCompare(String(b ?? ''));
}

export function filterAndSortChapters(chapters, query, desc = true) {
  const list = Array.isArray(chapters) ? chapters : [];
  const q = String(query || '').trim().toLowerCase();

  if (!q) {
    return [...list].sort((a, b) => {
      const diff = compareChapterIds(a?.id ?? a?.chapter, b?.id ?? b?.chapter);
      return desc ? -diff : diff;
    });
  }

  const getNumStr = (chapter) => {
    const num = getChapterNumber(chapter);
    if (Number.isFinite(num)) return String(num);
    return String(chapter?.chapter || chapter?.id || '')
      .trim()
      .replace(/^ch\.?\s*/i, '')
      .replace(/^0+(?=\d)/, '')
      .toLowerCase();
  };

  const rank = (chapter) => {
    const numStr = getNumStr(chapter);
    if (numStr === q) return 0;
    if (numStr.startsWith(q)) return 1;
    if (numStr.includes(q)) return 2;
    return 3;
  };

  return list
    .filter((chapter) => {
      const numStr = getNumStr(chapter);
      const rawCh = String(chapter?.chapter || '').toLowerCase();
      const title = String(chapter?.title || '').toLowerCase();
      return numStr.includes(q) || rawCh.includes(q) || title.includes(q);
    })
    .sort((a, b) => {
      const rankDiff = rank(a) - rank(b);
      if (rankDiff !== 0) return rankDiff;
      return compareChapterIds(a?.id ?? a?.chapter, b?.id ?? b?.chapter);
    });
}
