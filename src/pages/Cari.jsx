import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPopular, searchManga } from '../api/softkomik';
import Icon from '../components/Icon';
import MangaCard from '../components/MangaCard';
import { ComicGridSkeleton } from '../components/Skeletons';
import Pagination from '../components/Pagination';
import { usePageMeta } from '../hooks/usePageMeta';

const LIMIT = 12;

export default function Cari() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [input, setInput] = useState(query);
  const [hint, setHint] = useState('');
  const [results, setResults] = useState([]);
  const [popular, setPopular] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [popularLoading, setPopularLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestIdRef = useRef(0);
  const inputRef = useRef(null);
  const searched = query.trim() !== '';

  usePageMeta(query.trim() ? `Cari "${query.trim()}" | WebKomik` : 'Cari Komik | WebKomik', 'Cari judul komik, manga, manhwa, dan manhua bahasa Indonesia di WebKomik.');

  useEffect(() => { setInput(query); }, [query]);

  useEffect(() => {
    if (searched) return undefined;
    let active = true;
    setPopularLoading(true);
    getPopular(4).then(({ results: items }) => {
      if (active) setPopular(items);
    }).catch(() => {
      if (active) setPopular([]);
    }).finally(() => { if (active) setPopularLoading(false); });
    return () => { active = false; };
  }, [searched]);

  useEffect(() => {
    if (!searched) {
      setResults([]);
      setError(false);
      setLoading(false);
      return undefined;
    }
    const requestId = ++requestIdRef.current;
    let active = true;
    setLoading(true);
    setError(false);
    (async () => {
      try {
        const { results: items, maxPage } = await searchManga(query, LIMIT, (page - 1) * LIMIT);
        if (!active || requestId !== requestIdRef.current) return;
        setResults(items);
        setTotalPages(maxPage || 1);
      } catch {
        if (!active || requestId !== requestIdRef.current) return;
        setError(true);
      } finally {
        if (active && requestId === requestIdRef.current) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [query, page, searched]);

  useEffect(() => { if (searched) window.scrollTo({ top: 0, behavior: 'smooth' }); }, [query, page, searched]);

  useEffect(() => {
    if (!searched || loading || error || results.length >= 6) return undefined;
    let active = true;
    getPopular(4).then(({ results: items }) => { if (active) setPopular(items); }).catch(() => { if (active) setPopular([]); });
    return () => { active = false; };
  }, [searched, loading, error, results.length]);

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value === '' || value === null) params.delete(key);
      else params.set(key, value);
    });
    setSearchParams(params, { replace: true });
  };
  const handleSubmit = (event) => {
    event.preventDefault();
    const value = input.trim();
    if (!value) {
      setHint('Ketik judul komik dulu, ya.');
      inputRef.current?.focus();
      return;
    }
    setHint('');
    updateParams({ q: value, page: 1 });
  };
  const changePage = (value) => {
    if (value >= 1 && value <= totalPages && value !== page) updateParams({ page: value });
  };

  const popularSection = (title) => popular.length > 0 && <section className="mt-28">
    <h2 className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">{title}</h2>
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 md:gap-5">
      {popular.slice(0, 4).map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 4} />)}
    </div>
  </section>;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <header>
        <h1 className="text-4xl font-bold tracking-tight text-text md:text-5xl">Cari Komik</h1>
        <p className="mt-3 text-text-muted">Temukan cerita yang ingin kamu baca.</p>
        <form role="search" onSubmit={handleSubmit} className="mt-6 flex gap-2">
          <label className="sr-only" htmlFor="manga-search">Cari judul komik</label>
          <input ref={inputRef} id="manga-search" type="search" value={input} onChange={(event) => { setInput(event.target.value); if (hint) setHint(''); }} placeholder="Cari judul komik" className="input-field min-h-11 min-w-0 flex-1" />
          <button type="submit" className="btn-primary inline-flex min-h-11 shrink-0 items-center gap-2"><Icon name="search" size={18} />Cari</button>
        </form>
        {hint && (
          <p role="status" className="mt-2 text-sm font-medium text-amber-700 dark:text-amber-400">
            {hint}
          </p>
        )}
      </header>

      {!searched ? <>
        <section className="mt-12 flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
          <Icon name="search" size={32} className="text-accent-text" />
          <h2 className="mt-4 text-2xl font-bold text-text">Mulai cari komik</h2>
          <p className="mt-2 max-w-md text-text-muted">Masukkan judul untuk menemukan komik favoritmu.</p>
        </section>
        {popularLoading ? (
          <section className="mt-28">
            <h2 className="mb-6 text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Populer</h2>
            <ComicGridSkeleton count={4} label="Memuat komik populer…" />
          </section>
        ) : (
          popularSection('Populer')
        )}
      </> : <section className="mt-12" aria-label="Hasil pencarian">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-text">Hasil untuk &quot;{query}&quot;</h2>
          {!loading && !error && results.length > 0 && <p className="text-sm text-text-muted">Halaman {page} dari {totalPages}</p>}
        </div>
        {loading ? <ComicGridSkeleton count={12} label="Mencari komik…" /> : error ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
            <Icon name="alert-circle" size={32} className="text-text-muted" />
            <p className="mt-4 text-text">Pencarian tidak dapat dimuat. Coba lagi.</p>
            <button type="button" onClick={() => updateParams({ page })} className="btn-primary mt-5 min-h-11">Coba lagi</button>
          </div>
        ) : results.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
            <Icon name="search-x" size={32} className="text-text-muted" />
            <h3 className="mt-4 text-2xl font-bold text-text">Tidak ada hasil untuk &quot;{query}&quot;</h3>
            <p className="mt-2 text-text-muted">Coba kata kunci lain atau jelajahi kategori.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => inputRef.current?.focus()} className="btn-primary min-h-11">Coba kata lain</button>
              <Link to="/kategori" className="btn-ghost inline-flex min-h-11 items-center">Jelajahi kategori</Link>
            </div>
          </div>
        ) : <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {results.map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 6} />)}
          </div>
          {results.length < 6 && popularSection('Mungkin kamu suka')}
          <div className="mt-8 flex justify-center"><Pagination page={page} totalPages={totalPages} onChange={changePage} /></div>
        </>}
      </section>}
    </div>
  );
}
