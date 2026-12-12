import type { ReactElement } from 'react';

export type IconName =
  | 'inbox'
  | 'search'
  | 'check'
  | 'close'
  | 'history'
  | 'external'
  | 'clock'
  | 'user'
  | 'workflow'
  | 'chevronLeft'
  | 'chevronRight'
  | 'approvals'
  | 'refresh'
  | 'filter'
  | 'building'
  | 'hash'
  | 'layers'
  | 'calendar'
  | 'shield'
  | 'send'
  | 'ticket'
  | 'leave'
  | 'performance'
  | 'form'
  | 'effort';

const PATHS: Record<IconName, ReactElement> = {
  inbox: (
    <>
      <path d="M4 6h16v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6Z" />
      <path d="M8 4h8l2 2H6l2-2Z" />
      <path d="M8 11h8M8 15h5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  check: <path d="M5 12l4 4L19 6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  history: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  external: (
    <>
      <path d="M14 5h5v5" />
      <path d="M10 14 19 5" />
      <path d="M19 14v5H5V5h5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M5 20c1.5-4 11.5-4 14 0" />
    </>
  ),
  workflow: (
    <>
      <rect x="3" y="5" width="6" height="6" rx="1.5" />
      <rect x="15" y="5" width="6" height="6" rx="1.5" />
      <rect x="9" y="15" width="6" height="6" rx="1.5" />
      <path d="M9 8h6M12 11v4" />
    </>
  ),
  chevronLeft: <path d="M15 6l-6 6 6 6" />,
  chevronRight: <path d="M9 6l6 6-6 6" />,
  approvals: (
    <>
      <path d="M9 11l3 3 8-8" />
      <path d="M4 20h16" />
      <path d="M6 4h8l2 2v6" />
    </>
  ),
  refresh: (
    <>
      <path d="M21 12a9 9 0 1 1-2.6-6.3" />
      <path d="M21 3v6h-6" />
    </>
  ),
  filter: (
    <>
      <path d="M4 5h16l-6 7v5l-4 2v-7L4 5Z" />
    </>
  ),
  building: (
    <>
      <path d="M4 20h16" />
      <path d="M6 20V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14" />
      <path d="M9 9h1M14 9h1M9 13h1M14 13h1M9 17h1M14 17h1" />
    </>
  ),
  hash: <path d="M5 9h14M5 15h14M10 3 8 21M16 3l-2 18" />,
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 17 9 5 9-5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  send: (
    <>
      <path d="M5 12 20 5l-6 14-2-6-7-1Z" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V8Z" />
      <path d="M10 8v8" />
    </>
  ),
  leave: (
    <>
      <path d="M8 4h8v4H8V4Z" />
      <path d="M6 8h12v12H6V8Z" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),
  performance: (
    <>
      <path d="M4 19h16" />
      <path d="M7 16V10M12 16V6M17 16v-3" />
    </>
  ),
  form: (
    <>
      <path d="M7 4h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2Z" />
      <path d="M9 9h6M9 13h6M9 17h3" />
    </>
  ),
  effort: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
};

interface IconProps {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 16 }: IconProps) {
  return (
    <svg
      className="apr-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[name]}
    </svg>
  );
}
