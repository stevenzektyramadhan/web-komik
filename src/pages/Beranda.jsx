import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getLatest, getPopular } from '../api/softkomik';
import MangaCard from '../components/MangaCard';
import ComicMeta from '../components/ComicMeta';
import Loading from '../components/Loading';
import LanjutkanBaca from '../components/LanjutkanBaca';
import Icon from '../components/Icon';
import { usePageMeta } from '../hooks/usePageMeta';

function HeroCovers({ covers }) {
  const [failed, setFailed] = useState([]);
  if (!covers.length) {
    return (
      <div className="grid w-full grid-cols-3 gap-3 sm:gap-4" aria-label="Memuat sampul">
        {[0, 1, 2].map((item) => (
          <div key={item} className="flex aspect-[3/4] items-center justify-center rounded-xl bg-surface-muted text-text-subtle">
            <Icon name="book-open" size={24} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid w-full grid-cols-3 gap-3 sm:gap-4" aria-label="Pilihan komik terbaru">
      {covers.map((manga, index) => (
        <Link
          key={manga.id}
          to={`/komik/${manga.id}`}
          aria-label={`Baca ${manga.title}`}
          className="group block overflow-hidden rounded-xl border border-border bg-cover-fallback shadow-md transition-transform hover:-translate-y-0.5"
        >
          <div className="aspect-[3/4] w-full overflow-hidden">
            {!failed[index] && manga.cover ? (
              <img
                src={manga.cover}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onError={() => setFailed((items) => Object.assign([], items, { [index]: true }))}
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            ) : (
              <span className="flex h-full items-center justify-center text-text-subtle">
                <Icon name="book-open" size={28} />
              </span>
            )}
          </div>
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
              <ComicMeta
                chapter={manga.latestChapter}
                type={manga.type}
                updatedAt={manga.updatedAt}
                className="mt-1 text-sm"
              />
            </span>
            <Icon name="chevron-right" size={18} className="shrink-0 text-text-subtle" />
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function Beranda() {
  const navigate = useNavigate();
  const [latest, setLatest] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');
  const [hint, setHint] = useState('');
  const inputRef = useRef(null);

  usePageMeta('WebKomik | Baca Komik Bahasa Indonesia', 'Baca manga, manhwa, dan manhua bahasa Indonesia secara gratis.');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [latestResult, popularResult] = await Promise.all([getLatest(15, 0), getPopular(6, 0)]);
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

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const value = query.trim();
    if (!value) {
      setHint('Ketik judul komik dulu, ya.');
      inputRef.current?.focus();
      return;
    }
    setHint('');
    navigate(`/cari?q=${encodeURIComponent(value)}`);
  };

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
  const latestList = latest.length > 3 ? latest.slice(3, 15) : latest.slice(0, 12);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <section aria-labelledby="hero-title" className="overflow-hidden rounded-2xl border border-border bg-surface px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12">
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <div>
            <h1 id="hero-title" className="max-w-xl text-balance text-3xl font-bold tracking-tight text-text sm:text-4xl lg:text-5xl">Baca Komik Bahasa Indonesia Gratis</h1>
            <p className="mt-4 max-w-lg text-base leading-relaxed text-text-muted sm:text-lg">Ribuan manga, manhwa, dan manhua berbahasa Indonesia.</p>
            <form role="search" onSubmit={handleSearchSubmit} className="mt-6 flex max-w-lg gap-2">
              <label className="sr-only" htmlFor="hero-search">Cari judul komik</label>
              <input
                ref={inputRef}
                id="hero-search"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  if (hint) setHint('');
                }}
                placeholder="Cari judul komik…"
                className="input-field min-h-11 min-w-0 flex-1"
              />
              <button type="submit" className="btn-primary shrink-0">
                <Icon name="search" size={18} />
                Cari
              </button>
            </form>
            {hint && (
              <p role="status" className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
                {hint}
              </p>
            )}
            <Link to="/kategori" className="btn-ghost mt-4 inline-flex">Jelajahi kategori</Link>
          </div>
          <HeroCovers covers={latestCovers} />
        </div>
      </section>

      <div className="mt-10 lg:mt-14"><LanjutkanBaca /></div>

      <section className="mt-20 lg:mt-24" aria-labelledby="latest-heading">
        <div className="mb-6 flex items-center justify-between gap-4">
          <h2 id="latest-heading" className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Terbaru</h2>
          <Link to="/kategori" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-text-muted hover:bg-surface-muted hover:text-text">Lihat semua <Icon name="chevron-right" size={18} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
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
