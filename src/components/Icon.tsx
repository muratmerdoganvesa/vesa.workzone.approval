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
  | 'approvals';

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
