export const getWaitingDays = (dateStr?: string | null, now: Date = new Date()): number | null => {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.max(0, Math.floor((now.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
};

export const getWaitingDaysToneClass = (days: number | null): string => {
  if (days === null) return 'apr-wait--neutral';
  if (days >= 7) return 'apr-wait--critical';
  if (days >= 3) return 'apr-wait--warn';
  return 'apr-wait--ok';
};

export const getInitials = (name?: string | null): string => {
  if (!name?.trim()) return '?';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
};

export const truncate = (text: string, max = 120): string =>
  text.length > max ? `${text.slice(0, max)}…` : text;

export const isMsp = (attributes: Record<string, string>): boolean =>
  attributes.msp?.toLowerCase() === 'true';
