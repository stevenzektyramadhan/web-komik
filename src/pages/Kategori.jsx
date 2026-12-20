import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getByFormat, getGenres } from '../api/softkomik';
import Icon from '../components/Icon';
import MangaCard from '../components/MangaCard';
import { ComicGridSkeleton } from '../components/Skeletons';
import Pagination from '../components/Pagination';
import { usePageMeta } from '../hooks/usePageMeta';

const FORMATS = [
  { key: 'manga', label: 'Manga' },
  { key: 'manhwa', label: 'Manhwa' },
  { key: 'manhua', label: 'Manhua' },
];
const LIMIT = 12;

export default function Kategori() {
  const [searchParams, setSearchParams] = useSearchParams();
  const format = searchParams.get('format') || 'manga';
  const genre = searchParams.get('genre') || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const [genres, setGenres] = useState([]);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [showAllGenres, setShowAllGenres] = useState(false);
  const requestIdRef = useRef(0);
  const formatLabel = FORMATS.find((item) => item.key === format)?.label || format;

  usePageMeta(`Kategori ${formatLabel} | WebKomik`, `Jelajahi komik ${formatLabel} bahasa Indonesia di WebKomik.`);

  useEffect(() => {
    let active = true;
    getGenres().then((items) => {
      if (active) setGenres(items);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let active = true;
    setLoading(true);
    setError(false);
    (async () => {
      try {
        const { results, maxPage } = await getByFormat(format, LIMIT, (page - 1) * LIMIT, genre || null);
        if (!active || requestId !== requestIdRef.current) return;
        setList(results);
        setTotalPages(maxPage || 1);
      } catch {
        if (!active || requestId !== requestIdRef.current) return;
        setError(true);
      } finally {
        if (active && requestId === requestIdRef.current) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [format, genre, page]);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'smooth' }); }, [format, genre, page]);

  const updateParams = (next) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(next).forEach(([key, value]) => {
      if (value === '' || value === null) params.delete(key);
      else params.set(key, value);
    });
    setSearchParams(params, { replace: true });
  };
  const changeFormat = (value) => { if (value !== format) updateParams({ format: value, page: 1 }); };
  const changeGenre = (value) => { if (value !== genre) updateParams({ genre: value, page: 1 }); };
  const changePage = (value) => {
    if (value >= 1 && value <= totalPages && value !== page) updateParams({ page: value });
  };
  const visibleGenres = showAllGenres ? genres : genres.slice(0, 6);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <header>
        <h1 className="text-4xl font-bold tracking-tight text-text md:text-5xl">Kategori</h1>
        <p className="mt-3 text-text-muted">Temukan komik berdasarkan format dan genre.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {FORMATS.map((item) => (
            <button key={item.key} type="button" onClick={() => changeFormat(item.key)} aria-pressed={format === item.key}
              className={`min-h-11 rounded-lg border px-4 text-sm font-medium active:opacity-80 ${format === item.key ? 'border-accent bg-accent text-on-accent' : 'border-control-border bg-surface text-text hover:bg-surface-muted'}`}>
              {item.label}
            </button>
          ))}
          <label className="sr-only" htmlFor="genre-select">Pilih genre</label>
          <select id="genre-select" value={genre} onChange={(event) => changeGenre(event.target.value)} className="input-field min-h-11 max-w-xs">
            <option value="">Semua Genre</option>
            {genre && !genres.some((item) => item.id === genre) && (
              <option value={genre}>{genre}</option>
            )}
            {genres.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </div>
      </header>

      <section className="mt-28" aria-label="Daftar komik">
        {loading ? <ComicGridSkeleton count={12} label={`Memuat komik ${format}…`} /> : error ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
            <Icon name="alert-circle" size={32} className="text-text-muted" />
            <p className="mt-4 text-text">Katalog tidak dapat dimuat. Coba lagi.</p>
            <button type="button" onClick={() => updateParams({ page })} className="btn-primary mt-5 min-h-11">Muat ulang</button>
          </div>
        ) : list.length === 0 ? (
          <div className="flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center">
            <Icon name="search-x" size={32} className="text-text-muted" />
            <h2 className="mt-4 text-xl font-bold text-text">Belum ada komik di sini</h2>
            <p className="mt-2 text-text-muted">Coba format atau genre lainnya.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button type="button" onClick={() => updateParams({ genre: '', page: 1 })} className="btn-primary min-h-11">Reset filter</button>
              <Link to="/cari" className="btn-ghost inline-flex min-h-11 items-center">Cari komik</Link>
            </div>
          </div>
        ) : <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {list.map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 6} />)}
          </div>
          <div className="mt-8 flex flex-col items-center gap-3">
            <p className="text-sm text-text-muted">Menampilkan {list.length} komik, halaman {page} dari {totalPages}</p>
            <Pagination page={page} totalPages={totalPages} onChange={changePage} />
          </div>
        </>}
      </section>

      {genres.length > 0 && <section className="mt-28" aria-labelledby="genre-heading">
        <div className="rounded-2xl border border-border bg-surface p-6 md:p-8">
          <h2 id="genre-heading" className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Jelajahi genre</h2>
          <p className="mt-2 text-text-muted">Saring daftar komik berdasarkan genre.</p>
          <div className="mt-6 flex min-h-[120px] flex-wrap content-start gap-2">
            {visibleGenres.map((item) => <button key={item.id} type="button" onClick={() => changeGenre(item.id)} aria-pressed={genre === item.id}
              className={`min-h-11 rounded-full border px-3 text-sm active:opacity-80 ${genre === item.id ? 'border-accent bg-accent text-on-accent' : 'border-control-border bg-surface text-text hover:border-accent hover:bg-surface-muted'}`}>
              {item.name}
            </button>)}
            {genres.length > 6 && <button type="button" onClick={() => setShowAllGenres((value) => !value)} aria-expanded={showAllGenres}
              className="btn-ghost min-h-11 rounded-full px-3 text-sm">
              {showAllGenres ? 'Tampilkan lebih sedikit' : 'Tampilkan semua genre'}<Icon name={showAllGenres ? 'arrow-up' : 'chevron-down'} size={16} />
            </button>}
          </div>
        </div>
      </section>}
    </div>
  );
}
