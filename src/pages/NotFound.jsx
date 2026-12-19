import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPopular } from '../api/softkomik';
import Icon from '../components/Icon';
import MangaCard from '../components/MangaCard';
import { usePageMeta } from '../hooks/usePageMeta';

export default function NotFound() {
  const [popular, setPopular] = useState([]);
  usePageMeta('404, Halaman Tidak Ditemukan | WebKomik', 'Halaman yang kamu cari tidak ditemukan. Kembali ke beranda WebKomik.');

  useEffect(() => {
    let active = true;
    getPopular(4).then(({ results }) => { if (active) setPopular(results); }).catch(() => { if (active) setPopular([]); });
    return () => { active = false; };
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <section className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-10">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted text-accent-text"><Icon name="search-x" size={32} /></div>
        <h1 className="mt-5 text-3xl font-bold tracking-tight text-text md:text-4xl">404, Halaman Tidak Ditemukan</h1>
        <p className="mt-3 max-w-md text-text-muted">Halaman yang kamu cari tidak tersedia.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary inline-flex min-h-11 items-center">Kembali ke Beranda</Link>
          <Link to="/cari" className="btn-ghost inline-flex min-h-11 items-center">Cari komik</Link>
        </div>
      </section>
      {popular.length > 0 && <section className="mt-28" aria-labelledby="notfound-popular">
        <h2 id="notfound-popular" className="mb-6 text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Komik populer</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:gap-5">
          {popular.slice(0, 4).map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 4} />)}
        </div>
      </section>}
    </main>
  );
}
