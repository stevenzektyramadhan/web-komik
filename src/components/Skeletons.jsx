export function ComicGridSkeleton({ count = 12, label = 'Memuat komik…' }) {
  return (
    <div>
      <p role="status" className="sr-only">{label}</p>
      <div
        className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6"
        aria-hidden="true"
      >
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="aspect-[3/4] w-full animate-pulse bg-surface-muted" />
            <div className="p-3">
              <div className="h-4 w-4/5 animate-pulse rounded bg-surface-muted" />
              <div className="mt-2 h-3 w-3/5 animate-pulse rounded bg-surface-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BerandaSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <p role="status" className="sr-only">Memuat komik terbaru...</p>
      <div
        className="overflow-hidden rounded-2xl border border-border bg-surface px-5 py-8 sm:px-8 sm:py-10 lg:px-12 lg:py-12"
        aria-hidden="true"
      >
        <div className="grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
          <div>
            <div className="h-9 w-4/5 animate-pulse rounded-lg bg-surface-muted sm:h-11" />
            <div className="mt-3 h-9 w-2/3 animate-pulse rounded-lg bg-surface-muted sm:h-11" />
            <div className="mt-5 h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
            <div className="mt-6 flex max-w-lg gap-2">
              <div className="h-11 flex-1 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-11 w-24 animate-pulse rounded-lg bg-surface-muted" />
            </div>
            <div className="mt-4 h-11 w-40 animate-pulse rounded-lg bg-surface-muted" />
          </div>
          <div className="grid w-full grid-cols-3 gap-3 sm:gap-4">
            {[0, 1, 2].map((item) => (
              <div key={item} className="aspect-[3/4] w-full animate-pulse rounded-xl bg-surface-muted" />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-20 lg:mt-24" aria-hidden="true">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-11 w-28 animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <ComicGridSkeleton count={12} label="Memuat komik terbaru..." />
      </div>

      <div className="mt-28 lg:mt-32" aria-hidden="true">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div className="h-9 w-36 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-11 w-28 animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="flex min-h-[112px] items-center gap-4 rounded-xl border border-border bg-surface p-3">
              <div className="h-6 w-7 shrink-0 animate-pulse rounded bg-surface-muted" />
              <div className="h-20 w-14 shrink-0 animate-pulse rounded bg-surface-muted" />
              <div className="min-w-0 flex-1">
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-surface-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
      <p role="status" className="sr-only">Memuat detail komik...</p>
      <div aria-hidden="true">
        <div className="mb-6 h-11 w-40 animate-pulse rounded-lg bg-surface-muted" />
        <div className="mb-10 flex flex-col gap-6 sm:flex-row">
          <div className="aspect-[3/4] w-48 shrink-0 animate-pulse rounded-xl bg-surface-muted sm:w-56 lg:w-60" />
          <div className="min-w-0 flex-1">
            <div className="h-9 w-3/4 animate-pulse rounded-lg bg-surface-muted" />
            <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-surface-muted" />
            <div className="mt-4 flex flex-wrap gap-2">
              {[0, 1, 2, 3].map((item) => (
                <div key={item} className="h-9 w-24 animate-pulse rounded-lg bg-surface-muted" />
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4].map((item) => (
                <div key={item} className="h-11 w-20 animate-pulse rounded-full bg-surface-muted" />
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <div className="h-11 w-40 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-11 w-44 animate-pulse rounded-lg bg-surface-muted" />
            </div>
            <div className="mt-5 space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-11/12 animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
            </div>
          </div>
        </div>

        <div className="mt-20">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="h-9 w-48 animate-pulse rounded-lg bg-surface-muted" />
            <div className="flex gap-2">
              <div className="h-11 w-40 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-11 w-32 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 9 }).map((_, index) => (
              <div key={index} className="h-[52px] animate-pulse rounded-lg border border-border bg-surface" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReaderSkeleton() {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <p role="status" className="sr-only">Memuat chapter...</p>
      <div aria-hidden="true">
        <div className="border-b border-border bg-surface px-3 py-2.5 sm:px-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="h-11 w-11 shrink-0 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-5 w-40 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="flex gap-2">
              <div className="h-11 w-24 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-11 w-24 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center">
          <div className="aspect-[2/3] w-full animate-pulse bg-surface-muted" />
          <div className="aspect-[2/3] w-full animate-pulse bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}
