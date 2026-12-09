/*
 * Content LUN does not control, as the ground of a view: two drawn pictures, one light and one dark, each with calm and busy places,
 * so that a floating button is judged where it has to hold. Drawn here; no picture of anyone's.
 */
export const GROUNDS = [
  ['page', 'LUN page'],
  ['light', 'Light picture'],
  ['dark', 'Dark picture'],
] as const;

const picture = ([sky, sun, far, near, line]: string[]) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">` +
  `<rect width="800" height="600" fill="${sky}"/>` +
  `<circle cx="560" cy="190" r="120" fill="${sun}"/>` +
  `<path d="M0 360 180 220 330 340 470 250 800 430V600H0Z" fill="${far}"/>` +
  `<path d="M0 470 230 330 420 460 610 350 800 480V600H0Z" fill="${near}"/>` +
  `<path d="M40 300H760M40 318H520M200 336H700" stroke="${line}" stroke-width="6"/>` +
  `</svg>`;

const PICTURES: Record<string, string> = {
  light: picture(['#dbe9f4', '#fffdf6', '#c3d3c9', '#eee6d6', '#ffffff']),
  dark: picture(['#14202e', '#c9783a', '#233a3c', '#0b1015', '#5d7186']),
};

export const groundImage = (ground: string) =>
  PICTURES[ground] && `url("data:image/svg+xml,${encodeURIComponent(PICTURES[ground])}")`;
