import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import ScrollToTop from './components/ScrollToTop'
import { initTheme } from './lib/theme'
import { pruneCache } from './lib/cache'

// Pasang tema tersimpan (gelap/terang) sebelum render agar tidak ada flash.
initTheme();
// Bersihkan cache API yang sudah kedaluwarsa supaya localStorage tidak membengkak.
pruneCache();

const PRELOAD_RELOAD_KEY = 'webkomik_preload_reload_at';

// Jika tab lama gagal memuat chunk build sebelumnya, muat ulang sekali.
window.addEventListener('vite:preloadError', (event) => {
  try {
    const lastReload = Number(window.sessionStorage.getItem(PRELOAD_RELOAD_KEY) || 0);
    if (Date.now() - lastReload < 30_000) return;
    window.sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(Date.now()));
  } catch {
    // Abaikan jika sessionStorage tidak tersedia.
  }
  event.preventDefault();
  window.location.reload();
});

const SW_RELOAD_KEY = 'webkomik_sw_reload_at';

if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    if (/^\/komik\/[^/]+\/baca\//.test(window.location.pathname)) {
      window.dispatchEvent(new Event('webkomik:sw-updated'));
      return;
    }
    try {
      const lastReload = Number(window.sessionStorage.getItem(SW_RELOAD_KEY) || 0);
      if (Date.now() - lastReload < 30_000) return;
      window.sessionStorage.setItem(SW_RELOAD_KEY, String(Date.now()));
    } catch {
      // Abaikan jika sessionStorage tidak tersedia.
    }
    window.location.reload();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    navigator.serviceWorker
      .getRegistration()
      .then((registration) => registration?.update().catch(() => {}))
      .catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollToTop />
      <App />
    </BrowserRouter>
  </StrictMode>,
)

