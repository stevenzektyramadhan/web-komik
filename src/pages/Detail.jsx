import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { getManga, getChapters, getPopular } from '../api/softkomik';
import Icon from '../components/Icon';
import { DetailSkeleton } from '../components/Skeletons';
import MangaCard from '../components/MangaCard';
import { getFriendlyError } from '../lib/errors';
import { parseChapterLabel } from '../lib/format';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePageMeta } from '../hooks/usePageMeta';

function getChapterNumber(chapter) {
  const raw = String(chapter?.chapter || chapter?.id || '')
    .trim()
    .replace(/^ch\.?\s*/i, '')
    .replace(/^0+(?=\d)/, '');
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : Number.NaN;
}

function formatTanggal(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function getBackLabel(from) {
  if (from?.startsWith('/kategori')) return 'Kembali ke Kategori';
  if (from?.startsWith('/cari')) return 'Kembali ke Pencarian';
  if (from?.startsWith('/favorit')) return 'Kembali ke Favorit';
  if (from?.startsWith('/riwayat')) return 'Kembali ke Riwayat';
  if (from === '/') return 'Kembali ke Beranda';
  return 'Kembali';
}

export default function Detail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [manga, setManga] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const [coverFailed, setCoverFailed] = useState(false);
  const [popular, setPopular] = useState([]);
  const [chapterQuery, setChapterQuery] = useState('');
  const [chapterDesc, setChapterDesc] = useState(true);
  const [favorit, setFavorit] = useLocalStorage('webkomik_favorit', []);
  const [riwayat] = useLocalStorage('webkomik_riwayat', []);
  const isFavorit = favorit.some((f) => f.id === id);
  const historyEntry = riwayat.find((item) => item.id === id) || null;
  const historyChapterNum =
    typeof historyEntry?.chapterNumber === 'number'
      ? historyEntry.chapterNumber
      : getChapterNumber({ chapter: historyEntry?.chapter, id: historyEntry?.chapterId });
  const firstChapter = chapters[0] || null;
  const latestChapter = chapters[chapters.length - 1] || null;
  const backTo = location.state?.from;

  const visibleChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    const filtered = q
      ? chapters.filter(
          (chapter) =>
            String(chapter.chapter || '').toLowerCase().includes(q) ||
            String(chapter.title || '').toLowerCase().includes(q)
        )
      : chapters;
    return [...filtered].sort((a, b) => {
      const aNum = getChapterNumber(a);
      const bNum = getChapterNumber(b);
      if (Number.isFinite(aNum) && Number.isFinite(bNum)) {
        return chapterDesc ? bNum - aNum : aNum - bNum;
      }
      return chapterDesc
        ? String(b.id).localeCompare(String(a.id))
        : String(a.id).localeCompare(String(b.id));
    });
  }, [chapters, chapterQuery, chapterDesc]);

  const goBack = () => {
    if (backTo) navigate(backTo);
    else if (window.history.length > 1) navigate(-1);
    else navigate('/');
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setManga(null);
    setChapters([]);
    setCoverFailed(false);
    setChapterQuery('');
    (async () => {
      try {
        const [data, list] = await Promise.all([getManga(id), getChapters(id)]);
        if (!active) return;
        setManga(data);
        setChapters(list);
      } catch (caught) {
        if (active) setError(caught);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [id, retryKey]);

  useEffect(() => {
    if (!error) return undefined;
    let active = true;
    getPopular(4).then(({ results }) => { if (active) setPopular(results); }).catch(() => { if (active) setPopular([]); });
    return () => { active = false; };
  }, [error]);

  const toggleFavorit = () => {
    if (isFavorit) setFavorit(favorit.filter((item) => item.id !== id));
    else {
      setFavorit([
        ...favorit,
        {
          id: manga.id,
          title: manga.title,
          cover: manga.cover,
          type: manga.type || '',
          latestChapter: latestChapter?.chapter || '',
        },
      ]);
    }
  };

  usePageMeta(
    manga ? `${manga.title} | WebKomik` : 'Detail Komik | WebKomik',
    manga?.description ? manga.description.replace(/\s+/g, ' ').slice(0, 160) : 'Detail komik, sinopsis, dan daftar chapter bahasa Indonesia di WebKomik.'
  );

  if (loading) return <DetailSkeleton />;
  if (error || !manga) {
    const friendly = getFriendlyError(error || { status: 404, code: 'NOT_FOUND' }, 'Detail komik gagal dimuat', 'Komik tidak ditemukan');
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-10">
          <Icon name="alert-circle" size={32} className="text-accent-text" />
          <h1 className="mt-4 text-2xl font-bold text-text">{friendly.title}</h1>
          <p className="mt-2 max-w-lg text-text-muted">{friendly.message}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-primary"><Icon name="refresh" />Coba lagi</button>
            <Link to="/" className="btn-ghost"><Icon name="arrow-left" />Kembali ke Beranda</Link>
          </div>
        </section>
        {popular.length > 0 && <section className="mt-16" aria-labelledby="detail-popular">
          <h2 id="detail-popular" className="mb-6 text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Komik populer</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:gap-5">
            {popular.slice(0, 4).map((item, index) => <MangaCard key={item.id} manga={item} priority={index < 4} />)}
          </div>
        </section>}
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <button type="button" onClick={goBack} className="mb-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm text-text-muted transition-colors hover:text-text">
        <Icon name="arrow-left" />{getBackLabel(backTo)}
      </button>

      <section className="mb-10 flex flex-col gap-6 sm:flex-row">
        <div className="aspect-[3/4] w-48 shrink-0 overflow-hidden rounded-xl border border-border bg-cover-fallback sm:w-56 lg:w-60">
          {manga.cover && !coverFailed ? (
            <img src={manga.cover} alt={`Sampul ${manga.title}`} loading="eager" fetchPriority="high" decoding="async" onError={() => setCoverFailed(true)} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-text-muted"><Icon name="book-open" size={36} /><span className="text-sm">Sampul belum tersedia</span></div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h1 className="text-balance text-3xl font-bold text-text md:text-4xl">{manga.title}</h1>
          {manga.altTitles?.length > 0 && <p className="mt-2 text-sm leading-relaxed text-text-muted">{manga.altTitles.join(', ')}</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            {manga.year && <span className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm text-text-muted">{manga.year}</span>}
            {manga.status && <span className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm capitalize text-text-muted">{manga.status === 'ongoing' ? 'Ongoing' : 'Selesai'}</span>}
            {(manga.type || manga.originalLanguage) && <span className="rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm capitalize text-text-muted">{manga.type || manga.originalLanguage}</span>}
            {manga.authors?.map((author) => <span key={author} className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm text-text-muted"><Icon name="pen-line" size={16} />{author}</span>)}
          </div>
          {manga.genres?.length > 0 && (() => {
            const rawType = String(manga.type || '').toLowerCase();
            const validFormat = ['manga', 'manhwa', 'manhua'].includes(rawType) ? rawType : '';
            return (
              <div className="mt-4 flex flex-wrap gap-2">
                {manga.genres.map((genre) => (
                  <Link
                    key={genre}
                    to={
                      validFormat
                        ? `/kategori?format=${encodeURIComponent(validFormat)}&genre=${encodeURIComponent(genre)}`
                        : `/kategori?genre=${encodeURIComponent(genre)}`
                    }
                    className="inline-flex min-h-[44px] items-center rounded-full border border-control-border bg-surface px-3.5 py-1.5 text-sm text-text-muted transition-colors hover:border-accent hover:text-accent-text"
                  >
                    {genre}
                  </Link>
                ))}
              </div>
            );
          })()}
          <div className="mt-5 flex flex-wrap gap-3">
            {(historyEntry?.chapterId || firstChapter) && (
              <Link
                to={`/komik/${id}/baca/${historyEntry?.chapterId ?? firstChapter.id}`}
                className="btn-primary"
              >
                <Icon name="book-open" size={18} />
                {historyEntry?.chapterId
                  ? `Lanjut baca Ch. ${historyEntry.chapter || '?'}`
                  : 'Baca dari awal'}
              </Link>
            )}
            <button
              type="button"
              onClick={toggleFavorit}
              aria-pressed={isFavorit}
              className="btn-ghost"
            >
              <Icon name="bookmark" filled={isFavorit} />
              {isFavorit ? 'Tersimpan di favorit' : 'Tambah ke favorit'}
            </button>
          </div>
          {manga.description && <p className="mt-5 whitespace-pre-line text-base leading-relaxed text-text-muted">{manga.description}</p>}
        </div>
      </section>

      <section className="mt-20 lg:mt-24">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-text md:text-[2.5rem] md:leading-tight">Daftar Chapter</h2>
            <p className="mt-1 text-sm text-text-muted">
              {chapterQuery.trim()
                ? `${visibleChapters.length} dari ${chapters.length} chapter`
                : `${chapters.length} chapter`}
            </p>
          </div>
          {chapters.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="sr-only" htmlFor="chapter-search">Cari chapter</label>
              <input
                id="chapter-search"
                type="search"
                inputMode="decimal"
                value={chapterQuery}
                onChange={(event) => setChapterQuery(event.target.value)}
                placeholder="Cari chapter…"
                className="input-field min-h-11 w-40 sm:w-48"
              />
              <button
                type="button"
                aria-pressed={chapterDesc}
                onClick={() => setChapterDesc((value) => !value)}
                className="btn-ghost min-h-11 text-sm"
              >
                {chapterDesc ? 'Terbaru dulu' : 'Terlama dulu'}
              </button>
            </div>
          )}
        </div>
        {chapters.length === 0 ? (
          <div className="flex min-h-[220px] flex-col items-center justify-center rounded-xl border border-border bg-surface px-4 text-center text-text-muted"><Icon name="book-open" size={28} /><p className="mt-3">Belum ada chapter bahasa Indonesia untuk komik ini.</p></div>
        ) : visibleChapters.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface py-8 text-center text-text-muted">
            Chapter &quot;{chapterQuery.trim()}&quot; tidak ditemukan.
          </p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {visibleChapters.map((chapter) => {
              const { label: chLabel, isEnd } = parseChapterLabel(chapter.chapter || chapter.id);
              const isLastRead = historyEntry?.chapterId === chapter.id;
              const chNum = getChapterNumber(chapter);
              const isRead =
                !isLastRead &&
                Number.isFinite(historyChapterNum) &&
                Number.isFinite(chNum) &&
                chNum < historyChapterNum;
              return (
                <Link
                  key={chapter.id}
                  to={`/komik/${id}/baca/${chapter.id}`}
                  className={`flex min-h-[52px] items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm transition-colors hover:bg-surface-muted focus-visible:bg-surface-muted ${
                    isLastRead
                      ? 'border-accent/60 bg-accent/5'
                      : 'border-border bg-surface'
                  } ${isRead ? 'text-text-subtle' : ''}`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`shrink-0 font-bold ${isRead ? 'text-text-subtle' : 'text-accent-text'}`}>
                      {chLabel || 'Ch. ?'}
                    </span>
                    {isEnd && (
                      <span className="shrink-0 rounded-full bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-muted">
                        Tamat
                      </span>
                    )}
                    {isLastRead && (
                      <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-semibold text-accent-text">
                        Terakhir dibaca
                      </span>
                    )}
                    {chapter.title && <span className={`truncate ${isRead ? 'text-text-subtle' : 'text-text'}`}>{chapter.title}</span>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-text-subtle">
                    {isRead && <span aria-label="Sudah dibaca">✓</span>}
                    <span className="hidden sm:inline">{chapter.group}</span>
                    <span className="hidden sm:inline">{formatTanggal(chapter.publishAt)}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
