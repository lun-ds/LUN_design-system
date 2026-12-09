// What each fixture was written from: the props of the React binding that produce it. The parity test renders these and
// compares them with the fixtures; the gallery shows both side by side.
export function cases(h, web) {
  const columns = [
    {
      links: [
        { label: 'Work', href: '/work' },
        { label: 'Studio', href: '/studio' },
      ],
    },
    { links: [{ label: 'Contact', href: '/contact' }] },
  ];
  const legal = [
    { label: 'Imprint', href: '/imprint' },
    { label: 'Privacy', href: '/privacy' },
  ];
  const links = [
    { label: 'Work', href: '/work', current: true },
    { label: 'Studio', href: '/studio' },
  ];

  const labels = {
    controls: 'Video controls',
    play: 'Play',
    position: 'Position',
    captions: 'Captions',
    sound: 'Sound',
    fullscreen: 'Full screen',
  };
  const topics = [
    { label: 'Architecture', href: '/topics/architecture', current: true },
    { label: 'Film', href: '/topics/film' },
    { label: 'Landscape', href: '/topics/landscape' },
  ];

  return {
    'button.primary': () => h(web.Button, null, 'Start'),
    'button.solid-link-icon': () =>
      h(web.Button, { variant: 'solid', href: '/work', icon: 'arrow-right' }, 'View work'),
    'button.danger': () => h(web.Button, { variant: 'danger' }, 'Delete'),
    'button.ghost': () => h(web.Button, { variant: 'ghost' }, 'Cancel'),
    'button.text': () => h(web.Button, { variant: 'text' }, 'Skip'),
    'field.text': () =>
      h(web.TextField, {
        label: 'Email',
        name: 'email',
        type: 'email',
        required: true,
        autoComplete: 'email',
      }),
    'field.hint': () =>
      h(web.TextField, {
        label: 'Name',
        name: 'name',
        hint: 'As on your passport.',
        defaultValue: 'Ada',
      }),
    'field.error': () =>
      h(web.TextField, {
        label: 'Email',
        name: 'email',
        type: 'email',
        hint: 'We reply within a day.',
        error: 'An address needs an @ and a domain.',
        defaultValue: 'ada@',
      }),
    'field.textarea': () =>
      h(web.TextField, { label: 'Message', name: 'message', multiline: true }),
    'field.select': () =>
      h(web.Select, {
        label: 'Topic',
        name: 'topic',
        choices: [
          { value: 'work', label: 'Work' },
          { value: 'press', label: 'Press' },
        ],
        defaultValue: 'press',
      }),
    'field.select-empty': () =>
      h(web.Select, {
        label: 'Topic',
        name: 'topic',
        choices: [
          { value: 'work', label: 'Work' },
          { value: 'press', label: 'Press' },
        ],
      }),
    'check.default': () => h(web.Checkbox, { label: 'Send me the newsletter', name: 'news' }),
    'check.checked': () =>
      h(web.Checkbox, {
        label: 'I accept the terms',
        name: 'terms',
        value: 'yes',
        required: true,
        defaultChecked: true,
      }),
    'search.default': () => h(web.SearchField, { label: 'Search the work', action: '/search' }),
    'section.default': () =>
      h(
        web.Section,
        { id: 'work', title: 'Work' },
        h('p', null, 'Houses, films and the things between them.'),
      ),
    'section.inverse': () =>
      h(
        web.Section,
        { id: 'studio', title: 'Studio', tone: 'inverse' },
        h('p', null, 'Six people in a former workshop.'),
      ),
    'hero.default': () =>
      h(
        web.Hero,
        { title: 'Places that are lived in.', text: 'A studio for houses and films.' },
        h(web.Button, { variant: 'solid', href: '/work' }, 'View work'),
      ),
    'reel.default': () =>
      h(web.Showreel, {
        label: 'Selected work',
        pauseLabel: 'Pause the slideshow',
        slides: [
          { title: 'Atlas', src: '/atlas.jpg', alt: 'The house from the slope' },
          { title: 'Harbour', src: '/harbour.mp4', kind: 'video', poster: '/atlas.jpg' },
          { title: 'Orchard', src: '/orchard.jpg' },
        ],
      }),
    'reel.open': () =>
      h(web.Showreel, {
        label: 'Selected work',
        id: 'open',
        cap: false,
        slides: [
          { title: 'Atlas', src: '/atlas.jpg', alt: 'The house from the slope' },
          { title: 'Harbour', src: '/harbour.mp4', kind: 'video', poster: '/atlas.jpg' },
          { title: 'Orchard', src: '/orchard.jpg' },
        ],
      }),
    'article.default': () =>
      h(
        web.Article,
        {
          title: 'A house on a slope',
          category: 'Notes',
          date: '2026-12-01',
          dateLabel: '1 December 2026',
          lede: 'How Atlas found its place between the road and the orchard.',
          footer: h(web.Tags, {
            label: 'Topics',
            tags: [
              { label: 'Architecture', href: '/topics/architecture' },
              { label: 'Landscape', href: '/topics/landscape' },
            ],
          }),
        },
        h('p', null, 'The plot fell four metres over thirty. We built along the fall.'),
        h('h2', null, 'The wall'),
        h('p', null, 'One wall of stone holds the road back and the house up.'),
        h(web.Figure, {
          src: '/atlas.jpg',
          alt: 'The wall from the orchard',
          caption: 'The wall in March, before the first floor.',
          ratio: '16-9',
        }),
        h(web.Quote, {
          quote: 'We did not choose the slope. The slope chose the house.',
          author: 'Ada Lindqvist',
          source: 'Architect',
        }),
      ),
    'quote.default': () =>
      h(web.Quote, {
        quote: 'We did not choose the slope. The slope chose the house.',
        author: 'Ada Lindqvist',
        source: 'Architect',
      }),
    'figure.default': () =>
      h(web.Figure, {
        src: '/atlas.jpg',
        alt: 'The house from the slope',
        caption: 'Atlas from the slope, late afternoon.',
        ratio: '3-2',
      }),
    'tags.default': () => h(web.Tags, { label: 'Topics', tags: topics }),
    'tabs.default': () =>
      h(web.Tabs, {
        label: 'Atlas',
        tabs: [
          {
            label: 'Overview',
            children: h('p', null, 'A house on a slope, built along the fall of the land.'),
          },
          {
            label: 'Process',
            children: h('p', null, 'Eight months of drawing, four of building.'),
          },
          {
            label: 'Credits',
            children: h('p', null, 'Architecture by Ada Lindqvist, stone by the quarry at Ebbe.'),
          },
        ],
      }),
    'video.default': () =>
      h(web.Video, {
        src: '/sample.webm',
        poster: '/atlas.jpg',
        caption: 'A test picture with a tone.',
        tracks: [{ src: '/sample.vtt', srclang: 'en', label: 'English', isDefault: true }],
        labels,
      }),
    'video.bare': () => h(web.Video, { src: '/sample.webm', ratio: '1-1', labels }),
    breadcrumb: () =>
      h(web.Breadcrumb, {
        items: [{ label: 'Home', href: '/' }, { label: 'Work', href: '/work' }, { label: 'Atlas' }],
      }),
    'pagination.middle': () => h(web.Pagination, { page: 5, pages: 12 }),
    'pagination.first': () => h(web.Pagination, { page: 1, pages: 12 }),
    'pagination.last': () => h(web.Pagination, { page: 12, pages: 12 }),
    'footer.default': () => h(web.SiteFooter, { columns, legal, note: '2026' }),
    'footer.anchor-zone': () => h(web.SiteFooter, { columns, legal, anchorZone: true }),
    'project-card.default': () =>
      h(web.ProjectCard, {
        image: '/atlas.jpg',
        imageAlt: 'The house from the slope',
        title: 'Atlas',
        category: 'Architecture',
        description: 'A house on a slope.',
        href: '/work/atlas',
      }),
    'project-card.square-bare': () =>
      h(web.ProjectCard, {
        ratio: '1-1',
        title: 'Harbour',
        category: 'Film',
        href: '/work/harbour',
        linkLabel: 'watch',
      }),
    'header.dark-action': () =>
      h(web.SiteHeader, { links, actionLabel: 'Contact', actionHref: '/contact' }),
    'header.light': () => h(web.SiteHeader, { links, tone: 'light' }),
    'header.static': () => h(web.SiteHeader, { links, scroll: 'static' }),
    'header.condense': () => h(web.SiteHeader, { links, scroll: 'condense' }),
    'header.hide': () => h(web.SiteHeader, { links, scroll: 'hide' }),
    'header.float': () => h(web.SiteHeader, { links, scroll: 'float' }),
  };
}
