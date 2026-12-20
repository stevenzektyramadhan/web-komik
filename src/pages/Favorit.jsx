import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPopular } from '../api/softkomik';
import Icon from '../components/Icon';
import MangaCard from '../components/MangaCard';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Favorit() {
  const [favorit, setFavorit] = useLocalStorage('webkomik_favorit', []);
  const [popular, setPopular] = useState([]);
  const [undo, setUndo] = useState(null);
  const undoTimerRef = useRef(null);
  usePageMeta('Favorit Saya | WebKomik', 'Daftar komik favorit yang kamu simpan di WebKomik.');

  useEffect(() => {
    if (favorit.length > 0) return undefined;
    let active = true;
    getPopular(6).then(({ results }) => { if (active) setPopular(results); }).catch(() => { if (active) setPopular([]); });
    return () => { active = false; };
  }, [favorit.length]);

  useEffect(() => () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
  }, []);

  const removeWithUndo = (item) => {
    const index = favorit.findIndex((entry) => entry.id === item.id);
    if (index < 0) return;
    setFavorit((current) => current.filter((entry) => entry.id !== item.id));
    setUndo({ item, index });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndo(null), 5000);
  };

  const restore = () => {
    if (!undo) return;
    setFavorit((current) => {
      if (current.some((entry) => entry.id === undo.item.id)) return current;
      const next = [...current];
      const targetIndex = Math.min(Math.max(0, undo.index), next.length);
      next.splice(targetIndex, 0, undo.item);
      return next;
    });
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
      <header>
        <h1 className="text-4xl font-bold tracking-tight text-text md:text-5xl">Favorit Saya</h1>
        <p className="mt-3 text-text-muted">Komik pilihanmu tersimpan di sini.</p>
      </header>
      {favorit.length === 0 ? <>
        <section className="mt-12 flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-12">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-surface-muted text-accent-text"><Icon name="bookmark" size={32} /></div>
          <h2 className="mt-5 text-balance text-2xl font-bold text-text md:text-3xl">Belum ada komik favorit</h2>
          <p className="mt-3 max-w-md text-text-muted">Simpan komik yang kamu suka agar mudah ditemukan lagi.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/kategori" className="btn-primary inline-flex min-h-11 items-center">Jelajahi kategori</Link>
            <Link to="/cari" className="btn-ghost inline-flex min-h-11 items-center">Cari komik</Link>
          </div>
        </section>
        {recommendations}
      </> : <section className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6" aria-label="Komik favorit">
        {favorit.map((manga, index) => <div key={manga.id} className="relative">
          <MangaCard manga={manga} priority={index < 6} />
          <button
            type="button"
            onClick={() => removeWithUndo(manga)}
            aria-label={`Hapus ${manga.title} dari favorit`}
            className="absolute right-2 top-2 z-10 grid h-11 w-11 min-h-[44px] min-w-[44px] place-items-center rounded-full bg-overlay/80 text-on-accent hover:bg-accent active:opacity-80"
          >
            <Icon name="close" size={18} />
          </button>
        </div>)}
      </section>}
      {undo && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-text shadow-lg md:bottom-6 md:w-auto"
        >
          <span>Dihapus dari favorit</span>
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
