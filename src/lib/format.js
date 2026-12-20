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

export function filterAndSortChapters(chapters, query, desc = true) {
  const list = Array.isArray(chapters) ? chapters : [];
  const q = String(query || '').trim().toLowerCase();

  if (!q) {
    return [...list].sort((a, b) => {
      const aNum = getChapterNumber(a);
      const bNum = getChapterNumber(b);
      if (Number.isFinite(aNum) && Number.isFinite(bNum)) {
        return desc ? bNum - aNum : aNum - bNum;
      }
      return desc
        ? String(b.id).localeCompare(String(a.id))
        : String(a.id).localeCompare(String(b.id));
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
      const aNum = getChapterNumber(a);
      const bNum = getChapterNumber(b);
      if (Number.isFinite(aNum) && Number.isFinite(bNum)) {
        return aNum - bNum;
      }
      return String(a.id).localeCompare(String(b.id));
    });
}
