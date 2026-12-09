// ACFM FUTA static site builder — zero dependencies (Node 18+).
// Reads /content (edited through /admin), composes /site/pages with partials,
// renders blog posts to static pages and writes JSON data for the browser into /_site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { programmePage, buildingPages, excerptsPage } from './pages.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');
const CONTENT = path.join(ROOT, 'content');
const OUT = path.join(ROOT, '_site');
const SITE_URL = (process.env.SITE_URL || 'https://acfmfuta.org').replace(/\/$/, '');
const OFFLINE = process.env.OFFLINE === '1';
const VERSION = Date.now().toString(36);
const CHANNEL_ID = 'UC_Hej4oYVpIdKd3Of_7_f7w';

const read = (p) => fs.readFileSync(p, 'utf8');
const readJSON = (p, fb) => { try { return JSON.parse(read(p)); } catch (e) { if (fb !== undefined) return fb; throw new Error(`Bad JSON in ${p}: ${e.message}`); } };
const write = (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const folder = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => ({ slug: f.replace(/\.json$/, ''), ...readJSON(path.join(dir, f)) })) : [];

// ---------- markdown (small, safe subset) ----------
const BOOKS = 'Genesis|Gen|Exodus|Exo?d?|Leviticus|Lev|Numbers|Num|Deuteronomy|Deut?|Joshua|Josh?|Jos|Judges|Judg|Ruth|1 ?Samuel|2 ?Samuel|1 ?Sam|2 ?Sam|1 ?Kings|2 ?Kings|1 ?Kgs|2 ?Kgs|1 ?Chronicles|2 ?Chronicles|1 ?Chr|2 ?Chr|Ezra|Nehemiah|Neh|Esther|Esth?|Job|Psalms?|Psa?|Proverbs|Prov|Pro|Ecclesiastes|Eccl?|Song of Solomon|Isaiah|Isa|Jeremiah|Jer|Lamentations|Lam|Ezekiel|Ezek?|Daniel|Dan|Hosea|Hos|Joel|Amos|Obadiah|Jonah|Micah|Mic|Nahum|Habakkuk|Hab|Zephaniah|Haggai|Zechariah|Zech|Malachi|Mal|Matthew|Matt?|Mark|Mk|Luke|Lk|John|Jn|Acts|Romans|Rom|1 ?Corinthians|2 ?Corinthians|1 ?Cor|2 ?Cor|Galatians|Gal|Ephesians|Eph|Philippians|Phil|Colossians|Col|1 ?Thessalonians|2 ?Thessalonians|1 ?Thess|2 ?Thess|1 ?Timothy|2 ?Timothy|1 ?Tim|2 ?Tim|Titus|Philemon|Hebrews|Heb|James|Jas|1 ?Peter|2 ?Peter|1 ?Pet|2 ?Pet|1 ?John|2 ?John|3 ?John|Jude|Revelation|Rev';
const REF = new RegExp(`\\b(${BOOKS})\\.?\\s?(\\d{1,3})\\s?(?::|vs?\\.?\\s?)\\s?(\\d{1,3}(?:\\s?[-–]\\s?\\d{1,3})?(?:\\s?,\\s?\\d{1,3}(?:[-–]\\d{1,3})?)*)`, 'g');
const linkRefs = (html) => html.replace(/(<a[\s\S]*?<\/a>)|([^<]+)/g, (m, a, text) => a ? a : text.replace(REF, (ref, b, c, v) => {
  const q = encodeURIComponent(`${b} ${c}:${v.replace(/\s/g, '')}`);
  return `<a class="ref" href="https://www.biblegateway.com/passage/?search=${q}&version=KJV" target="_blank" rel="noopener">${ref}</a>`;
}));
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
}
export function md(src = '') {
  const lines = String(src).replace(/\r/g, '').split('\n');
  const out = []; let list = null, para = [];
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map((i) => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
  for (const raw of lines) {
    const l = raw.trim();
    if (!l) { flushP(); flushL(); continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { flushP(); flushL(); const n = Math.min(4, Math.max(2, m[1].length)); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if ((m = l.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if ((m = l.match(/^[-*•]\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
    if ((m = l.match(/^\d+[.)]\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
    flushL(); para.push(l);
  }
  flushP(); flushL();
  return linkRefs(out.join('\n'));
}

// ---------- helpers ----------
function copyDir(src, dst, skip = new Set()) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip.has(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}
const partial = (n) => read(path.join(SITE, '_partials', `${n}.html`));
function page({ meta, body, outPath, urlPath }) {
  const ld = (meta.jsonld || []).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\u003c')}</script>`).join('\n');
  const vars = { title: meta.title, desc: meta.desc || '', siteUrl: SITE_URL, path: urlPath, image: meta.image || '/assets/uploads/banners/sunday-service.webp', ogType: meta.ogType || 'website', version: VERSION, robots: meta.noindex ? 'noindex,follow' : 'index,follow,max-image-preview:large' };
  const fill = (s) => s.replace(/\{\{(\w+)\}\}/g, (m, k) => k in vars ? esc(vars[k]) : m);
  const header = partial('header').replace(new RegExp(`data-nav="${meta.nav}"`, 'g'), `data-nav="${meta.nav}" aria-current="page"`);
  const html = `<!doctype html>
<html lang="en">
<head>
${fill(partial('head'))}
${ld}
</head>
<body data-page="${esc(meta.nav || 'page')}">
${partial('icons')}
${header}
<main id="main">
${body}
</main>
${fill(partial('footer'))}
</body>
</html>
`;
  write(outPath, html);
}
const fmtDate = (d) => { if (!d) return ''; const x = new Date(d + (d.length === 10 ? 'T12:00:00Z' : '')); return isNaN(x) ? d : x.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Lagos' }); };

// ---------- YouTube ----------
function videoCategory(t) {
  const u = t.toUpperCase();
  if (/#|SHORTS?\b/.test(u)) return 'Shorts';
  if (u.includes('BIBLE STUDY')) return 'Bible Study';
  if (u.includes('FESTIVAL OF DELIVERANCE')) return 'Festival of Deliverance';
  if (u.includes('MIRACLE OVERFLOW')) return 'Miracle Overflow';
  if (u.includes('PRAYER MEETING')) return 'Prayer Meeting';
  if (/RETREAT|CONVENTION|CAMP|CONFERENCE|SEMINAR|CRUSADE/.test(u)) return 'Special Programmes';
  if (/SUNDAY|GLORIOUS|POWER SERVICE|PRAYERFEST|THANKSGIVING/.test(u)) return 'Sunday Service';
  return 'Messages';
}
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
async function youtube() {
  const seed = readJSON(path.join(CONTENT, 'youtube-cache.json'), []);
  let prev = [], fresh = [];
  if (!OFFLINE) {
    try { const r = await fetch(`${SITE_URL}/data/youtube.json`, { signal: AbortSignal.timeout(8000) }); if (r.ok) prev = await r.json(); } catch { }
    try {
      const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`, { signal: AbortSignal.timeout(10000) });
      if (r.ok) {
        const xml = await r.text();
        fresh = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
          id: (e.match(/<yt:videoId>([^<]+)/) || [])[1],
          title: decode((e.match(/<title>([^<]+)/) || [])[1] || ''),
          date: (e.match(/<published>([^<]+)/) || [])[1],
          description: decode((e.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || '').slice(0, 280),
        })).filter((v) => v.id);
        console.log(`YouTube feed: ${fresh.length} videos`);
      }
    } catch (e) { console.warn('YouTube feed unavailable:', e.message); }
  }
  const map = new Map();
  for (const v of [...seed, ...prev, ...fresh]) map.set(v.id, { ...map.get(v.id), ...v });
  const list = [...map.values()].map((v) => ({ ...v, category: videoCategory(v.title) })).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  // keep a local cache so offline builds still have videos
  write(path.join(CONTENT, 'youtube-cache.json'), JSON.stringify(list.slice(0, 400), null, 1));
  return list.slice(0, 400);
}

// ---------- build ----------
async function build() {
  // empty the output folder (removing the folder itself fails on Windows while a preview server has it open)
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f), { recursive: true, force: true });
  copyDir(SITE, OUT, new Set(['_partials', '_templates', 'pages']));

  const settings = readJSON(path.join(CONTENT, 'settings.json'));
  const church = readJSON(path.join(CONTENT, 'church.json'));
  const gallery = readJSON(path.join(CONTENT, 'gallery.json'), { albums: [] });
  const library = readJSON(path.join(CONTENT, 'library.json'), { books: [] });
  const building = readJSON(path.join(CONTENT, 'building.json'), {});
  // CMS uploads have no pre-made thumbnail: fall back to the full image
  for (const al of gallery.albums || []) for (const ph of al.photos || []) { const t = (ph.image || '').replace('/gallery/', '/gallery/thumbs/'); ph.thumb = t !== ph.image && fs.existsSync(path.join(SITE, t)) ? t : ph.image; }

  const programs = folder(path.join(CONTENT, 'programs'))
    .map((p) => ({ ...p, html: md(p.body || ''), body: undefined }))
    .sort((a, b) => (a.start || '').localeCompare(b.start || ''));

  const posts = folder(path.join(CONTENT, 'blog')).filter((p) => !p.draft)
    .map((p) => ({ ...p, slug: p.slug, minutes: Math.max(1, Math.round((p.body || '').split(/\s+/).length / 220)) }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.title.localeCompare(b.title));

  const sermons = folder(path.join(CONTENT, 'sermons'))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.order || 0) - (a.order || 0));

  const excerpts = folder(path.join(CONTENT, 'excerpts')).filter((e) => e.image)
    .map((e) => { const t = e.image.replace(/\.webp$/, '-sm.webp'); return { ...e, thumb: t !== e.image && fs.existsSync(path.join(SITE, t)) ? t : e.image }; })
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.order || 0) - (a.order || 0));
  // recorded gifts (entered by the finance team in /admin) — only the last 60 days are published
  const cutoff = Date.now() - 60 * 864e5;
  const donations = folder(path.join(CONTENT, 'donations')).filter((d) => d.amount > 0 && Date.parse(d.date || '') > cutoff)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 40)
    .map((d) => ({ name: d.showName === false || !d.name ? 'Someone' : String(d.name).trim(), amount: d.amount, purpose: d.purpose || '', date: d.date }));

  const videos = await youtube();

  // data files
  const data = (n, o) => write(path.join(OUT, 'data', `${n}.json`), JSON.stringify(o));
  data('site', { settings, church, library, gallery, building: { goal: building.goal, raised: building.raised, showProgress: building.showProgress }, version: VERSION, built: new Date().toISOString() });
  data('programs', programs);
  data('sermons', sermons);
  data('youtube', videos);
  data('blog', posts.map(({ body, ...p }) => p));
  data('excerpts', excerpts);
  data('donations', donations);
  // announcements for the mobile app (edited in /admin), hidden after their 'until' day
  const today = new Date().toISOString().slice(0, 10);
  const announcements = folder(path.join(CONTENT, 'announcements')).filter((a) => a.title && (!a.until || a.until >= today))
    .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.date || '').localeCompare(a.date || ''))
    .map(({ slug, title, body, date, until, pinned, link }) => ({ id: slug, title, body: body || '', date: date || '', until: until || '', pinned: !!pinned, link: link || '' }));
  data('announcements', announcements);

  // pages
  const pagesDir = path.join(SITE, 'pages');
  const urls = [];
  for (const f of fs.readdirSync(pagesDir).filter((f) => f.endsWith('.html'))) {
    const src = read(path.join(pagesDir, f));
    const m = src.match(/^<!--page\s+(\{[\s\S]*?\})\s*-->/);
    const meta = m ? JSON.parse(m[1]) : { title: 'ACFM FUTA', nav: '' };
    if (f === '404.html' || f === 'thank-you.html') meta.noindex = true;
    const body = m ? src.slice(m[0].length) : src;
    const name = f.replace(/\.html$/, '');
    const urlPath = name === 'index' ? '/' : name === '404' ? '/404.html' : `/${name}/`;
    const outPath = name === 'index' ? path.join(OUT, 'index.html') : name === '404' ? path.join(OUT, '404.html') : path.join(OUT, name, 'index.html');
    page({ meta, body, outPath, urlPath });
    if (name !== '404' && name !== 'thank-you') urls.push(urlPath);
  }

  // blog posts
  const tpl = read(path.join(SITE, '_templates', 'post.html'));
  const sermonByNote = Object.fromEntries(sermons.filter((s) => s.notes).map((s) => [s.notes, s]));
  posts.forEach((p, i) => {
    const prev = posts[i + 1], next = posts[i - 1];
    const card = (q, label) => q ? `<a class="card card-body hover" href="/blog/${q.slug}/"><small class="dim">${label}</small><h3 class="h3" style="font-size:19px;margin-top:6px">${esc(q.title)}</h3></a>` : '<span></span>';
    const s = sermonByNote[p.slug];
    const vars = {
      postTitle: esc(p.title), postTitleAttr: esc(p.title), category: esc(p.category || 'Blog'),
      seriesBadge: p.series ? `<span class="badge gold">${esc(p.series)}</span>` : '',
      author: esc(p.author || 'ACFM FUTA'), date: esc(p.date || ''), dateLabel: esc(fmtDate(p.date)), minutes: p.minutes,
      audioBtn: s ? `<button class="btn btn-sm btn-primary" data-play-audio="${esc(s.audio)}" data-title="${esc(s.title)}" data-sub="${esc(s.preacher)}"><svg><use href="#i-head"/></svg>Listen to the sermon</button>` : '',
      body: md(p.body), prevNext: card(prev, '← Previous') + card(next, 'Next →'),
    };
    const body = tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => k in vars ? String(vars[k]) : m);
    const urlPath = `/blog/${p.slug}/`;
    page({ meta: { title: `${p.title} — ACFM FUTA`, desc: (p.excerpt || p.title).slice(0, 158), nav: 'blog', ogType: 'article', image: p.cover || undefined, jsonld: [{ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title.slice(0, 110), description: p.excerpt || '', datePublished: p.date || undefined, author: { '@type': 'Organization', name: p.author || 'ACFM FUTA' }, publisher: { '@type': 'Organization', name: 'ACFM FUTA', logo: { '@type': 'ImageObject', url: `${SITE_URL}/assets/img/icon-512.png` } }, image: `${SITE_URL}${p.cover || '/assets/uploads/banners/sunday-service.webp'}`, mainEntityOfPage: `${SITE_URL}/blog/${p.slug}/`, articleSection: p.category || 'Blog' }] }, body, outPath: path.join(OUT, 'blog', p.slug, 'index.html'), urlPath });
    urls.push(urlPath);
  });

  // programme pages (one per programme) + building section
  const nowMs = Date.now();
  for (const p of programs) {
    const g = programmePage(p, { settings, siteUrl: SITE_URL });
    page({ meta: g.meta, body: g.body, outPath: path.join(OUT, 'programmes', p.slug, 'index.html'), urlPath: g.url });
    if (g.end > nowMs) urls.push(g.url);
  }
  if (excerpts.length) { const g = excerptsPage(excerpts, { siteUrl: SITE_URL }); page({ meta: g.meta, body: g.body, outPath: path.join(OUT, 'sermons', 'excerpts', 'index.html'), urlPath: g.url }); urls.push(g.url); }
  for (const g of buildingPages(building, { settings, siteUrl: SITE_URL })) {
    page({ meta: g.meta, body: g.body, outPath: path.join(OUT, ...g.url.split('/').filter(Boolean), 'index.html'), urlPath: g.url });
    urls.push(g.url);
  }

  // lighter stylesheet: strip comments and whitespace
  const cssp = path.join(OUT, 'assets', 'css', 'main.css');
  if (fs.existsSync(cssp)) write(cssp, read(cssp).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};])\s*/g, '$1').replace(/;}/g, '}'));

  // service worker version + sitemap + robots + CNAME
  const swp = path.join(OUT, 'sw.js'); if (fs.existsSync(swp)) write(swp, read(swp).replace(/__VERSION__/g, VERSION));
  write(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  write(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
  write(path.join(OUT, '.nojekyll'), '');
  console.log(`Built ${urls.length} pages · ${posts.length} posts · ${programs.length} programmes · ${sermons.length} sermons · ${videos.length} videos → _site (v${VERSION})`);
}

build().catch((e) => { console.error(e); process.exit(1); });
