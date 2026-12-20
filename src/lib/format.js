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
