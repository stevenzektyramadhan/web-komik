import { NavLink, useLocation } from 'react-router-dom';
import Icon from './Icon';

const links = [
  { to: '/', label: 'Beranda', icon: 'home', end: true },
  { to: '/kategori', label: 'Kategori', icon: 'grid' },
  { to: '/cari', label: 'Cari', icon: 'search' },
  { to: '/favorit', label: 'Favorit', icon: 'heart' },
  { to: '/riwayat', label: 'Riwayat', icon: 'history' },
];

export default function BottomNav() {
  const { pathname } = useLocation();

  // Reader memakai toolbar sendiri; bottom bar akan menutupi gambar chapter.
  if (/^\/komik\/[^/]+\/baca\//.test(pathname)) return null;

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {links.map(({ to, label, icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={Boolean(end)}
              className={({ isActive }) =>
                `flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-accent-text'
                    : 'text-text-muted hover:bg-surface-muted hover:text-text'
                }`
              }
            >
              <Icon name={icon} size={20} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
