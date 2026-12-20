import { parseChapterLabel } from '../lib/format';

function formatType(type) {
  if (!type) return '';
  const raw = String(type).trim();
  if (!raw) return '';
  return raw[0].toUpperCase() + raw.slice(1).toLowerCase();
}

function formatRelativeTime(updatedAt) {
  if (!updatedAt) return '';
  const normalized = String(updatedAt).trim().replace(' ', 'T');
  const timestamp = Date.parse(normalized);
  if (!Number.isFinite(timestamp)) return '';

  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) return '';

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 1) return 'Baru saja';
  if (minutes < 60) return `${minutes} mnt lalu`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bln lalu`;

  const years = Math.floor(days / 365);
  return `${years} thn lalu`;
}

export default function ComicMeta({ chapter, type, updatedAt, className = '' }) {
  const { label: chapterLabel, isEnd } = parseChapterLabel(chapter);
  const parts = [
    chapterLabel,
    isEnd ? 'Tamat' : '',
    formatType(type),
    formatRelativeTime(updatedAt),
  ].filter(Boolean);

  if (parts.length === 0) return null;

  return (
    <p className={`truncate text-xs text-text-muted ${className}`.trim()}>
      {parts.join(' · ')}
    </p>
  );
}
