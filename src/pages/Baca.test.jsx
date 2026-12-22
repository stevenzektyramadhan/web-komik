import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Baca from './Baca';
import * as softkomikApi from '../api/softkomik';

vi.mock('../api/softkomik', () => ({
  getManga: vi.fn(),
  getChapters: vi.fn(),
  getChapterImages: vi.fn(),
}));

function LocationDisplay() {
  const { pathname } = useLocation();
  return <div data-testid="location">{pathname}</div>;
}

function renderBaca(initialEntry = '/komik/demo/baca/001') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <LocationDisplay />
      <Routes>
        <Route path="/komik/:id/baca/:chapterId" element={<Baca />} />
        <Route path="/komik/:id" element={<div>Halaman Detail</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Baca reader', () => {
  const originalScrollHeight = Object.getOwnPropertyDescriptor(
    document.documentElement,
    'scrollHeight'
  );
  const originalInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  const originalScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
  const originalIO = globalThis.IntersectionObserver;
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();

    globalThis.IntersectionObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
    Element.prototype.scrollIntoView = vi.fn();
    window.scrollTo = vi.fn();

    softkomikApi.getManga.mockResolvedValue({
      id: 'demo',
      title: 'Komik Demo',
      cover: 'https://example.com/cover.jpg',
    });
    softkomikApi.getChapters.mockResolvedValue([
      { id: '001', chapter: '1', title: '' },
      { id: '002', chapter: '2', title: '' },
    ]);
    softkomikApi.getChapterImages.mockImplementation(async (chapterId) => ({
      files: [`${chapterId}-p1.webp`, `${chapterId}-p2.webp`, `${chapterId}-p3.webp`],
      base: 'image',
      chapterId,
      prev: chapterId === '002' ? '001' : null,
      next: chapterId === '001' ? '002' : null,
      loginRequired: false,
      getImageUrl: (file) => `/api/softkomik-img/${file}?base=image`,
    }));
  });

  afterEach(() => {
    globalThis.IntersectionObserver = originalIO;
    Element.prototype.scrollIntoView = originalScrollIntoView;
    window.scrollTo = originalScrollTo;
    if (originalScrollHeight) {
      Object.defineProperty(document.documentElement, 'scrollHeight', originalScrollHeight);
    }
    if (originalInnerHeight) {
      Object.defineProperty(window, 'innerHeight', originalInnerHeight);
    }
    if (originalScrollY) {
      Object.defineProperty(window, 'scrollY', originalScrollY);
    }
  });

  it('tidak otomatis pindah chapter saat scroll 90% atau 100% di mode gulir', async () => {
    renderBaca('/komik/demo/baca/001');

    const img3 = await screen.findByAltText(/Halaman 3 Komik Demo Ch\. 1/i);
    expect(img3).toBeInTheDocument();

    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      value: 2000,
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 500 });

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 1350 });
    fireEvent.scroll(window);

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 1500 });
    fireEvent.scroll(window);

    expect(screen.getByTestId('location')).toHaveTextContent('/komik/demo/baca/001');
    expect(screen.getByAltText(/Halaman 1 Komik Demo Ch\. 1/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Halaman 2 Komik Demo Ch\. 1/i)).toBeInTheDocument();
    expect(screen.getByAltText(/Halaman 3 Komik Demo Ch\. 1/i)).toBeInTheDocument();
  });

  it('pindah ke chapter berikutnya hanya saat tombol Lanjutkan diklik', async () => {
    renderBaca('/komik/demo/baca/001');

    const nextLink = await screen.findByRole('link', { name: /Lanjutkan ke Ch\. 2/i });
    fireEvent.click(nextLink);

    await waitFor(() => {
      expect(screen.getByTestId('location')).toHaveTextContent('/komik/demo/baca/002');
    });
    expect(await screen.findByAltText(/Halaman 1 Komik Demo Ch\. 2/i)).toBeInTheDocument();
  });

  it('menampilkan tombol Muat ulang gambar saat gambar gagal dan mencoba ulang dengan ?retry=1', async () => {
    renderBaca('/komik/demo/baca/001');

    const img1 = await screen.findByAltText(/Halaman 1 Komik Demo Ch\. 1/i);
    fireEvent.error(img1);

    const retryBtn = await screen.findByRole('button', { name: /Muat ulang gambar/i });
    fireEvent.click(retryBtn);

    const retriedImg = await screen.findByAltText(/Halaman 1 Komik Demo Ch\. 1/i);
    expect(retriedImg.getAttribute('src')).toBe('/api/softkomik-img/001-p1.webp?base=image&retry=1');
  });

  it('tetap menampilkan navigasi chapter berikutnya ketika getChapterImages gagal 502', async () => {
    const err = new Error('Koneksi lambat atau server sibuk');
    err.status = 502;
    err.code = 'UPSTREAM_ERROR';
    softkomikApi.getChapterImages.mockRejectedValueOnce(err);

    renderBaca('/komik/demo/baca/001');

    expect(
      await screen.findByRole('heading', { name: /Koneksi lambat atau server sibuk/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Komik Demo · Ch\. 1/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Ch\. 2/i })).toHaveAttribute(
      'href',
      '/komik/demo/baca/002'
    );
  });
});
