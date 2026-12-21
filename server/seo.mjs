// Search-engine markup. The site is a React app, so a crawler that does not
// run JavaScript would see an empty page. The server therefore writes the
// live content into the HTML itself: title, description, canonical, social
// tags, schema.org Person data, and a plain-HTML copy of the page inside
// #root (React replaces it as soon as the script runs).

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// People search for the English short form too, so it is declared as an
// alternate name next to the legal one.
export function alternateNames(name) {
  const parts = String(name).trim().split(/\s+/);
  const last = parts.slice(1).join(' ');
  if (!last) return [];
  const first = parts[0].toLowerCase();
  if (first === 'liam') return [`Abolfazl ${last}`];
  if (first === 'abolfazl') return [`Liam ${last}`];
  return [];
}

const abs = (siteUrl, p) => (/^https?:/.test(p) ? p : siteUrl + (p.startsWith('/') ? p : '/' + p));

function description(profile) {
  const alt = alternateNames(profile.name);
  const raw = `${profile.name}${alt.length ? ` (${alt.join(', ')})` : ''} — ${profile.role}. ${profile.lede}`;
  return raw.length > 300 ? raw.slice(0, 297).replace(/\s+\S*$/, '') + '…' : raw;
}

function personJsonLd(c, siteUrl) {
  const p = c.profile;
  const sameAs = [p.github, p.linkedin].filter(Boolean);
  const person = {
    '@type': 'Person',
    '@id': `${siteUrl}/#person`,
    name: p.name,
    alternateName: [...new Set([...alternateNames(p.name), p.name.replace(/\s+/g, '')])],
    givenName: p.name.split(/\s+/)[0],
    familyName: p.name.split(/\s+/).slice(1).join(' '),
    url: `${siteUrl}/`,
    image: abs(siteUrl, p.portrait),
    jobTitle: p.role,
    description: p.headline,
    email: `mailto:${p.email}`,
    address: { '@type': 'PostalAddress', addressLocality: p.location },
    alumniOf: (c.education || []).map((e) => ({ '@type': 'CollegeOrUniversity', name: e.school })),
    knowsAbout: [...(p.researchInterests || []), ...(c.skills || []).flatMap((g) => g.items || [])].slice(0, 40),
    sameAs,
  };
  const site = {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: `${siteUrl}/`,
    name: p.name,
    alternateName: alternateNames(p.name),
    inLanguage: 'en',
    publisher: { '@id': `${siteUrl}/#person` },
  };
  const page = {
    '@type': 'ProfilePage',
    '@id': `${siteUrl}/#profile`,
    url: `${siteUrl}/`,
    name: `${p.name} — ${p.role}`,
    isPartOf: { '@id': `${siteUrl}/#website` },
    mainEntity: { '@id': `${siteUrl}/#person` },
  };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, site, page] }).replace(/</g, '\\u003c');
}

