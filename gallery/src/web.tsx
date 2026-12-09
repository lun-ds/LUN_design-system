import {
  cloneElement,
  type ReactElement,
  createElement,
  StrictMode,
  useLayoutEffect,
  useRef,
  type ReactNode,
} from 'react';
import { createRoot } from 'react-dom/client';
import '@lun-ds/tokens/styles.css';
import '@lun-ds/tokens/density.css';
import '@lun-ds/web/web.css';
import './web.css';
import * as web from '@lun-ds/web';
import { cases } from '../../packages/web/contract/cases.mjs';
import { HeaderDemo, HeaderOptions, PICTURE, WebSite, WebSpecimens } from './web-lab';

/**
 * @lun-ds/web: every fixture of the markup contract is shown twice, the fixture's own HTML and what the React
 * binding renders from the same data. The two must look the same (gallery/tests/web.spec.ts). A header's menu layer needs a
 * unique id on the page, so each copy gets its own.
 */
const fixtures = import.meta.glob('../../packages/web/contract/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const html = (name: string) => fixtures[`../../packages/web/contract/${name}.html`];
const made = cases(createElement, web as unknown as Record<string, unknown>);
const names = Object.keys(made).sort();

/** A field's id is its name, so every copy on this page gets a suffix of its own: one id once, and each label finds its box. */
function suffixIds(root: HTMLElement, suffix: string) {
  if (root.dataset.suffixed) return;
  root.dataset.suffixed = 'true';
  root.querySelectorAll('[id]').forEach((element) => (element.id += suffix));
  root
    .querySelectorAll('[for]')
    .forEach((element) => element.setAttribute('for', `${element.getAttribute('for')}${suffix}`));
  root
    .querySelectorAll('[popovertarget]')
    .forEach((element) =>
      element.setAttribute('popovertarget', `${element.getAttribute('popovertarget')}${suffix}`),
    );
  root.querySelectorAll('[aria-describedby]').forEach((element) =>
    element.setAttribute(
      'aria-describedby',
      element
        .getAttribute('aria-describedby')!
        .split(' ')
        .map((id) => id + suffix)
        .join(' '),
    ),
  );
}
/** A video that is still loading is drawn another way in each copy: the contract page shows both without the file. */
function noFile(root: HTMLElement) {
  root.querySelectorAll('video').forEach((video) => {
    if (!video.hasAttribute('src')) return;
    video.removeAttribute('src');
    video.querySelectorAll('track').forEach((track) => track.remove());
    video.load();
  });
}
function Copy({ children, suffix }: { children: ReactNode; suffix: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    root.current
      ?.querySelectorAll<HTMLImageElement>('img[src="/atlas.jpg"], img[src="/orchard.jpg"]')
      .forEach((image) => {
        image.src = PICTURE;
      });
    root.current
      ?.querySelectorAll<HTMLVideoElement>('video[poster="/atlas.jpg"]')
      .forEach((video) => {
        video.poster = PICTURE;
      });
    if (root.current) {
      suffixIds(root.current, suffix);
      noFile(root.current);
    }
  });
  return (
    <div className="web-react" data-copy="react" ref={root}>
      {children}
    </div>
  );
}
function Fixture({ markup, suffix }: { markup: string; suffix: string }) {
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (root.current) {
      suffixIds(root.current, suffix);
      noFile(root.current);
    }
  });
  return (
    <div
      className="web-fixture"
      data-copy="fixture"
      ref={root}
      dangerouslySetInnerHTML={{ __html: markup }}
    />
  );
}

const page = new URLSearchParams(location.search).get('page');

const Contract = () => (
  <main className="web-page">
    <h1>@lun-ds/web (alpha)</h1>
    {names.map((name) => {
      const menu = `menu-${name.replace(/\W/g, '-')}`;
      return (
        <section key={name} aria-label={name} data-fixture={name} className="web-case">
          <h2>{name}</h2>
          <div className="web-pair">
            <Fixture
              suffix={`-${name}-fixture`}
              markup={html(name)
                .replaceAll('lun-menu', `${menu}-fixture`)
                .replaceAll('/atlas.jpg', PICTURE)
                .replaceAll('/orchard.jpg', PICTURE)}
            />
            <Copy suffix={`-${name}-react`}>
              {name.startsWith('header') ? (
                <ReactHeader name={name} menu={`${menu}-react`} />
              ) : name.startsWith('reel') || name.startsWith('tabs') || name.startsWith('video') ? (
                // The contract page shows the markup as a page without a script has it: the advance and the tabs are tested on the sample site.
                cloneElement(made[name]() as ReactElement<{ enhance: boolean }>, { enhance: false })
              ) : (
                made[name]()
              )}
            </Copy>
          </div>
        </section>
      );
    })}
  </main>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {page === 'components' ? (
      <WebSpecimens />
    ) : page === 'site' ? (
      <WebSite />
    ) : page === 'headers' ? (
      <HeaderOptions />
    ) : page === 'header-demo' ? (
      <HeaderDemo />
    ) : (
      <Contract />
    )}
  </StrictMode>,
);

/** The header again, with its own menu id: the data of the case, the id of this copy. */
function ReactHeader({ name, menu }: { name: string; menu: string }) {
  const links = [
    { label: 'Work', href: '/work', current: true },
    { label: 'Studio', href: '/studio' },
  ];
  const tone = name === 'header.light' ? 'light' : 'dark';
  const more =
    name === 'header.dark-action' ? { actionLabel: 'Contact', actionHref: '/contact' } : {};
  const kind = name.split('.')[1];
  const scroll = ['condense', 'float', 'static'].includes(kind)
    ? (kind as 'condense' | 'float' | 'static')
    : 'hide';
  // The contract page shows the markup as a page without a script has it: the scroll behaviour is tested on the demo page.
  return (
    <web.SiteHeader
      links={links}
      tone={tone}
      menuId={menu}
      scroll={scroll}
      enhance={false}
      {...more}
    />
  );
}
