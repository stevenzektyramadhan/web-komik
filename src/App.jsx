import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import BottomNav from './components/BottomNav';
import Loading from './components/Loading';
import BackToTop from './components/BackToTop';
import Beranda from './pages/Beranda';

const Kategori = lazy(() => import('./pages/Kategori'));
const Cari = lazy(() => import('./pages/Cari'));
const Detail = lazy(() => import('./pages/Detail'));
const Baca = lazy(() => import('./pages/Baca'));
const Favorit = lazy(() => import('./pages/Favorit'));
const Riwayat = lazy(() => import('./pages/Riwayat'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Footer() {
  return (
    <footer className="mt-28 border-t border-border bg-surface pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <p className="font-bold text-text">WebKomik</p>
          <p className="mt-2 max-w-xl leading-relaxed text-text-muted">
            Aplikasi gratis untuk membaca komik berbahasa Indonesia.
          </p>
          <p className="mt-2 text-text-muted">
            Sumber data:{' '}
            <a href="https://softkomik.app" target="_blank" rel="noopener noreferrer" className="min-h-[44px] inline-flex items-center text-accent-text hover:text-text">
              SoftKomik
            </a>
          </p>
        </div>
        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-2">
          {[
            ['/', 'Beranda'],
            ['/kategori', 'Kategori'],
            ['/cari', 'Cari'],
            ['/favorit', 'Favorit'],
            ['/riwayat', 'Riwayat'],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="inline-flex min-h-[44px] items-center rounded-lg px-3 text-text-muted hover:bg-surface-muted hover:text-text">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export default function App() {
  const { pathname } = useLocation();
  const isReaderRoute = /^\/komik\/[^/]+\/baca\//.test(pathname);

  return (
    <div className="flex min-h-screen flex-col bg-bg text-text">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-text focus:shadow-lg">
        Lewati ke konten
      </a>
      {!isReaderRoute && <Navbar />}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<Loading label="Memuat halaman..." />}>
          <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/kategori" element={<Kategori />} />
            <Route path="/cari" element={<Cari />} />
            <Route path="/komik/:id" element={<Detail />} />
            <Route path="/komik/:id/baca/:chapterId" element={<Baca />} />
            <Route path="/favorit" element={<Favorit />} />
            <Route path="/riwayat" element={<Riwayat />} />
            <Route path="/komiku" element={<Navigate to="/" replace />} />
            <Route path="/komiku/*" element={<Navigate to="/" replace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <BottomNav />
      <BackToTop />
      <Footer />
    </div>
  );
}
