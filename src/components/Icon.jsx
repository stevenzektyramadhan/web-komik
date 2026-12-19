const paths = {
  'book-open': <><path d="M12 7v14" /><path d="M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a1 1 0 0 1-1 1h-4a4 4 0 0 0-4 2 4 4 0 0 0-4-2H4a1 1 0 0 1-1-1Z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  grid: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></>,
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />,
  history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" /><path d="M3 3v5h5M12 7v5l3 2" /></>,
  menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
  moon: <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />,
  'arrow-left': <><path d="M19 12H5m7 7-7-7 7-7" /></>,
  'arrow-right': <><path d="M5 12h14m-7-7 7 7-7 7" /></>,
  'chevron-left': <path d="m15 18-6-6 6-6" />,
  'chevron-right': <path d="m9 18 6-6-6-6" />,
  'chevron-down': <path d="m6 9 6 6 6-6" />,
  'arrow-up': <><path d="M12 19V5m-7 7 7-7 7 7" /></>,
  flame: <path d="M12 22c4.4 0 7-3.1 7-7 0-3.4-2.1-5.8-4-7.5 0 2.1-1 3.5-2 4.5C12.5 7.5 10 4.5 8 2c.4 4.8-3 7.7-3 12.5 0 4.3 2.8 7.5 7 7.5Z" />,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
  bookmark: <path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4V4Z" />,
  'alert-circle': <><circle cx="12" cy="12" r="9" /><path d="M12 8v4m0 4h.01" /></>,
  refresh: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5.6 9a7 7 0 0 1 11.8-2L20 12M4 12l2.6 5a7 7 0 0 0 11.8-2" /></>,
  trash: <><path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6" /></>,
  'file-text': <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
  'scroll-text': <><path d="M8 21h12a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2H8a3 3 0 0 0 0 6h14M8 3v18a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3h3Zm5 6h5m-5 4h5m-5 4h5" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
  'pen-line': <><path d="m12 20 9-9-3-3-9 9-1 4 4-1ZM16 7l3 3" /><path d="M5 21h14" /></>,
  library: <><path d="m16 6 4-2v16l-4 2V6ZM2 6l4-2v16l-4 2V6Zm7-2h4v18H9V4Z" /></>,
  compass: <><circle cx="12" cy="12" r="10" /><path d="m16.2 7.8-2.8 6.4-5.6 2 2.8-6.4 5.6-2Z" /></>,
  'search-x': <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4m-7-7 4 4m0-4-4 4" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  loader: <><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48 2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48 2.83-2.83" /></>,
  'external-link': <><path d="M15 3h6v6m-11 5L21 3" /><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></>,
};

const fillableNames = new Set(['bookmark', 'star', 'heart']);

export default function Icon({ name, size = 20, className = '', strokeWidth = 1.8, filled = false, ...props }) {
  const usesFill = filled && fillableNames.has(name);

  return (
    <svg
      viewBox="0 0 24 24"
      fill={usesFill ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      width={size}
      height={size}
      className={className}
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
