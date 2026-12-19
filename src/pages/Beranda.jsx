import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getLatest, getPopular } from '../api/softkomik';
import MangaCard from '../components/MangaCard';
import Loading from '../components/Loading';
import LanjutkanBaca from '../components/LanjutkanBaca';
import Icon from '../components/Icon';
import { usePageMeta } from '../hooks/usePageMeta';

function HeroCovers({ covers }) {
  const [failed, setFailed] = useState([]);
  const rotations = ['-rotate-6 -translate-y-3', 'z-10', 'rotate-6 translate-y-3'];
  if (!covers.length) {
    return <div className="flex h-[360px] items-center justify-center rounded-2xl bg-surface-muted text-text-subtle lg:h-[700px]" aria-label="Memuat sampul">
      <span className="flex items-center gap-3"><Icon name="book-open" size={24} /> Memuat sampul</span>
    </div>;
  }
  return (
    <div className="flex h-[360px] items-center justify-center px-5 sm:h-[440px] lg:h-[700px]" aria-label="Pilihan komik terbaru">
      {covers.map((manga, index) => (
        <Link key={manga.id} to={`/komik/${manga.id}`} className={`relative h-[78%] w-[37%] overflow-hidden rounded-xl border border-border bg-cover-fallback shadow-xl ${rotations[index]} ${index === 1 ? 'z-10' : ''}`} style={{ marginLeft: index ? '-7%' : 0 }}>
          {!failed[index] && manga.cover ? (
            <img src={manga.cover} alt={index === 1 ? manga.title : ''} loading="eager" fetchPriority="high" decoding="async" onError={() => setFailed((items) => Object.assign([], items, { [index]: true }))} className="h-full w-full object-cover" />
          ) : <span className="flex h-full items-center justify-center text-text-subtle"><Icon name="book-open" size={32} /></span>}
        </Link>
      ))}
    </div>
  );
}

function PopularList({ mangas }) {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {mangas.slice(0, 6).map((manga, index) => (
        <li key={manga.id}>
          <Link to={`/komik/${manga.id}`} className="group flex min-h-[112px] items-center gap-4 rounded-xl border border-border bg-surface p-3 transition-colors hover:bg-surface-muted">
            <span className="w-7 shrink-0 text-center text-lg font-bold text-accent-text">{index + 1}</span>
            <span className="flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-cover-fallback">
              {manga.cover ? <img src={manga.cover} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" /> : <Icon name="book-open" size={20} className="text-text-subtle" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 font-medium text-text group-hover:text-accent-text">{manga.title}</span>
              <span className="mt-1 block truncate text-sm text-text-muted">{[manga.latestChapter, manga.type].filter(Boolean).join(', ')}</span>
            </span>
            <Icon name="chevron-right" size={18} className="shrink-0 text-text-subtle" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function Beranda() {
  const [latest, setLatest] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  usePageMeta('WebKomik | Baca Komik Bahasa Indonesia', 'Baca manga, manhwa, dan manhua bahasa Indonesia secara gratis.');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [latestResult, popularResult] = await Promise.all([getLatest(11, 0), getPopular(6, 0)]);
        if (!active) return;
        setLatest(latestResult.results);
        setPopular(popularResult.results);
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  if (loading) return <Loading label="Memuat komik terbaru..." />;
  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6" role="alert">
        <p className="text-lg font-bold text-text">Server SoftKomik sedang tidak dapat diakses.</p>
        <p className="mt-2 text-text-muted">Coba lagi.</p>
        <button type="button" className="btn-primary mt-5" onClick={() => window.location.reload()}>Muat ulang</button>
      </div>
    );
  }

  const latestCovers = latest.slice(0, 3);
  const latestList = latest.length > 3 ? latest.slice(3, 11) : latest.slice(0, 8);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <section aria-labelledby="hero-title" className="relative overflow-hidden rounded-2xl border border-border bg-surface px-6 py-10 sm:px-10 lg:min-h-[760px] lg:px-14">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h1 id="hero-title" className="max-w-xl text-balance text-4xl font-bold tracking-tight text-text sm:text-5xl">Baca Komik Bahasa Indonesia Gratis</h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-text-muted">Ribuan manga, manhwa, dan manhua berbahasa Indonesia.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/cari" className="btn-primary">Cari komik <Icon name="search" size={18} /></Link>
              <Link to="/kategori" className="btn-ghost">Jelajahi kategori</Link>
            </div>
          </div>
          <div className="hidden lg:block"><HeroCovers covers={latestCovers} /></div>
        </div>
      </section>

      <div className="mt-10 lg:mt-14"><LanjutkanBaca /></div>

      <section className="mt-28" aria-labelledby="latest-heading">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="latest-heading" className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Terbaru</h2>
          <Link to="/kategori" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-surface-muted hover:text-text">Lihat semua <Icon name="chevron-right" size={18} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {latestList.map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 6} />)}
        </div>
      </section>

      <section className="mt-28 lg:mt-32" aria-labelledby="popular-heading">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="popular-heading" className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Populer</h2>
          <Link to="/kategori" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-surface-muted hover:text-text">Lihat semua <Icon name="chevron-right" size={18} /></Link>
        </div>
        <PopularList mangas={popular} />
      </section>
    </div>
  );
}
