import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getManga, getChapters, getChapterImages } from '../api/softkomik';
import Icon from '../components/Icon';
import Loading from '../components/Loading';
import { getFriendlyError } from '../lib/errors';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePageMeta } from '../hooks/usePageMeta';

const READER_MODE_KEY = 'webkomik_reader_mode';

function getSavedMode() {
  try {
    const m = window.localStorage.getItem(READER_MODE_KEY);
    return m === 'page' ? 'page' : 'scroll';
  } catch {
    return 'scroll';
  }
}

export default function Baca() {
  const { id, chapterId } = useParams();
  const navigate = useNavigate();
  const [manga, setManga] = useState(null);
  const [chapters, setChapters] = useState([]);
  const [images, setImages] = useState([]);
  const [chapterInfo, setChapterInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryKey, setRetryKey] = useState(0);
  const [failedImages, setFailedImages] = useState(new Set());
  const [loadedImages, setLoadedImages] = useState(new Set());
  const [mode, setMode] = useState(getSavedMode); // 'scroll' | 'page'
  const [pageIdx, setPageIdx] = useState(0);
  const [imgServer, setImgServer] = useState(null); // { getImageUrl }
  // eslint-disable-next-line no-unused-vars
  const [riwayat, setRiwayat] = useLocalStorage('webkomik_riwayat', []);
  const scrollRef = useRef(0); // posisi scroll untuk menyimpan kemajuan
  const [autoLoading, setAutoLoading] = useState(false); // auto-load chapter berikutnya
  const autoLoadingRef = useRef(false);
  const suppressAutoLoadRef = useRef(false); // cegah auto-load beruntun saat restore posisi

  // Simpan preferensi mode reader yang dipilih user.
  useEffect(() => {
    try {
      window.localStorage.setItem(READER_MODE_KEY, mode);
    } catch {
      // abaikan (storage penuh / private mode)
    }
  }, [mode]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setFailedImages(new Set());
    setLoadedImages(new Set());
    setPageIdx(0);
    scrollRef.current = 0;
    (async () => {
      try {
        const [m, chs, img] = await Promise.all([
          getManga(id),
          getChapters(id),
          getChapterImages(chapterId, id),
        ]);
        if (!active) return;
        setManga(m);
        setChapters(chs);
        setImages(img.files);
        setImgServer({ getImageUrl: img.getImageUrl });
        const info = chs.find((c) => c.id === chapterId) || {
          chapter: '?',
          title: '',
        };
        setChapterInfo(info);
        // Restore posisi baca terakhir untuk chapter yang sama.
        try {
          const raw = window.localStorage.getItem('webkomik_riwayat');
          const list = raw ? JSON.parse(raw) : [];
          const saved = list.find((r) => r.id === id && r.chapterId === chapterId);
          if (saved && img.files.length) {
            if (typeof saved.pageIdx === 'number' && saved.totalPages) {
              setPageIdx(Math.min(saved.pageIdx, img.files.length - 1));
            } else if (typeof saved.progress === 'number' && saved.progress > 0) {
              // Batasi ke 90% supaya tidak langsung memicu auto-load chapter
              // berikutnya; sambil itu, tahan auto-load sementara (suppress).
              suppressAutoLoadRef.current = true;
              setTimeout(() => {
                const maxScroll = Math.max(
                  1,
                  document.documentElement.scrollHeight - window.innerHeight
                );
                window.scrollTo({ top: Math.min(0.9, saved.progress / 100) * maxScroll });
              }, 400);
            }
          }
        } catch {
          // abaikan (localStorage tidak tersedia / data korup)
        }
        // Catat riwayat baca
        setRiwayat((prev) => [
          { id, title: m.title, cover: m.cover, chapter: info.chapter, chapterId, at: Date.now() },
          ...prev.filter((r) => r.id !== id),
        ].slice(0, 50));
      } catch (e) {
        if (active) setError(e);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [id, chapterId, setRiwayat, retryKey]);

  // Scroll ke atas saat ganti chapter
  useEffect(() => {
    if (mode === 'scroll') {
      window.scrollTo({ top: 0 });
    } else {
      setPageIdx(0);
    }
  }, [chapterId, mode]);

  const idx = chapters.findIndex((c) => c.id === chapterId);
  const prevChapter = idx > 0 ? chapters[idx - 1] : null;
  const nextChapter = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  // SEO: judul & deskripsi chapter yang sedang dibaca
  usePageMeta(
    chapterInfo
      ? `Ch. ${chapterInfo.chapter || '?'} | ${manga?.title || 'Membaca'} | WebKomik`
      : 'Membaca | WebKomik',
    'Baca komik manga, manhwa, dan manhua bahasa Indonesia secara gratis di WebKomik.'
  );

  // Simpan posisi baca ke riwayat: langsung saat ganti chapter,
  // dan (mode scroll) di-throttle 2 detik saat scroll berhenti.
  const saveProgress = () => {
    if (!chapterInfo || !manga) return;
    const total = images.length || 1;
    let progress = 0;
    if (mode === 'page') {
      progress = total ? Math.min(99, Math.round(((pageIdx + 1) / total) * 100)) : 0;
    } else {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      progress = Math.min(99, Math.round(((scrollRef.current || 0) / maxScroll) * 100));
    }
    setRiwayat((prev) => [
      {
        id,
        title: manga.title,
        cover: manga.cover,
        chapter: chapterInfo.chapter,
        chapterId,
        source: undefined,
        pageIdx: mode === 'page' ? pageIdx : undefined,
        totalPages: mode === 'page' ? total : undefined,
        progress,
        at: Date.now(),
      },
      ...prev.filter((r) => r.id !== id),
    ].slice(0, 50));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const saveProgressRef = useRef(saveProgress);
  saveProgressRef.current = saveProgress;

  // Mode halaman: catat posisi saat berpindah page.
  useEffect(() => {
    if (mode === 'page' && images.length > 0) saveProgress();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageIdx, mode, images.length]);

  // Mode scroll: simpan saat scroll berhenti (throttle 2 detik).
  useEffect(() => {
    if (mode !== 'scroll') return undefined;
    let timer = null;
    const onScroll = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        scrollRef.current = window.scrollY || 0;
        saveProgressRef.current();
      }, 2000);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [mode]);

  // Auto-load chapter berikutnya (mode scroll): saat user mendekati bagian
  // bawah (≥90% tinggi halaman) dan ada chapter berikutnya, otomatis pindah
  // ke chapter itu tanpa klik. Dipasang di window scroll supaya berfungsi
  // juga saat tinggi dokumen berubah setelah gambar selesai dimuat.
  // nextChapter disimpan di ref supaya listener scroll tetap terpasang
  // (tidak di-mount ulang) dan tidak memicu beruntun saat chapter berganti.
  // suppressAutoLoadRef menahan trigger saat posisi dipulihkan dari riwayat.
  const autoLoadRef = useRef(null);
  autoLoadRef.current = nextChapter;
  useEffect(() => {
    if (mode !== 'scroll') return undefined;
    const checkAutoLoad = () => {
      const nc = autoLoadRef.current;
      if (suppressAutoLoadRef.current || !nc || autoLoadingRef.current) return;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pos = (window.scrollY || 0) / maxScroll;
      if (pos >= 0.9) {
        autoLoadingRef.current = true;
        setAutoLoading(true);
        navigate(`/komik/${id}/baca/${nc.id}`);
      }
    };
    window.addEventListener('scroll', checkAutoLoad, { passive: true });
    return () => window.removeEventListener('scroll', checkAutoLoad);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, id, navigate]);

  // Reset flag auto-load & suppress saat chapter berganti.
  useEffect(() => {
    autoLoadingRef.current = false;
    suppressAutoLoadRef.current = false;
    setAutoLoading(false);
  }, [chapterId]);

  // Tidak aktif saat fokus di input/textarea/select.
  useEffect(() => {
    const goPrev = () => {
      if (mode === 'page') {
        if (pageIdx > 0) setPageIdx((p) => Math.max(0, p - 1));
        else if (prevChapter) navigate(`/komik/${id}/baca/${prevChapter.id}`);
      } else if (prevChapter) {
        navigate(`/komik/${id}/baca/${prevChapter.id}`);
      }
    };
    const goNext = () => {
      if (mode === 'page') {
        if (pageIdx < images.length - 1)
          setPageIdx((p) => Math.min(images.length - 1, p + 1));
        else if (nextChapter) navigate(`/komik/${id}/baca/${nextChapter.id}`);
      } else if (nextChapter) {
        navigate(`/komik/${id}/baca/${nextChapter.id}`);
      }
    };
    const onKey = (e) => {
      const t = e.target;
      if (
        t &&
        (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        if (mode === 'page') setPageIdx(0);
        else window.scrollTo({ top: 0 });
      } else if (e.key === 'End') {
        e.preventDefault();
        if (mode === 'page') setPageIdx(images.length - 1);
        else window.scrollTo({ top: document.documentElement.scrollHeight });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, pageIdx, prevChapter, nextChapter, id, images.length]);

  if (loading) return <div role="status" aria-live="polite"><Loading label="Memuat chapter..." /></div>;
  if (error || images.length === 0) {
    const friendly = error ? getFriendlyError(error, 'Chapter gagal dimuat') : { title: 'Chapter belum tersedia', message: 'Chapter ini belum tersedia atau memerlukan login di SoftKomik.' };
    return <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8"><section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-12"><Icon name={error ? 'alert-circle' : 'book-open'} size={32} className="text-accent-text" /><h1 className="mt-4 text-2xl font-bold text-text">{friendly.title}</h1><p className="mt-2 max-w-lg text-text-muted">{friendly.message}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-primary"><Icon name="refresh" />Coba lagi</button><Link to={`/komik/${id}`} className="btn-ghost"><Icon name="arrow-left" />Kembali ke detail</Link></div></section></div>;
  }

  const chapterLabel = `Ch. ${chapterInfo?.chapter || '?'}`;
  const imageFallback = <div className="flex min-h-[280px] w-full max-w-3xl flex-col items-center justify-center gap-3 bg-surface-muted text-text-muted"><Icon name="image" size={32} /><span>Gambar halaman ini gagal dimuat</span></div>;
  return (
    <div className="mx-auto w-full max-w-5xl px-0 py-0">
      <div className="sticky top-16 z-40 border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2"><Link to={`/komik/${id}`} className="icon-button shrink-0" aria-label="Kembali ke detail komik"><Icon name="arrow-left" /></Link><span className="truncate font-medium text-text">{manga?.title}</span><span className="hidden shrink-0 text-accent-text sm:inline">{chapterLabel}</span>{chapterInfo?.title && <span className="hidden max-w-48 truncate text-text-muted md:inline">{chapterInfo.title}</span>}</div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {prevChapter && <Link to={`/komik/${id}/baca/${prevChapter.id}`} className="icon-button hidden sm:inline-flex" aria-label="Chapter sebelumnya" title={`Chapter sebelumnya, Ch. ${prevChapter.chapter || '?'}`}><Icon name="chevron-left" /></Link>}
            {nextChapter && <Link to={`/komik/${id}/baca/${nextChapter.id}`} className="icon-button hidden sm:inline-flex" aria-label="Chapter berikutnya" title={`Chapter berikutnya, Ch. ${nextChapter.chapter || '?'}`}><Icon name="chevron-right" /></Link>}
            <select aria-label="Pilih chapter" value={chapterId} onChange={(event) => navigate(`/komik/${id}/baca/${event.target.value}`)} className="input-field !w-auto max-w-[140px] !px-2 text-xs sm:max-w-[220px]">{chapters.map((chapter) => <option key={chapter.id} value={chapter.id}>{`Ch. ${chapter.chapter || '?'}${chapter.title ? `, ${chapter.title}` : ''}`}</option>)}</select>
            <button type="button" onClick={() => setMode('scroll')} aria-pressed={mode === 'scroll'} className={mode === 'scroll' ? 'btn-primary px-3 text-xs sm:text-sm' : 'btn-ghost px-3 text-xs sm:text-sm'}><Icon name="scroll-text" />Scroll</button>
            <button type="button" onClick={() => setMode('page')} aria-pressed={mode === 'page'} className={mode === 'page' ? 'btn-primary px-3 text-xs sm:text-sm' : 'btn-ghost px-3 text-xs sm:text-sm'}><Icon name="image" />Halaman</button>
          </div>
        </div>
      </div>

      <nav aria-label="Navigasi chapter" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4">
        {prevChapter ? <Link to={`/komik/${id}/baca/${prevChapter.id}`} className="btn-ghost px-3 text-xs sm:text-sm"><Icon name="chevron-left" />Chapter sebelumnya</Link> : <span />}
        <span className="hidden text-sm text-text-muted sm:inline">Bahasa Indonesia</span>
        {nextChapter ? <Link to={`/komik/${id}/baca/${nextChapter.id}`} className="btn-primary px-3 text-xs sm:text-sm">Chapter berikutnya<Icon name="chevron-right" /></Link> : <span />}
      </nav>

      {mode === 'scroll' ? (
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
          {images.map((image, index) => {
            const isLoaded = loadedImages.has(index);
            const isFailed = failedImages.has(index);
            return (
              <div
                key={`${chapterId}-${index}`}
                className={!isLoaded && !isFailed ? 'aspect-[2/3] w-full animate-pulse bg-surface-muted' : 'w-full'}
              >
                {isFailed ? (
                  imageFallback
                ) : (
                  <img
                    src={imgServer.getImageUrl(image)}
                    alt={`Halaman ${index + 1} ${manga?.title || ''} chapter ${chapterInfo?.chapter || ''}`}
                    loading={index < 2 ? 'eager' : 'lazy'}
                    fetchPriority={index < 2 ? 'high' : undefined}
                    decoding="async"
                    onLoad={() => setLoadedImages((loaded) => new Set(loaded).add(index))}
                    onError={() => setFailedImages((failed) => new Set(failed).add(index))}
                    className={isLoaded ? 'block h-auto w-full' : 'h-full w-full object-contain'}
                  />
                )}
              </div>
            );
          })}
          {nextChapter && (
            <div className="py-10 text-center text-sm text-text-muted">
              {autoLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent" />
                  Memuat chapter berikutnya…
                </span>
              ) : (
                <Link to={`/komik/${id}/baca/${nextChapter.id}`} className="inline-flex min-h-[44px] items-center gap-2 text-accent-text hover:underline">
                  Lanjutkan ke Ch. {nextChapter.chapter || '?'}
                  <Icon name="chevron-right" />
                </Link>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="relative flex flex-col items-center">
          <div className={`flex min-h-[60vh] w-full max-w-3xl items-center justify-center ${!loadedImages.has(pageIdx) && !failedImages.has(pageIdx) ? 'animate-pulse bg-surface-muted' : ''}`}>
            {failedImages.has(pageIdx) ? (
              imageFallback
            ) : (
              <img
                src={imgServer.getImageUrl(images[pageIdx])}
                alt={`Halaman ${pageIdx + 1} ${manga?.title || ''} chapter ${chapterInfo?.chapter || ''}`}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setLoadedImages((loaded) => new Set(loaded).add(pageIdx))}
                onError={() => setFailedImages((failed) => new Set(failed).add(pageIdx))}
                className="max-h-[80vh] w-auto max-w-full object-contain"
              />
            )}
          </div>
          <div className="mt-4 flex items-center gap-3 pb-6">
            <button type="button" onClick={() => setPageIdx((page) => Math.max(0, page - 1))} disabled={pageIdx === 0} aria-label="Halaman sebelumnya" className="icon-button disabled:opacity-50"><Icon name="chevron-left" /></button>
            <span className="text-sm text-text-muted">{pageIdx + 1} / {images.length}</span>
            <button type="button" onClick={() => setPageIdx((page) => Math.min(images.length - 1, page + 1))} disabled={pageIdx >= images.length - 1} aria-label="Halaman berikutnya" className="icon-button disabled:opacity-50"><Icon name="chevron-right" /></button>
          </div>
        </div>
      )}

      <nav aria-label="Navigasi chapter bawah" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6">{prevChapter ? <Link to={`/komik/${id}/baca/${prevChapter.id}`} className="btn-ghost px-3 text-xs sm:text-sm"><Icon name="chevron-left" />Chapter sebelumnya</Link> : <span />}<Link to={`/komik/${id}`} className="hidden min-h-[44px] items-center text-sm text-text-muted hover:text-accent-text sm:inline-flex">Kembali ke daftar chapter</Link>{nextChapter ? <Link to={`/komik/${id}/baca/${nextChapter.id}`} className="btn-primary px-3 text-xs sm:text-sm">Lanjutkan ke Ch. {nextChapter.chapter || '?'}<Icon name="chevron-right" /></Link> : <span />}</nav>
    </div>
  );
}
