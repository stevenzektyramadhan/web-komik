import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPopular } from '../api/softkomik';
import Icon from '../components/Icon';
import MangaCard from '../components/MangaCard';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatPosisi, progressPersen } from '../lib/format';

function formatWaktu(ts) {
  if (!ts) return '';
  const date = new Date(ts);
  const diff = Date.now() - ts;
  if (diff < 60 * 60 * 1000) return 'Baru saja';
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} jam lalu`;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function HistoryCover({ cover, title, priority = false }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [cover]);
  return <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-cover-fallback">
    {cover && !failed ? <img src={cover} alt={title ? `Sampul ${title}` : ''} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" onError={() => setFailed(true)} className="h-full w-full object-cover" />
      : <div className="flex h-full items-center justify-center"><Icon name="book-open" size={22} className="text-text-muted" /></div>}
  </div>;
}

export default function Riwayat() {
  const [riwayat, setRiwayat] = useLocalStorage('webkomik_riwayat', []);
  const [popular, setPopular] = useState([]);
  const [undo, setUndo] = useState(null);
  const undoTimerRef = useRef(null);
  usePageMeta('Riwayat Baca | WebKomik', 'Riwayat chapter yang pernah kamu baca di WebKomik.');

  useEffect(() => {
    if (riwayat.length > 0) return undefined;
    let active = true;
    getPopular(6).then(({ results }) => { if (active) setPopular(results); }).catch(() => { if (active) setPopular([]); });
    return () => { active = false; };
  }, [riwayat.length]);

  useEffect(() => () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  const scheduleUndoClear = () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndo(null), 5000);
  };

  const hapusSatu = (id, chapterId) => {
    const index = riwayat.findIndex((item) => item.id === id && item.chapterId === chapterId);
    if (index < 0) return;
    const item = riwayat[index];
    setRiwayat((current) => current.filter((entry) => !(entry.id === id && entry.chapterId === chapterId)));
    setUndo({ item, index, all: false });
    scheduleUndoClear();
  };

  const hapusSemua = () => {
    if (riwayat.length === 0) return;
    setUndo({ items: riwayat, all: true });
    setRiwayat([]);
    scheduleUndoClear();
  };

  const restore = () => {
    if (!undo) return;
    if (undo.all) {
      setRiwayat(undo.items);
    } else {
      setRiwayat((current) => {
        if (current.some((entry) => entry.id === undo.item.id && entry.chapterId === undo.item.chapterId)) {
          return current;
        }
        const next = [...current];
        const targetIndex = Math.min(Math.max(0, undo.index), next.length);
        next.splice(targetIndex, 0, undo.item);
        return next;
      });
    }
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndo(null);
  };
  const recommendations = popular.length > 0 && <section className="mt-28">
    <h2 className="text-3xl font-bold tracking-tight text-text md:text-[2.5rem] md:leading-tight">Mungkin kamu suka</h2>
    <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {popular.slice(0, 6).map((manga, index) => <MangaCard key={manga.id} manga={manga} priority={index < 6} />)}
    </div>
  </section>;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-text md:text-5xl">Riwayat Baca</h1>
          <p className="mt-3 text-text-muted">Lanjutkan membaca dari tempat terakhir.</p>
        </div>
        {riwayat.length > 0 && <button type="button" onClick={hapusSemua} className="btn-ghost inline-flex min-h-11 items-center gap-2"><Icon name="trash" size={18} />Hapus semua</button>}
      </header>
      {riwayat.length === 0 ? <>
        <section className="mt-12 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-12">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted text-accent-text"><Icon name="history" size={32} /></div>
          <h2 className="mt-5 text-balance text-2xl font-bold text-text md:text-3xl">Belum ada riwayat baca</h2>
          <p className="mt-3 max-w-md text-text-muted">Komik yang kamu baca akan muncul di sini.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/kategori" className="btn-primary inline-flex min-h-11 items-center">Mulai baca</Link>
            <Link to="/" className="btn-ghost inline-flex min-h-11 items-center">Ke beranda</Link>
          </div>
        </section>
        {recommendations}
      </> : <section className="mt-12 space-y-3" aria-label="Riwayat membaca">
        {riwayat.map((item, index) => {
          const position = formatPosisi(item);
          const progress = progressPersen(item);
          return <article key={`${item.id}${item.chapterId}`} className="relative rounded-xl border border-border bg-surface p-3 hover:border-accent">
            <Link to={item.source === 'komiku' ? `/komiku/${item.id}/baca/${item.chapterId}` : `/komik/${item.id}/baca/${item.chapterId}`} className="flex min-h-20 items-center gap-4 pr-12">
              <HistoryCover cover={item.cover} title={item.title} priority={index === 0} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-text">{item.title}</p>
                <p className="mt-1 text-sm text-accent-text">Lanjutkan Ch. {item.chapter || '?'}{position ? <span className="text-text-muted">, posisi {position}</span> : null}</p>
                {progress !== null && <progress className="reading-progress mt-2" value={progress} max={100} aria-label="Kemajuan membaca" />}
                <p className="mt-1 text-xs text-text-muted">{formatWaktu(item.at)}</p>
              </div>
            </Link>
            <button type="button" onClick={() => hapusSatu(item.id, item.chapterId)} aria-label={`Hapus ${item.title} Ch. ${item.chapter || '?'} dari riwayat`}
              className="absolute right-2 top-2 grid h-11 w-11 min-h-[44px] min-w-[44px] place-items-center rounded-full bg-overlay/80 text-on-accent hover:bg-accent active:opacity-80">
              <Icon name="close" size={18} />
            </button>
          </article>;
        })}
      </section>}
      {undo && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-text shadow-lg md:bottom-6 md:w-auto"
        >
          <span>{undo.all ? 'Semua riwayat dihapus' : 'Dihapus dari riwayat'}</span>
          <button
            type="button"
            onClick={restore}
            className="min-h-[44px] px-2 font-semibold text-accent-text hover:underline"
          >
            Urungkan
          </button>
        </div>
      )}
    </div>
  );
}
