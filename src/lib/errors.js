export function getFriendlyError(error, fallbackTitle = 'Data belum tersedia', notFoundTitle = 'Chapter belum tersedia') {
  if (error?.code === 'NOT_FOUND' || error?.status === 404) {
    return {
      title: notFoundTitle,
      message: 'Data ini tidak ditemukan. Periksa alamatnya atau coba lagi nanti.',
    };
  }
  if (error?.code === 'TIMEOUT' || error?.code === 'UPSTREAM_ERROR' || error?.status === 502 || error?.status === 504 || error?.code === 'NETWORK_ERROR') {
    return { title: 'Koneksi lambat atau server sibuk', message: 'Coba muat ulang beberapa saat lagi.' };
  }
  return { title: fallbackTitle, message: 'Terjadi kendala saat memuat data. Silakan coba lagi.' };
}
