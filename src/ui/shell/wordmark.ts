// The wordmark (BRAND.md §4): "THE NEXT KLOPP" set in Geist Pixel, Grid variant, weight 400,
// capitals, tracking 0, in chalk. It is type, not an image, so it inherits the theme. One line from
// 768 px; below that it wraps to two lines ("THE NEXT" over "KLOPP"). 24 px (a 16 px cap height) to
// 1023 px, so the wordmark and the four nav links never overlap at 768 (08-23); 28 px from 1024 px.
// The text in the DOM stays "The Next Klopp" (the accessible name); the capitals are CSS.
export const WORDMARK =
  "font-pixel text-[24px] leading-none tracking-normal text-ink uppercase max-md:max-w-[5.5em] max-md:whitespace-normal md:whitespace-nowrap lg:text-heading lg:leading-none";
