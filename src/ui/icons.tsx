/** The icons of the interface: one line weight, round ends, the colour of the text around them. */
const PATHS = {
  gear: 'M10.1 5.3L10.4 2.7L13.6 2.7L13.9 5.3L15.5 5.9L17.4 4.3L19.7 6.6L18.1 8.5L18.7 10.1L21.3 10.4L21.3 13.6L18.7 13.9L18.1 15.5L19.7 17.4L17.4 19.7L15.5 18.1L13.9 18.7L13.6 21.3L10.4 21.3L10.1 18.7L8.5 18.1L6.6 19.7L4.3 17.4L5.9 15.5L5.3 13.9L2.7 13.6L2.7 10.4L5.3 10.1L5.9 8.5L4.3 6.6L6.6 4.3L8.5 5.9ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  play: 'M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5ZM15.6 9.2a4 4 0 0 1 0 5.6M18.3 6.6a7.7 7.7 0 0 1 0 10.8',
  stop: 'M7.5 7.5h9v9h-9Z',
  turtle:
    'M3.6 15.4a6.9 6.9 0 0 1 13.8 0ZM17.2 13.4c.6-2.6 4-2.7 4-.3 0 1.6-1.6 2.3-3.8 2.3M6.4 15.6v2.8M14.4 15.6v2.8M8.2 15.2l2.3-3.4 2.3 3.4',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  check: 'M5 12.8l4.6 4.6L19.2 7',
  again: 'M19 12a7 7 0 1 1-2.2-5.1M19.2 3.6v4h-4',
  almost: 'M4 10c2.7-3 5.3-3 8 0s5.3 3 8 0M4 16c2.7-3 5.3-3 8 0s5.3 3 8 0',
  arrow: 'M4.5 12h14M13 6.4l5.6 5.6L13 17.6',
  hint: 'M9.2 17.2h5.6M10 20.4h4M8.9 14.6a6 6 0 1 1 6.2 0c-.5.4-.6.9-.6 1.4v1.2h-5V16c0-.5-.1-1-.6-1.4Z',
  mic: 'M12 3.4a2.8 2.8 0 0 0-2.8 2.8v5a2.8 2.8 0 0 0 5.6 0v-5A2.8 2.8 0 0 0 12 3.4ZM6 11.2a6 6 0 0 0 12 0M12 17.4v3.2M9 20.6h6',
  note: 'M9 17.6V6l10-2v11.4M9 17.6a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0ZM19 15.4a2.6 2.6 0 1 1-5.2 0 2.6 2.6 0 0 1 5.2 0Z',
  star: 'M12 3.4l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17l-5.3 2.9 1.1-6-4.4-4.2 6-.8Z',
  map: 'M3.6 6.4l5.6-2.2 5.6 2.2 5.6-2.2v13.4l-5.6 2.2-5.6-2.2-5.6 2.2ZM9.2 4.2v13.4M14.8 6.4v13.4',
  picture: 'M3.8 4.8h16.4v14.4H3.8ZM3.8 16l4.6-4.4 3.4 3.2 3-2.6 5.4 4.6M15.6 9.2h.01',
  museum: 'M3.6 9.4L12 4l8.4 5.4ZM5.6 9.6v8M10 9.6v8M14 9.6v8M18.4 9.6v8M3.6 19.8h16.8',
  journal:
    'M5.4 3.8h11.2a2 2 0 0 1 2 2v14.4H7.4a2 2 0 0 1-2-2ZM9 8.4h6M9 12h6M5.4 17.6c0-1 .9-1.6 2-1.6h11.2',
  stats: 'M4 20h16M6.6 16.6v-5M12 16.6V5.4M17.4 16.6v-8',
  lantern:
    'M8.2 9.4h7.6l1.4 9H6.8ZM9.4 9.4L12 6l2.6 3.4M12 6V4.6M9.6 4.6a2.4 2.4 0 0 1 4.8 0M6 21h12M12 12.2c1.6 1.8 1.2 3.6 0 3.6s-1.6-1.8 0-3.6Z',
  lock: 'M6.4 11h11.2v8.6H6.4ZM8.6 11V8.2a3.4 3.4 0 0 1 6.8 0V11',
  /** A well with sound rings: El Pozo de los Ecos. */
  well: 'M5 12.6h14v7.2H5ZM5 15.8h14M8.4 12.6V8.8M15.6 12.6V8.8M6.8 8.8h10.4M9.6 5.6a3.4 3.4 0 0 1 4.8 0M8 4a5.6 5.6 0 0 1 8 0',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg
      className={`icon${className ? ` ${className}` : ''}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
