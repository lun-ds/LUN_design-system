// The module for server-rendered sites (LUN-18.3): `<script type="module" src="…/web.js">` starts every showreel, every row of tabs and every header with a scroll behaviour and every video on the page.
import { initReel } from './reel';
import { initTabs } from './tabs-pattern';
import { initHeader } from './header';
import { initVideo } from './video-transport';

export { initReel, initTabs, initHeader, initVideo };

const start = () => {
  document.querySelectorAll<HTMLElement>('[data-lun-reel]').forEach(initReel);
  document.querySelectorAll<HTMLElement>('[data-lun-tabs]').forEach(initTabs);
  document.querySelectorAll<HTMLElement>('.lun-header[data-scroll]').forEach(initHeader);
  document.querySelectorAll<HTMLElement>('[data-lun-video]').forEach(initVideo);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
