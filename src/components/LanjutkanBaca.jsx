import { Link } from 'react-router-dom';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { formatPosisi, progressPersen } from '../lib/format';
import Icon from './Icon';

function formatSelisih(ts) {
  if (!ts) return '';
  const diff = Date.now() - ts;
  if (diff < 60 * 60 * 1000) return 'Baru saja';
  if (diff < 24 * 60 * 60 * 1000) return `${Math.floor(diff / (60 * 60 * 1000))} jam lalu`;
  return new Date(ts).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

export default function LanjutkanBaca() {
  const [riwayat] = useLocalStorage('webkomik_riwayat', []);
  if (!riwayat || riwayat.length === 0) return null;

  const r = [...riwayat].sort((a, b) => (b.at || 0) - (a.at || 0))[0];
  const href = r.source === 'komiku' ? `/komiku/${r.id}/baca/${r.chapterId}` : `/komik/${r.id}/baca/${r.chapterId}`;
  const posisi = formatPosisi(r);
  const pct = progressPersen(r);

  return (
    <section className="mb-10" aria-labelledby="continue-heading">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 id="continue-heading" className="flex items-center gap-2 text-xl font-bold text-text">
          <Icon name="book-open" size={20} /> Lanjutkan baca
        </h2>
        <Link to="/riwayat" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3 text-sm text-text-muted hover:bg-surface-muted hover:text-text">
          Lihat semua riwayat <Icon name="arrow-right" size={16} />
        </Link>
      </div>
      <Link to={href} className="group flex min-h-[112px] items-center gap-4 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent hover:bg-surface-muted">
        <div className="flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-cover-fallback">
          {r.cover ? <img src={r.cover} alt={r.title} className="h-full w-full object-cover" /> : <Icon name="book-open" size={24} className="text-text-subtle" />}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium text-text group-hover:text-accent-text">{r.title}</p>
          <p className="mt-1 text-sm text-text-muted">
            Ch. {r.chapter || '?'}{posisi && `, ${posisi}`}
          </p>
          {pct !== null && (
            <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-surface-muted">
              <div className="h-full origin-left rounded-full bg-accent transition-[transform] duration-200 motion-reduce:transition-none" style={{ transform: `scaleX(${pct / 100})` }} />
            </div>
          )}
          <p className="mt-2 text-xs text-text-subtle">{formatSelisih(r.at)}</p>
        </div>
      </Link>
    </section>
  );
}
