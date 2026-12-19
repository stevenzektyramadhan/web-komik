import Icon from '../components/Icon';

function getPageNumbers(page, totalPages) {
  const pages = new Set([1, totalPages]);
  for (let i = Math.max(2, page - 2); i <= Math.min(totalPages - 1, page + 2); i++) {
    pages.add(i);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) result.push('…');
    result.push(p);
    prev = p;
  }
  return result;
}

export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null;

  const pages = getPageNumbers(page, totalPages);

  return (
    <nav aria-label="Navigasi halaman" className="flex flex-wrap items-center justify-center gap-1">
      <button
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40 active:opacity-80"
        aria-label="Halaman sebelumnya"
      >
        <Icon name="chevron-left" size={18} />
      </button>

      {pages.map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-2 text-sm text-text-muted">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            disabled={p === page}
            aria-current={p === page ? 'page' : undefined}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border text-sm font-medium active:opacity-80 ${
              p === page
                ? 'border-accent bg-accent text-on-accent'
                : 'border-border bg-surface text-text hover:bg-surface-muted'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border bg-surface text-text-muted hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40 active:opacity-80"
        aria-label="Halaman berikutnya"
      >
        <Icon name="chevron-right" size={18} />
      </button>
    </nav>
  );
}
