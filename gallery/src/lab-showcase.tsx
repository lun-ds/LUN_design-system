import { Fragment, type ReactNode } from 'react';
import { LEVELS, LEVEL_TITLES, exportsOf, partsOf, type Level } from './atomic-levels';
import { PAGES } from './pages';
import { ButtonStudy } from './lab-buttons';

/** Parts with a study of their own instead of the gallery's specimens. */
const STUDIES: Record<string, () => ReactNode> = { Button: () => <ButtonStudy /> };

/*
 * The Lab's showcase room (owner, 2026-11-28): every part of the package by the atomic principle, as it looks, grouped by theme.
 * Atoms first, then the molecules and organisms built from them, then the Stage templates. Each part shows its gallery specimens at
 * rest, what it is in a few words and what it is built from, read from the package's own source; "All states" opens its gallery page.
 */

const SOURCES = import.meta.glob<string>('../../packages/ui/src/**/*.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const sourceOf = (id: string) => SOURCES[`../../packages/ui/src/${id}.tsx`] ?? '';
const KNOWN = new Set(
  Object.values(LEVELS).flatMap((level) =>
    Object.keys(level).flatMap((id) => exportsOf(sourceOf(id))),
  ),
);
const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, '-');

export function Showcase({ level, size }: { level: Level; size: string }) {
  const { title, text } = LEVEL_TITLES[level];
  const modules = Object.entries(LEVELS[level]);
  const themes = [...new Set(modules.map(([, entry]) => entry.theme))];
  return (
    <div className="lab-showcase">
      <header className="lab-showcase-head">
        <h1>{title}</h1>
        <p>{text}</p>
        <nav aria-label={`Themes of the ${title.toLowerCase()}`}>
          {themes.map((theme) => (
            <a key={theme} href={`#${slug(theme)}`}>
              {theme}
            </a>
          ))}
        </nav>
      </header>
      {themes.map((theme) => (
        <section key={theme} id={slug(theme)} className="lab-showcase-theme" aria-label={theme}>
          <h2>{theme}</h2>
          {modules
            .filter(([, entry]) => entry.theme === theme)
            .map(([id, entry]) => {
              const source = sourceOf(id);
              const names = exportsOf(source);
              const parts = partsOf(source, KNOWN).filter((name) => !names.includes(name));
              const page = PAGES.find((candidate) => candidate.source === id);
              return (
                <article key={id} className="lab-part" aria-label={names.join(', ')}>
                  <header className="lab-part-head">
                    <h3>{names.join(', ')}</h3>
                    <p>{entry.purpose}</p>
                    {level !== 'atom' && (
                      <p className="lab-part-built">
                        Built from{' '}
                        {parts.length
                          ? parts.map((part, index) => (
                              <Fragment key={part}>
                                {index > 0 && ', '}
                                <code>{part}</code>
                              </Fragment>
                            ))
                          : 'its own parts'}
                      </p>
                    )}
                    {page && (
                      <a
                        className="lab-part-link"
                        href={`/lab.html?ref=components&page=${page.id}&size=${size}`}
                      >
                        All states
                      </a>
                    )}
                  </header>
                  {STUDIES[id] ? (
                    STUDIES[id]()
                  ) : page ? (
                    <div className="lab-part-specimens">
                      {page.specimens.map((specimen) => {
                        const cell = specimen.cells.rest ?? Object.values(specimen.cells)[0];
                        return (
                          <figure
                            key={specimen.label}
                            className="lab-part-specimen"
                            data-wide={specimen.wide || specimen.tall || undefined}
                          >
                            <figcaption>{specimen.label}</figcaption>
                            <div className="lab-part-stage">{cell?.()}</div>
                          </figure>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="lab-part-none">Shown inside other parts.</p>
                  )}
                </article>
              );
            })}
        </section>
      ))}
    </div>
  );
}
