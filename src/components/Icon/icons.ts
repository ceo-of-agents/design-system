// Inner markup of each symbol in src/icons/icons.svg (20 px grid, open lines, currentColor).
// A test keeps this map in sync with the sprite: edit the sprite, then update this file.
export const icons = {
  plus: '<path d="M10 4v12M4 10h12"/>',
  send: '<path d="M10 16V4M5 9l5-5 5 5"/>',
  attach: '<path d="M14.5 9.25l-5.4 5.4a3.25 3.25 0 0 1-4.6-4.6l6.1-6.1a2.15 2.15 0 0 1 3.05 3.05l-6 6a1.05 1.05 0 0 1-1.5-1.5l5.3-5.3"/>',
  minus: '<path d="M4 10h12"/>',
  close: '<path d="M5 5l10 10M15 5L5 15"/>',
  'chevron-down': '<path d="M5.5 8l4.5 4.5L14.5 8"/>',
  'chevron-right': '<path d="M8 5.5l4.5 4.5L8 14.5"/>',
  'chevron-left': '<path d="M12 5.5L7.5 10l4.5 4.5"/>',
  settings: '<path d="M8.65 4.57 L8.83 2.59 A7.5 7.5 0 0 1 11.17 2.59 L11.35 4.57 A5.6 5.6 0 0 1 12.88 5.2 L12.88 5.2 L14.41 3.93 A7.5 7.5 0 0 1 16.07 5.59 L14.8 7.12 A5.6 5.6 0 0 1 15.43 8.65 L15.43 8.65 L17.41 8.83 A7.5 7.5 0 0 1 17.41 11.17 L15.43 11.35 A5.6 5.6 0 0 1 14.8 12.88 L14.8 12.88 L16.07 14.41 A7.5 7.5 0 0 1 14.41 16.07 L12.88 14.8 A5.6 5.6 0 0 1 11.35 15.43 L11.35 15.43 L11.17 17.41 A7.5 7.5 0 0 1 8.83 17.41 L8.65 15.43 A5.6 5.6 0 0 1 7.12 14.8 L7.12 14.8 L5.59 16.07 A7.5 7.5 0 0 1 3.93 14.41 L5.2 12.88 A5.6 5.6 0 0 1 4.57 11.35 L4.57 11.35 L2.59 11.17 A7.5 7.5 0 0 1 2.59 8.83 L4.57 8.65 A5.6 5.6 0 0 1 5.2 7.12 L5.2 7.12 L3.93 5.59 A7.5 7.5 0 0 1 5.59 3.93 L7.12 5.2 A5.6 5.6 0 0 1 8.65 4.57Z"/><circle cx="10" cy="10" r="2.25"/>',
  skills: '<path d="M10 5.75C8.4 4.5 5.9 4.1 3 4.6v10.3c2.9-.5 5.4-.1 7 1.1 1.6-1.2 4.1-1.6 7-1.1V4.6c-2.9-.5-5.4-.1-7 1.15zM10 5.75V16"/>',
  'org-chart': '<circle cx="10" cy="4.5" r="1.75"/><circle cx="4.5" cy="15.5" r="1.75"/><circle cx="10" cy="15.5" r="1.75"/><circle cx="15.5" cy="15.5" r="1.75"/><path d="M10 6.25v7.5M4.5 13.75V10.5h11v3.25"/>',
  'side-panel': '<rect x="3" y="4" width="14" height="12" rx="2.5"/><path d="M12.25 4v12"/>',
  check: '<path d="M4.5 10.5l3.5 3.5 7.5-8"/>',
  search: '<circle cx="9" cy="9" r="5.25"/><path d="M13 13l3.5 3.5"/>',
  more: '<circle cx="5" cy="10" r=".9"/><circle cx="10" cy="10" r=".9"/><circle cx="15" cy="10" r=".9"/>',
  undo: '<path d="M7 5.5L4 8.5l3 3M4 8.5h8a4 4 0 0 1 0 8h-2.5"/>',
  back: '<path d="M16 10H4M9 5l-5 5 5 5"/>',
  info: '<circle cx="10" cy="10" r="7"/><path d="M10 9v4.75M10 6.5v.01"/>',
  alert: '<path d="M10 3.5L2.75 16.25h14.5z"/><path d="M10 8.5v3.75M10 14.25v.01"/>',
  terminal: '<rect x="2.5" y="4" width="15" height="12" rx="2.5"/><path d="M6 8l2.5 2L6 12M10.5 12.5h3.5"/>',
  clock: '<circle cx="10" cy="10" r="7"/><path d="M10 6v4l2.75 2"/>',
  expand: '<path d="M12 3.5h4.5V8M8 16.5H3.5V12M16.5 3.5l-5 5M3.5 16.5l5-5"/>',
  chat: '<path d="M4 5.75a2.25 2.25 0 0 1 2.25-2.25h7.5A2.25 2.25 0 0 1 16 5.75v5.5a2.25 2.25 0 0 1-2.25 2.25H9.5L6 16.5v-3h.25A2.25 2.25 0 0 1 4 11.25z"/>',
  sync: '<path d="M15.6 8.25A6 6 0 0 0 4.75 6.6M4.5 3.25V6.9h3.6M4.4 11.75a6 6 0 0 0 10.85 1.65M15.5 16.75V13.1h-3.6"/>',
  reply: '<path d="M8.5 5L4 9.5 8.5 14M4 9.5h7.5a4.5 4.5 0 0 1 4.5 4.5v.5"/>',
  image: '<rect x="3" y="4" width="14" height="12" rx="2.5"/><circle cx="7.5" cy="8.5" r="1.5"/><path d="M3.5 14.5l4-4 3 3 2-2 4 4"/>',
  copy: '<rect x="7.5" y="7.5" width="9" height="9" rx="2"/><path d="M12.5 7.5V6.5A2 2 0 0 0 10.5 4.5h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h1"/>',
  swap: '<path d="M4 7h11.5M12.5 4l3 3-3 3M16 13H4.5M7.5 10l-3 3 3 3"/>',
} as const;

export type IconName = keyof typeof icons;

export const iconNames = Object.keys(icons) as IconName[];
