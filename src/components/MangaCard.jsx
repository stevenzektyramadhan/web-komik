import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../components/Icon';
import ComicMeta from './ComicMeta';

export default function MangaCard({ manga, priority = false }) {
  const location = useLocation();
  const from = `${location.pathname}${location.search}`;
  const [imageFailed, setImageFailed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  useEffect(() => {
    setImageFailed(false);
    setImageLoaded(false);
  }, [manga.cover, manga.id]);

  return (
    <article className="group card-hover relative overflow-hidden rounded-xl border border-border bg-surface focus-within:ring-2 focus-within:ring-focus focus-within:ring-offset-2 focus-within:ring-offset-bg active:opacity-90">
      <div className={`relative aspect-[3/4] overflow-hidden bg-cover-fallback ${manga.cover && !imageFailed && !imageLoaded ? 'animate-pulse' : ''}`}>
        {manga.cover && !imageFailed ? (
          <img
            src={manga.cover}
            alt=""
            loading={priority ? 'eager' : 'lazy'}
            fetchPriority={priority ? 'high' : 'auto'}
            decoding="async"
            onLoad={() => setImageLoaded(true)}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center">
            <Icon name="book-open" size={28} className="text-text-muted" />
            <span className="mt-2 px-2 text-center text-xs text-text-muted">Sampul belum tersedia</span>
          </div>
        )}
        {manga.year && (
          <span className="absolute right-2 top-2 rounded-md bg-overlay/80 px-2 py-1 text-xs text-on-accent">
            {manga.year}
          </span>
        )}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-medium leading-snug text-text transition-colors group-hover:text-accent-text">
          <Link
            to={`/komik/${manga.id}`}
            state={{ from }}
            className="after:absolute after:inset-0 focus-visible:outline-none"
          >
            {manga.title}
          </Link>
        </h3>
        <ComicMeta
          chapter={manga.latestChapter}
          type={manga.type}
          updatedAt={manga.updatedAt}
          className="mt-1"
        />
      </div>
    </article>
  );
}
