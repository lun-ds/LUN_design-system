/*
 * The gallery's theme: `?theme=dark` puts the dark roles on the page, as a product sets `data-theme` on `<html>`. The shell pages
 * show their frames in an iframe and pass the query on.
 */
export const dark = new URLSearchParams(location.search).get('theme') === 'dark';
if (dark) document.documentElement.dataset.theme = 'dark';
export const themeQuery = dark ? '&theme=dark' : '';
