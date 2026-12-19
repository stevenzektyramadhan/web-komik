import { useEffect, useState } from 'react';
import { applyTheme, getStoredTheme, storeTheme, watchTheme } from '../lib/theme';
import Icon from './Icon';

// Tombol ganti mode terang/gelap. Tersimpan di localStorage
// ('webkomik_theme') dan dipasang di Navbar.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(getStoredTheme);

  // Sinkron jika tema diubah dari tab lain.
  useEffect(() => watchTheme((t) => setTheme(t)), []);

  useEffect(() => {
    applyTheme(theme);
    storeTheme(theme);
  }, [theme]);

  const isDark = theme !== 'light';
  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
      title={isDark ? 'Mode terang' : 'Mode gelap'}
      className="icon-button"
    >
      <Icon name={isDark ? 'sun' : 'moon'} size={18} />
    </button>
  );
}
