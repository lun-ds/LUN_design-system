import { type ReactNode } from 'react';
import * as web from '@lun-ds/web';

/** The fixtures name an image that does not exist here; every page of the gallery shows the same stand-in. */
export const PICTURE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="#8C95A3"/></svg>',
)}`;

const LINKS = [
  { label: 'Work', href: '#work', current: true },
  { label: 'Studio', href: '#studio' },
  { label: 'Journal', href: '#journal' },
];
const FOOTER = [
  {
    links: [
      { label: 'Work', href: '#work' },
      { label: 'Studio', href: '#studio' },
    ],
  },
  { links: [{ label: 'Contact', href: '#contact' }] },
];
const LEGAL = [
  { label: 'Imprint', href: '#imprint' },
  { label: 'Privacy', href: '#privacy' },
];
const TAGS = [
  { label: 'Architecture', href: '#', current: true },
  { label: 'Film', href: '#' },
  { label: 'Landscape', href: '#' },
];
const TOPICS = [
  { value: 'work', label: 'Work' },
  { value: 'press', label: 'Press' },
];

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="web-block" aria-label={title}>
      <h2>{title}</h2>
      <div className="web-block-body">{children}</div>
    </section>
  );
}

/** Every component of the package as it is used, not as a fixture: the page the Lab's Web mode opens first. */
export function WebSpecimens() {
  return (
    <main className="web-page">
      <h1>Specimens of @lun-ds/web</h1>
      <Block title="Buttons">
        {(['primary', 'solid', 'ghost', 'danger', 'text'] as const).map((variant) => (
          <div className="web-row" key={variant}>
            {(['xs', 's', 'm', 'l'] as const).map((size) => (
              <div key={size} data-density={size}>
                <web.Button variant={variant}>{`${variant} ${size.toUpperCase()}`}</web.Button>
              </div>
            ))}
            <web.Button variant={variant} icon="arrow-right">
              With icon
            </web.Button>
            <web.Button variant={variant} href="#">
              As a link
            </web.Button>
          </div>
        ))}
      </Block>
      <Block title="Fields">
        <form className="web-form" action="#" onSubmit={(event) => event.preventDefault()}>
          <web.TextField label="Email" name="email" type="email" hint="We reply within a day." />
          <web.TextField
            label="Email, with an error"
            name="email-error"
            type="email"
            defaultValue="ada@"
            error="An address needs an @ and a domain."
          />
          <web.Select label="Topic" name="topic" choices={TOPICS} />
          <web.TextField label="Message" name="message" multiline />
          <web.Checkbox label="Send me the newsletter" name="news" />
          <web.SearchField label="Search the work" action="#" />
        </form>
      </Block>
      <Block title="Navigation">
        <web.Breadcrumb
          items={[
            { label: 'Home', href: '#' },
            { label: 'Work', href: '#work' },
            { label: 'Atlas' },
          ]}
        />
        <web.Pagination page={5} pages={12} />
        <div className="web-dark">
          <web.SiteHeader links={LINKS} tone="light" menuId="menu-specimen" actionLabel="Contact" />
        </div>
      </Block>
      <Block title="Cards">
        <div className="web-cards">
          <web.ProjectCard
            image={PICTURE}
            title="Atlas"
            category="Architecture"
            description="A house on a slope."
          />
          <web.ProjectCard ratio="1-1" title="Harbour" category="Film" />
        </div>
      </Block>
      <Block title="Article">
        <web.Article
          title="A house on a slope"
          category="Notes"
          date="2026-12-01"
          dateLabel="1 December 2026"
          lede="How Atlas found its place between the road and the orchard."
          footer={<web.Tags label="Topics" tags={TAGS} />}
        >
          <p>The plot fell four metres over thirty. We built along the fall.</p>
          <h2>The wall</h2>
          <p>One wall of stone holds the road back and the house up.</p>
          <web.Figure
            src={PICTURE}
            ratio="16-9"
            caption="The wall in March, before the first floor."
          />
          <web.Quote
            quote="We did not choose the slope. The slope chose the house."
            author="Ada Lindqvist"
            source="Architect"
          />
        </web.Article>
      </Block>
      <Block title="Video">
        <web.Video
          src="/sample.webm"
          caption="A test picture with a tone and a line of captions."
          tracks={[{ src: '/sample.vtt', srclang: 'en', label: 'English' }]}
          labels={{
            controls: 'Video controls',
            play: 'Play',
            position: 'Position',
            captions: 'Captions',
            sound: 'Sound',
            fullscreen: 'Full screen',
          }}
        />
      </Block>
      <Block title="Tabs and tags">
        <web.Tabs
          id="tabs-specimen"
          label="Atlas"
          tabs={[
            {
              label: 'Overview',
              children: <p>A house on a slope, built along the fall of the land.</p>,
            },
            { label: 'Process', children: <p>Eight months of drawing, four of building.</p> },
            { label: 'Credits', children: <p>Architecture by Ada Lindqvist.</p> },
          ]}
        />
        <web.Tags label="Topics" tags={TAGS} />
      </Block>
      <Block title="Footer">
        <web.SiteFooter columns={FOOTER} legal={LEGAL} note="2026" />
      </Block>
    </main>
  );
}

const shade = (fill: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900"><rect width="1600" height="900" fill="${fill}"/></svg>`,
  )}`;
const REEL = [
  { title: 'Atlas', src: shade('#8C95A3'), alt: 'The house from the slope' },
  { title: 'Harbour', src: shade('#5F7C8A') },
  { title: 'Orchard', src: shade('#7D8F73') },
];

const SCROLLS = [
  ['hide', 'Hide, the default: it leaves while you scroll down and returns at the first move up.'],
  ['condense', 'Condense: it stays and becomes lower, its name smaller.'],
  ['float', 'Float: the name goes with the page, the menu button stays and floats.'],
  ['static', 'Static: it goes with the page.'],
] as const;

/** The page inside one frame of the options: a header with one behaviour over a page that is long enough to scroll. */
export function HeaderDemo() {
  const mode = new URLSearchParams(location.search).get('scroll') ?? 'hide';
  const scroll = SCROLLS.some(([id]) => id === mode)
    ? (mode as (typeof SCROLLS)[number][0])
    : 'hide';
  return (
    <div className="web-site">
      <web.SiteHeader links={LINKS} menuId="menu-demo" scroll={scroll} actionLabel="Contact" />
      <main>
        <web.Hero title="Scroll." text="Scroll this page and watch the bar at the top." />
        <web.Section id="work-demo" title="Work">
          <div className="web-site-work">
            {[
              'Atlas',
              'Harbour',
              'Orchard',
              'Quarry',
              'Ridge',
              'Weir',
              'Kiln',
              'Dune',
              'Fjord',
              'Mill',
              'Cove',
              'Pier',
            ].map((title) => (
              <web.ProjectCard
                key={title}
                image={PICTURE}
                title={title}
                category="Architecture"
                description="A house on a slope."
              />
            ))}
          </div>
        </web.Section>
      </main>
    </div>
  );
}

/** The Lab's page for the header's scroll behaviour: every option in a frame of its own, to be scrolled side by side. */
export function HeaderOptions() {
  return (
    <main className="web-page">
      <h1>The header while the page scrolls</h1>
      <div className="web-frames">
        {SCROLLS.map(([id, words]) => (
          <figure className="web-frame" key={id}>
            <iframe title={`Header: ${id}`} src={`/web.html?page=header-demo&scroll=${id}`} />
            <figcaption>{words}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}

/** One sample site put together from the package's parts, to be looked at at a phone's, a tablet's and a desktop's width. */
export function WebSite() {
  return (
    <div className="web-site">
      <web.SiteHeader links={LINKS} menuId="menu-site" actionLabel="Contact" />
      <main>
        <web.Hero
          title="Places that are lived in."
          text="A studio for houses, films and the things between them."
        >
          <web.Button variant="solid" href="#work" icon="arrow-right">
            View work
          </web.Button>
        </web.Hero>
        <web.Showreel
          label="Selected work"
          pauseLabel="Pause the slideshow"
          slides={REEL}
          interval={4}
        />
        <web.Section id="work" title="Work">
          <div className="web-site-work">
            <web.ProjectCard
              image={PICTURE}
              title="Atlas"
              category="Architecture"
              description="A house on a slope."
            />
            <web.ProjectCard
              image={PICTURE}
              title="Harbour"
              category="Film"
              description="Six weeks at the quay."
            />
            <web.ProjectCard
              image={PICTURE}
              title="Orchard"
              category="Landscape"
              description="Forty trees, one wall."
            />
            <web.Pagination page={1} pages={4} />
          </div>
        </web.Section>
        <web.Section id="journal" title="Journal">
          <web.Article
            level={3}
            title="A house on a slope"
            category="Notes"
            date="2026-12-01"
            dateLabel="1 December 2026"
            lede="How Atlas found its place between the road and the orchard."
            footer={<web.Tags label="Topics" tags={TAGS} />}
          >
            <p>The plot fell four metres over thirty. We built along the fall.</p>
            <web.Quote
              quote="We did not choose the slope. The slope chose the house."
              author="Ada Lindqvist"
              source="Architect"
            />
          </web.Article>
        </web.Section>
        <web.Section id="contact" title="Write to us" tone="block">
          <form action="#" onSubmit={(event) => event.preventDefault()} className="web-form">
            <web.TextField label="Name" name="name" />
            <web.TextField label="Email" name="email" type="email" required />
            <web.Select label="Topic" name="topic" choices={TOPICS} />
            <web.TextField label="Message" name="message" multiline />
            <web.Checkbox label="Send me the newsletter" name="news" />
            <web.Button type="submit">Send</web.Button>
          </form>
        </web.Section>
      </main>
      <web.SiteFooter columns={FOOTER} legal={LEGAL} note="2026" />
    </div>
  );
}
