import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getManga, getChapters, getChapterImages } from '../api/softkomik';
import Icon from '../components/Icon';
import { ReaderSkeleton } from '../components/Skeletons';
import { getFriendlyError } from '../lib/errors';
import { parseChapterLabel } from '../lib/format';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { usePageMeta } from '../hooks/usePageMeta';

const READER_MODE_KEY = 'webkomik_reader_mode';

function getSavedMode() {
  try {
    const saved = window.localStorage.getItem(READER_MODE_KEY);
    if (saved === 'halaman' || saved === 'page') return 'halaman';
    return 'gulir';
  } catch {
    return 'gulir';
  }
}

function getNumericChapter(value, fallbackId) {
  const raw = String(value || fallbackId || '')
    .trim()
    .replace(/^ch\.?\s*/i, '')
    .replace(/^0+(?=\d)/, '');
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

function useHideOnScrollDown() {
  const [hidden, setHidden] = useState(false);
  const lastYRef = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      if (y <= 80 || y < lastYRef.current - 6) {
        setHidden(false);
      } else if (y > 80 && y > lastYRef.current + 6) {
        setHidden(true);
      }
      lastYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return hidden;
}

function BacaReader({ id, chapterId }) {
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
  const [mode, setMode] = useState(getSavedMode); // 'gulir' | 'halaman'
  const [page, setPage] = useState(0);
  const [imgServer, setImgServer] = useState(null);
  // eslint-disable-next-line no-unused-vars
  const [riwayat, setRiwayat] = useLocalStorage('webkomik_riwayat', []);
  const [autoLoading, setAutoLoading] = useState(false);

  const furthestRef = useRef(0);
  const pageRefs = useRef([]);
  const jumpingRef = useRef(false);
  const jumpTimerRef = useRef(null);
  const suppressAutoLoadRef = useRef(false);
  const suppressTimeoutRef = useRef(null);
  const autoLoadingRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  const toolbarHidden = useHideOnScrollDown();

  const scheduleSuppressClear = () => {
    suppressAutoLoadRef.current = true;
    if (suppressTimeoutRef.current) clearTimeout(suppressTimeoutRef.current);
    suppressTimeoutRef.current = window.setTimeout(() => {
      suppressAutoLoadRef.current = false;
    }, 700);
  };

  const jumpToPageInScroll = (targetPage) => {
    jumpingRef.current = true;
    scheduleSuppressClear();
    if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pageRefs.current[targetPage]?.scrollIntoView({ block: 'start' });
        jumpTimerRef.current = window.setTimeout(() => {
          pageRefs.current[targetPage]?.scrollIntoView({ block: 'start' });
          jumpingRef.current = false;
        }, 350);
      });
    });
  };

  useEffect(() => () => {
    if (suppressTimeoutRef.current) clearTimeout(suppressTimeoutRef.current);
    if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setFailedImages(new Set());
    setLoadedImages(new Set());
    setPage(0);
    furthestRef.current = 0;
    pageRefs.current = [];
    autoLoadingRef.current = false;
    setAutoLoading(false);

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

        let restoredPage = 0;
        try {
          const raw = window.localStorage.getItem('webkomik_riwayat');
          const list = raw ? JSON.parse(raw) : [];
          const saved = list.find((r) => r.id === id && r.chapterId === chapterId);
          if (saved && img.files.length > 0) {
            if (typeof saved.pageIdx === 'number') {
              restoredPage = Math.max(0, Math.min(saved.pageIdx, img.files.length - 1));
            } else if (typeof saved.progress === 'number' && saved.progress > 0) {
              restoredPage = Math.min(
                img.files.length - 1,
                Math.floor((saved.progress / 100) * img.files.length)
              );
            }
          }
        } catch {
          // abaikan (localStorage tidak tersedia / data korup)
        }

        furthestRef.current = restoredPage;
        setPage(restoredPage);

        if (modeRef.current === 'gulir' && restoredPage > 0) {
          jumpToPageInScroll(restoredPage);
        }
      } catch (e) {
        if (active) setError(e);
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, chapterId, retryKey]);

  const idx = chapters.findIndex((c) => c.id === chapterId);
  const prevChapter = idx > 0 ? chapters[idx - 1] : null;
  const nextChapter = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;

  const chapterLabelText = parseChapterLabel(chapterInfo?.chapter || chapterId).label || 'Ch. ?';

  usePageMeta(
    chapterInfo
      ? `${chapterLabelText} | ${manga?.title || 'Membaca'} | WebKomik`
      : 'Membaca | WebKomik',
    'Baca komik manga, manhwa, dan manhua bahasa Indonesia secara gratis di WebKomik.'
  );

  const upsertHistory = ({ markRead = false } = {}) => {
    if (loading || !manga || !chapterInfo || images.length === 0) return;
    furthestRef.current = Math.max(furthestRef.current, page);
    const furthestPage = furthestRef.current;
    const total = images.length;
    const progress = Math.min(99, Math.round(((furthestPage + 1) / total) * 100));
    const chapterNumber = getNumericChapter(chapterInfo.chapter, chapterId);
    const isCompleted = markRead || furthestPage >= total - 1;

    setRiwayat((prev) => {
      const existing = prev.find((r) => r.id === id);
      let nextReadChapters = Array.isArray(existing?.readChapters)
        ? [...existing.readChapters]
        : undefined;
      let nextReadChapterIds = Array.isArray(existing?.readChapterIds)
        ? [...existing.readChapterIds]
        : undefined;

      if (isCompleted) {
        if (!nextReadChapters) nextReadChapters = [];
        if (!nextReadChapterIds) nextReadChapterIds = [];
        if (typeof chapterNumber === 'number' && !nextReadChapters.includes(chapterNumber)) {
          nextReadChapters.push(chapterNumber);
        }
        if (chapterId && !nextReadChapterIds.includes(chapterId)) {
          nextReadChapterIds.push(chapterId);
        }
      }

      return [
        {
          id,
          title: manga.title,
          cover: manga.cover,
          chapter: chapterInfo.chapter,
          chapterId,
          chapterNumber,
          pageIdx: furthestPage,
          totalPages: total,
          progress,
          at: Date.now(),
          ...(nextReadChapters ? { readChapters: nextReadChapters } : {}),
          ...(nextReadChapterIds ? { readChapterIds: nextReadChapterIds } : {}),
        },
        ...prev.filter((r) => r.id !== id),
      ].slice(0, 50);
    });
  };

  const upsertHistoryRef = useRef(upsertHistory);
  upsertHistoryRef.current = upsertHistory;

  const markCurrentChapterRead = () => {
    upsertHistoryRef.current({ markRead: true });
  };

  // Simpan progres riwayat secara monotonik: tidak pernah mundur saat ganti mode atau scroll ke atas.
  useEffect(() => {
    if (loading || !manga || !chapterInfo || images.length === 0) return;
    upsertHistoryRef.current();
  }, [loading, manga, chapterInfo, images.length, page, id, chapterId]);

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    try {
      window.localStorage.setItem(READER_MODE_KEY, nextMode);
    } catch {
      // abaikan (storage penuh / private mode)
    }

    if (nextMode === 'gulir') {
      jumpToPageInScroll(page);
    } else {
      if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
      jumpingRef.current = false;
      window.scrollTo(0, 0);
    }
  };

  // Mode gulir: lacak halaman yang berada di tengah layar.
  useEffect(() => {
    if (mode !== 'gulir' || loading || images.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (jumpingRef.current) return;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const nextIndex = Number(entry.target.dataset.index);
            if (Number.isInteger(nextIndex) && nextIndex >= 0 && nextIndex < images.length) {
              setPage(nextIndex);
            }
          }
        }
      },
      { rootMargin: '-45% 0px -45% 0px' }
    );
    pageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [mode, loading, images.length]);

  // Auto-load chapter berikutnya (mode gulir).
  const autoLoadRef = useRef(null);
  autoLoadRef.current = nextChapter;
  useEffect(() => {
    if (mode !== 'gulir' || loading || images.length === 0) return undefined;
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
        upsertHistoryRef.current({ markRead: true });
        navigate(`/komik/${id}/baca/${nc.id}`);
      }
    };
    window.addEventListener('scroll', checkAutoLoad, { passive: true });
    return () => window.removeEventListener('scroll', checkAutoLoad);
  }, [mode, loading, images.length, id, navigate]);

  // Navigasi keyboard (ArrowLeft/ArrowRight/Home/End).
  useEffect(() => {
    const goPrev = () => {
      if (mode === 'halaman') {
        if (page > 0) setPage((p) => Math.max(0, p - 1));
        else if (prevChapter) navigate(`/komik/${id}/baca/${prevChapter.id}`);
      } else if (prevChapter) {
        navigate(`/komik/${id}/baca/${prevChapter.id}`);
      }
    };
    const goNext = () => {
      if (mode === 'halaman') {
        if (page < images.length - 1) setPage((p) => Math.min(images.length - 1, p + 1));
        else if (nextChapter) {
          upsertHistoryRef.current({ markRead: true });
          navigate(`/komik/${id}/baca/${nextChapter.id}`);
        }
      } else if (nextChapter) {
        upsertHistoryRef.current({ markRead: true });
        navigate(`/komik/${id}/baca/${nextChapter.id}`);
      }
    };
    const onKey = (e) => {
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) {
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
        if (mode === 'halaman') setPage(0);
        else window.scrollTo({ top: 0 });
      } else if (e.key === 'End') {
        e.preventDefault();
        if (mode === 'halaman') setPage(Math.max(0, images.length - 1));
        else window.scrollTo({ top: document.documentElement.scrollHeight });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, page, prevChapter, nextChapter, id, images.length, navigate]);

  if (loading) return <ReaderSkeleton />;
  if (error || images.length === 0) {
    const friendly = error
      ? getFriendlyError(error, 'Chapter gagal dimuat')
      : {
          title: 'Chapter belum tersedia',
          message: 'Chapter ini belum tersedia atau memerlukan login di SoftKomik.',
        };
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
        <section className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-border bg-surface p-8 text-center md:p-12">
          <Icon name={error ? 'alert-circle' : 'book-open'} size={32} className="text-accent-text" />
          <h1 className="mt-4 text-2xl font-bold text-text">{friendly.title}</h1>
          <p className="mt-2 max-w-lg text-text-muted">{friendly.message}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="btn-primary">
              <Icon name="refresh" />Coba lagi
            </button>
            <Link to={`/komik/${id}`} className="btn-ghost">
              <Icon name="arrow-left" />Kembali ke detail
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const imageFallback = (
    <div className="flex min-h-[280px] w-full max-w-3xl flex-col items-center justify-center gap-3 bg-surface-muted text-text-muted">
      <Icon name="image" size={32} />
      <span>Gambar halaman ini gagal dimuat</span>
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-0 py-0">
      <header
        className={`sticky top-0 z-40 border-b border-border bg-surface transition-transform duration-300 ${
          toolbarHidden ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm sm:px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <Link to={`/komik/${id}`} className="icon-button shrink-0" aria-label="Kembali ke detail komik">
              <Icon name="arrow-left" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-text">{manga?.title}</p>
              <p className="truncate text-xs text-text-muted">
                {chapterLabelText} · {page + 1}/{images.length}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {prevChapter && (
              <Link
                to={`/komik/${id}/baca/${prevChapter.id}`}
                className="icon-button hidden sm:inline-flex"
                aria-label="Chapter sebelumnya"
                title={`Chapter sebelumnya, ${parseChapterLabel(prevChapter.chapter || prevChapter.id).label || 'Ch. ?'}`}
              >
                <Icon name="chevron-left" />
              </Link>
            )}
            {nextChapter && (
              <Link
                to={`/komik/${id}/baca/${nextChapter.id}`}
                onClick={markCurrentChapterRead}
                className="icon-button hidden sm:inline-flex"
                aria-label="Chapter berikutnya"
                title={`Chapter berikutnya, ${parseChapterLabel(nextChapter.chapter || nextChapter.id).label || 'Ch. ?'}`}
              >
                <Icon name="chevron-right" />
              </Link>
            )}
            <select
              aria-label="Pilih chapter"
              value={chapterId}
              onChange={(event) => navigate(`/komik/${id}/baca/${event.target.value}`)}
              className="input-field !w-auto max-w-[130px] !px-2 text-xs sm:max-w-[200px]"
            >
              {chapters.map((chapter) => {
                const { label, isEnd } = parseChapterLabel(chapter.chapter || chapter.id);
                return (
                  <option key={chapter.id} value={chapter.id}>
                    {`${label || 'Ch. ?'}${isEnd ? ' · Tamat' : ''}${chapter.title ? `, ${chapter.title}` : ''}`}
                  </option>
                );
              })}
            </select>
            <button
              type="button"
              onClick={() => switchMode('gulir')}
              aria-pressed={mode === 'gulir'}
              className={mode === 'gulir' ? 'btn-primary px-3 text-xs sm:text-sm' : 'btn-ghost px-3 text-xs sm:text-sm'}
            >
              <Icon name="scroll-text" />Gulir
            </button>
            <button
              type="button"
              onClick={() => switchMode('halaman')}
              aria-pressed={mode === 'halaman'}
              className={mode === 'halaman' ? 'btn-primary px-3 text-xs sm:text-sm' : 'btn-ghost px-3 text-xs sm:text-sm'}
            >
              <Icon name="image" />Halaman
            </button>
          </div>
        </div>
      </header>

      {mode === 'gulir' ? (
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
          {images.map((image, index) => {
            const isLoaded = loadedImages.has(index);
            const isFailed = failedImages.has(index);
            return (
              <div
                key={`${chapterId}-${index}`}
                data-index={index}
                ref={(el) => {
                  pageRefs.current[index] = el;
                }}
                className={
                  !isLoaded && !isFailed
                    ? 'aspect-[2/3] w-full scroll-mt-20 animate-pulse bg-surface-muted sm:scroll-mt-16'
                    : 'w-full scroll-mt-20 sm:scroll-mt-16'
                }
              >
                {isFailed ? (
                  imageFallback
                ) : (
                  <img
                    src={imgServer.getImageUrl(image)}
                    alt={`Halaman ${index + 1} ${manga?.title || ''} ${chapterLabelText}`}
                    loading={Math.abs(index - page) <= 2 ? 'eager' : 'lazy'}
                    fetchPriority={index === page ? 'high' : undefined}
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
                <Link
                  to={`/komik/${id}/baca/${nextChapter.id}`}
                  onClick={markCurrentChapterRead}
                  className="inline-flex min-h-[44px] items-center gap-2 text-accent-text hover:underline"
                >
                  Lanjutkan ke {parseChapterLabel(nextChapter.chapter || nextChapter.id).label || 'Ch. ?'}
                  <Icon name="chevron-right" />
                </Link>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="relative flex flex-col items-center px-2 pt-3 sm:px-4">
          <div
            className={`flex min-h-[60vh] w-full max-w-3xl items-center justify-center ${
              !loadedImages.has(page) && !failedImages.has(page) ? 'animate-pulse bg-surface-muted' : ''
            }`}
          >
            {failedImages.has(page) ? (
              imageFallback
            ) : (
              <img
                src={imgServer.getImageUrl(images[page])}
                alt={`Halaman ${page + 1} ${manga?.title || ''} ${chapterLabelText}`}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                onLoad={() => setLoadedImages((loaded) => new Set(loaded).add(page))}
                onError={() => setFailedImages((failed) => new Set(failed).add(page))}
                className="max-h-[80vh] w-auto max-w-full object-contain"
              />
            )}
          </div>
          <div className="mt-4 flex w-full max-w-3xl items-center justify-between gap-2 pb-6">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
              className="btn-ghost min-h-[44px] px-3 text-xs sm:text-sm disabled:opacity-50"
            >
              ‹ Sebelumnya
            </button>
            <span className="text-sm text-text-muted">Halaman {page + 1}/{images.length}</span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(images.length - 1, p + 1))}
              disabled={page >= images.length - 1}
              className="btn-ghost min-h-[44px] px-3 text-xs sm:text-sm disabled:opacity-50"
            >
              Berikutnya ›
            </button>
          </div>
        </div>
      )}

      <nav aria-label="Navigasi chapter bawah" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6">
        {prevChapter ? (
          <Link to={`/komik/${id}/baca/${prevChapter.id}`} className="btn-ghost px-3 text-xs sm:text-sm">
            <Icon name="chevron-left" />Chapter sebelumnya
          </Link>
        ) : (
          <span />
        )}
        <Link to={`/komik/${id}`} className="hidden min-h-[44px] items-center text-sm text-text-muted hover:text-accent-text sm:inline-flex">
          Kembali ke daftar chapter
        </Link>
        {nextChapter ? (
          <Link to={`/komik/${id}/baca/${nextChapter.id}`} onClick={markCurrentChapterRead} className="btn-primary px-3 text-xs sm:text-sm">
            Lanjutkan ke {parseChapterLabel(nextChapter.chapter || nextChapter.id).label || 'Ch. ?'}
            <Icon name="chevron-right" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

export default function Baca() {
  const { id, chapterId } = useParams();
  return <BacaReader key={`${id}:${chapterId}`} id={id} chapterId={chapterId} />;
}