function head(c, siteUrl) {
  const p = c.profile;
  const alt = alternateNames(p.name);
  const title = `${p.name}${alt.length ? ` (${alt[0]})` : ''} — ${p.role.split('·')[0].trim()}`;
  const desc = description(p);
  const url = `${siteUrl}/`;
  const image = abs(siteUrl, p.portrait);
  const keywords = [p.name, ...alt, 'portfolio', ...(p.researchInterests || [])].join(', ');
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <meta name="keywords" content="${esc(keywords)}" />
    <meta name="author" content="${esc(p.name)}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="${esc(p.name)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:alt" content="Portrait of ${esc(p.name)}" />
    <meta property="profile:first_name" content="${esc(p.name.split(/\s+/)[0])}" />
    <meta property="profile:last_name" content="${esc(p.name.split(/\s+/).slice(1).join(' '))}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(desc)}" />
    <meta name="twitter:image" content="${esc(image)}" />
    <script type="application/ld+json">${personJsonLd(c, siteUrl)}</script>`;
}

const list = (items) => (items?.length ? `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>` : '');

function body(c, siteUrl) {
  const p = c.profile;
  const alt = alternateNames(p.name);
  const parts = [
    `<header><p>${esc(p.role)}</p><h1>${esc(p.name)}</h1>`,
    alt.length ? `<p>Also known as ${alt.map(esc).join(', ')}.</p>` : '',
    `<p>${esc(p.headline)}</p><p>${esc(p.lede)}</p><p>${esc(p.location)}</p>`,
    `<p><a href="mailto:${esc(p.email)}">Email</a> · <a href="${esc(p.github)}">GitHub</a>${
      p.linkedin ? ` · <a href="${esc(p.linkedin)}">LinkedIn</a>` : ''
    }</p></header><main>`,
    `<section><h2>About</h2>${(p.aboutParagraphs || []).map((t) => `<p>${esc(t)}</p>`).join('')}</section>`,
    `<section><h2>Research interests</h2>${list(p.researchInterests)}</section>`,
    `<section><h2>Education</h2>${(c.education || [])
      .map(
        (e) =>
          `<article><h3>${esc(e.degree)}</h3><p>${esc(e.school)} · ${esc(e.period)}</p>${
            e.seniorProject ? `<p><strong>${esc(e.seniorProject.title)}</strong> — ${esc(e.seniorProject.summary)}</p>` : ''
          }</article>`,
      )
      .join('')}</section>`,
    `<section><h2>Research</h2>${(c.research || [])
      .map((r) => `<article><h3>${esc(r.title)}</h3><p>${esc(r.org)} · ${esc(r.period)}</p>${list(r.bullets)}</article>`)
      .join('')}</section>`,
    `<section><h2>Projects</h2>${(c.projects || [])
      .map(
        (pr) =>
          `<article><h3>${esc(pr.title)}</h3><p>${esc(pr.summary)}</p>${list(pr.highlights)}<p>${esc(
            (pr.tech || []).join(', '),
          )}</p>${pr.github ? `<p><a href="${esc(pr.github)}">Source</a></p>` : ''}${
            pr.demo ? `<p><a href="${esc(pr.demo)}">Live demo</a></p>` : ''
          }</article>`,
      )
      .join('')}</section>`,
    `<section><h2>Experience</h2>${(c.experience || [])
      .map((x) => `<article><h3>${esc(x.role)}, ${esc(x.org)}</h3><p>${esc(x.period)}</p><p>${esc(x.description)}</p></article>`)
      .join('')}</section>`,
    `<section><h2>Skills</h2>${(c.skills || []).map((g) => `<h3>${esc(g.category)}</h3>${list(g.items)}`).join('')}</section>`,
    `</main><footer><p>© ${new Date().getFullYear()} ${esc(p.name)} · <a href="${esc(siteUrl)}/">${esc(siteUrl.replace(/^https?:\/\//, ''))}</a></p></footer>`,
  ];
  return parts.join('');
}

const START = '<!--seo:head-->';
const END = '<!--/seo:head-->';

/** Fill the page for visitors and crawlers. */
export function renderPage(template, content, siteUrl) {
  let html = template;
  const a = html.indexOf(START);
  const b = html.indexOf(END);
  if (a !== -1 && b > a) html = html.slice(0, a) + head(content, siteUrl) + html.slice(b + END.length);
  return html.replace('<!--seo:body-->', body(content, siteUrl));
}

/** The control panel must never be indexed. */
export function renderPanel(template) {
  const a = template.indexOf(START);
  const b = template.indexOf(END);
  if (a === -1 || b < a) return template.replace('<!--seo:body-->', '');
  return (
    template.slice(0, a) +
    '<title>Control panel</title><meta name="robots" content="noindex, nofollow" />' +
    template.slice(b + END.length)
  ).replace('<!--seo:body-->', '');
}

export const robotsTxt = (siteUrl) =>
  `User-agent: *\nAllow: /\nDisallow: /aboli\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

export const sitemapXml = (siteUrl, lastmod, portrait) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <url>\n    <loc>${esc(siteUrl)}/</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>1.0</priority>\n    <image:image><image:loc>${esc(abs(siteUrl, portrait))}</image:loc></image:image>\n  </url>\n</urlset>\n`;
