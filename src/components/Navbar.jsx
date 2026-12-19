import { Link, NavLink } from 'react-router-dom';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';

const links = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/kategori', label: 'Kategori' },
  { to: '/cari', label: 'Cari' },
  { to: '/favorit', label: 'Favorit' },
  { to: '/riwayat', label: 'Riwayat' },
];

function linkClass(isActive) {
  return `inline-flex min-h-[44px] items-center rounded-lg px-3 text-sm font-medium transition-colors ${
    isActive ? 'bg-surface-muted text-accent-text' : 'text-text-muted hover:bg-surface-muted hover:text-text'
  }`;
}

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="inline-flex min-h-[44px] items-center gap-2 text-xl font-bold text-text">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-on-accent">
            <Icon name="book-open" size={20} />
          </span>
          <span>Web<span className="text-accent-text">Komik</span></span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          <ul className="flex items-center gap-1">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.end} className={({ isActive }) => linkClass(isActive)}>
                  {({ isActive }) => <span aria-current={isActive ? 'page' : undefined}>{link.label}</span>}
                </NavLink>
              </li>
            ))}
          </ul>
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
