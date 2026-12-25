export const getWaitingDays = (dateStr?: string | null, now: Date = new Date()): number | null => {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.max(0, Math.floor((now.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24)));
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

export const isMsp = (attributes: Record<string, string>): boolean =>
  attributes.msp?.toLowerCase() === 'true';
