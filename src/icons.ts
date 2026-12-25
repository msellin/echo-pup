// One inline SVG icon set (docs/polish-review-2.md item 5): 24×24, 2 px stroke, round caps and joins, currentColor.
// Emoji looked different on every OS; these match the neon line style. 🦇 stays only in share text (chat apps).
const svg = (body: string) =>
  `<svg class="ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const ICON = {
  speaker: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>'),
  speakerOff: svg('<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>'),
  trophy: svg('<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20h7M10 17h4"/>'),
  share: svg('<path d="M12 3v12"/><path d="M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>'),
  group: svg('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18.5 14.2A6.5 6.5 0 0 1 21.5 20"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  calendar: svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'),
  infinity: svg('<path d="M12 12c-2-2.7-3.6-4-5.5-4a4 4 0 0 0 0 8c1.9 0 3.5-1.3 5.5-4s3.6-4 5.5-4a4 4 0 0 1 0 8c-1.9 0-3.5-1.3-5.5-4z"/>'),
  robot: svg('<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V4M9 12.5h.01M15 12.5h.01M9.5 16h5M2 12v3M22 12v3"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  minus: svg('<path d="M7 12h10"/>'),
  dots: svg('<path d="M6 12h.01M12 12h.01M18 12h.01"/>'),
  home: svg('<path d="M3.5 11.5L12 4l8.5 7.5"/><path d="M6 10v10h12V10"/><path d="M10 20v-5.5h4V20"/>'),
  back: svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  stats: svg('<path d="M5 20v-7M12 20V4M19 20v-11"/>'),
  star: svg('<path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3-5.6 3 1.2-6.2L3 9.5l6.3-.8z"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  crown: svg('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>'),
  bat: svg('<path fill="currentColor" stroke="none" d="M12 10l-1-2.6-1.3 2C7.6 6.6 4.4 6.2 1.5 7.4 3.4 8.7 4 10.6 4 12.8c1.4-1 3-.8 4 .5.8 1.4 2 2.6 4 4.2 2-1.6 3.2-2.8 4-4.2 1-1.3 2.6-1.5 4-.5 0-2.2.6-4.1 2.5-5.4-2.9-1.2-6.1-.8-8.2 2L13 7.4z"/>'),
  replay: svg('<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>'),
};
export type IconName = keyof typeof ICON;
