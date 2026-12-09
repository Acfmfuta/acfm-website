/* Efzy — the ACFM FUTA church assistant.
   Runs entirely in the browser and answers from the site's own data (/data/*.json),
   so answers stay correct whenever the team updates content in /admin. No API keys, no tracking. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const A = () => window.acfm || {};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const AVATAR = '/assets/img/efzy-sm.webp';
const KEY = 'acfm-efzy';
const data = {};
const load = (n) => data[n] || (data[n] = fetch(`/data/${n}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));

const fmtDate = (t) => new Date(t).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Lagos' });
const fmtClock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Lagos' });
const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9₦\s']/g, ' ').split(/\s+/).filter(Boolean);
const STOP = new Set('programme programmes program programs event events service services year a an the is are am i you me my we our us to of in on at for and or what whats when where who how do does can please pls tell about any there this that it with be church acfm futa time times'.split(' '));
const link = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`;
const btn = (href, text, ext) => `<a class="efzy-link" href="${esc(href)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(text)} →</a>`;
const tel = (n) => 'tel:' + String(n || '').replace(/[^\d+]/g, '');

/* ---------------- answers ---------------- */
async function ctx() {
  const [site, programs, sermons, blog] = await Promise.all([load('site'), load('programs'), load('sermons'), load('blog')]);
  return { st: site?.settings || {}, ch: site?.church || {}, lib: site?.library || {}, b: site?.building || {}, programs: programs || [], sermons: sermons || [], blog: blog || [] };
}
const svcLine = (s) => {
  const n = A().nextOcc ? A().nextOcc(s) : null;
  const when = s.rule === 'weekly' || !s.nth ? `${DAYS[s.weekday]}s` : s.nth === -1 ? `Last ${DAYS[s.weekday]} of the month` : `${['', 'First', 'Second', 'Third', 'Fourth', 'Fifth'][s.nth]} ${DAYS[s.weekday]} of the month`;
  return `<li><b>${esc(s.name)}</b><br>${when} · ${A().fmtTime ? A().fmtTime(s.time) : s.time}${n ? `<br><small>Next: ${fmtDate(n.start)}</small>` : ''}</li>`;
};
const upcoming = (c) => c.programs.filter((p) => Date.parse(p.end || p.start) > Date.now()).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
const acct = (a) => `<div class="efzy-acct"><small>${esc(a.label || '')}</small><b>${esc(a.number)}</b><span>${esc(a.bank)} · ${esc(a.name)}</span><button type="button" data-efzy-copy="${esc(a.number)}">Copy</button></div>`;

const INTENTS = [
  { id: 'hello', k: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'good evening', 'howdy', 'shalom', 'sup'], a: () => `Hello, and welcome! 😊 I'm <b>Efzy</b>, the ACFM FUTA assistant. Ask me about service times, programmes, giving, our location, units or sermons.` },
  { id: 'thanks', k: ['thank', 'thanks', 'bless you', 'ok thanks', 'great'], a: () => `You're welcome! God bless you. Anything else I can help with?` },
  { id: 'who', k: ['who are you', 'your name', 'efzy', 'are you human', 'are you a bot', 'robot'], a: () => `I'm Efzy, the church's friendly assistant. I'm a bot, so for prayer, counselling or anything personal, please reach a real person on WhatsApp. I'll give you the link.` },
  { id: 'services', k: ['service', 'services', 'sunday', 'worship', 'bible study', 'tuesday', 'thursday', 'prayer meeting', 'midweek', 'what time', 'when is', 'schedule', 'meet'], a: (c) => {
      const w = (c.ch.services || []).filter((s) => s.rule === 'weekly' || (!s.nth && s.kind !== 'monthly'));
      return `Here are our weekly services:<ul>${w.map(svcLine).join('')}</ul>${btn('/services/', 'All service times and specials')}`; } },
  { id: 'specials', k: ['monthly', 'special', 'first sunday', 'thanksgiving', 'prayerfest', 'miracle overflow', 'festival of deliverance', 'businessmen', 'vigil', 'night'], a: (c) => {
      const m = (c.ch.services || []).filter((s) => s.nth);
      return `Our monthly specials:<ul>${m.map(svcLine).join('')}</ul>${btn('/services/', 'See the full calendar')}`; } },
  { id: 'food', k: ['food in the house', 'food', 'foodstuff', 'in kind', 'provisions'], a: (c) => {
      const f = c.st.foodInTheHouse || {};
      return `<b>${esc(f.title || 'Food in the House')}</b> · ${esc(f.when || 'Every fourth Sunday')}<br><br><b>In cash:</b> ${esc(f.cash || '')}<br><b>In kind:</b> ${esc(f.kind || '')}${btn('/give/#food-in-the-house', 'Food in the House')}`; } },
  { id: 'programmes', k: ['programme', 'programmes', 'program', 'programs', 'event', 'events', 'upcoming', 'conference', 'retreat', 'crusade', 'convention', 'tehillah', 'halleluyah', 'children programme', 'end of year', 'december'], a: (c, q = '') => {
      const u = upcoming(c);
      const one = u.find((p) => words(p.title).some((w) => w.length > 4 && !STOP.has(w) && q.includes(w)));
      if (one) return `<b>${esc(one.title)}</b>${one.theme ? ` · <i>${esc(one.theme)}</i>` : ''}<br><small>${fmtDate(one.start)}${one.hideTime ? '' : ' · ' + esc(one.timeLabel || fmtClock(one.start))}${one.venue ? '<br>📍 ' + esc(one.venue) : ''}</small><br><br>${esc(one.summary || '')}${btn('/programmes/' + one.slug + '/', 'Programme details')}`;
      if (!u.length) return `There are no upcoming programmes listed right now. Check back soon!${btn('/programmes/', 'Programmes page')}`;
      return `Here's what's coming up:<ul>${u.slice(0, 4).map((p) => `<li>${link(`/programmes/${p.slug}/`, p.title)}<br><small>${fmtDate(p.start)}${p.venue ? ' · ' + esc(p.venue) : ''}</small></li>`).join('')}</ul>${btn('/programmes/', 'All programmes')}`; } },
  { id: 'give', k: ['give', 'giving', 'offering', 'tithe', 'tithes', 'donate', 'donation', 'seed', 'account', 'account number', 'bank', 'transfer', 'pay', 'wema'], a: (c) => {
      const acc = (c.st.accounts || []).filter((a) => a.scope !== 'programme');
      return `You can give by bank transfer. Please state the purpose in your narration (OFFERING, TITHE, SEED OF FAITH…).${acc.slice(0, 2).map(acct).join('')}<small class="efzy-warn">⚠️ ACFM FUTA will never ask you to pay into any other account.</small>${btn('/give/', 'All ways to give')}`; } },
  { id: 'building', k: ['building', 'build', 'project', 'new church', 'auditorium project', 'construction'], a: (c) => {
      const pct = c.b.goal ? Math.round((c.b.raised / c.b.goal) * 1000) / 10 : 0;
      const ng = (c.st.accounts || []).find((a) => a.id === 'building-ngn');
      return `We're building a befitting house of worship! So far <b>${A().naira ? A().naira(c.b.raised) : c.b.raised}</b> has been raised of <b>${A().naira ? A().naira(c.b.goal) : c.b.goal}</b> (${pct}%).${ng ? acct(ng) : ''}${btn('/building/', 'See the plans and budget')}`; } },
  { id: 'partner', k: ['partner', 'partnership', 'sponsor', 'support the ministry'], a: (c) => `Thank you for wanting to partner with us! Please call or WhatsApp the church hotline and we'll talk you through it.${btn(tel(c.st.hotline || c.st.phone), 'Call ' + (c.st.hotline || c.st.phone))}${btn('/give/#partner', 'Partnership')}` },
  { id: 'requests', k: ['need', 'needs', 'chairs', 'tv', 'tvs', 'camera', 'cameras', 'lens', 'headset', 'comms', 'equipment'], a: (c) => `The church currently needs:<ul>${(c.st.specialRequests || []).map((r) => `<li><b>${esc(r.title)}</b>${r.narration ? ` <small>(narration: ${esc(r.narration)})</small>` : ''}</li>`).join('')}</ul>${btn('/give/#requests', 'Key into a need')}` },
  { id: 'location', k: ['where', 'location', 'address', 'direction', 'directions', 'map', 'located', 'find you', 'get there', 'southgate'], a: (c) => `📍 ${esc(c.st.address || '')}${btn('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(c.st.mapQuery || c.st.address || 'ACFM FUTA'), 'Open in Google Maps', true)}${btn('/contact/', 'Contact page')}` },
  { id: 'contact', k: ['contact', 'phone', 'call', 'number', 'whatsapp', 'email', 'reach', 'talk to someone', 'speak to', 'hotline'], a: (c) => `You can reach us here:<ul><li>📞 ${link(tel(c.st.hotline || c.st.phone), c.st.hotline || c.st.phone)}</li><li>💬 ${link('https://wa.me/' + c.st.whatsapp, 'WhatsApp')}</li><li>✉️ ${link('mailto:' + c.st.email, c.st.email)}</li></ul>${btn('/contact/', 'Send us a message')}` },
  { id: 'prayer', k: ['prayer request', 'pray for me', 'counsel', 'counselling', 'counseling', 'help me', 'sick', 'problem', 'testimony'], a: (c) => `We would love to pray with you. 🙏 Please send your request through our contact form or on WhatsApp, and a minister will reach out.${btn('/contact/', 'Send a prayer request')}${btn('https://wa.me/' + c.st.whatsapp, 'WhatsApp a minister', true)}` },
  { id: 'live', k: ['live', 'stream', 'livestream', 'watch', 'online', 'youtube', 'facebook live'], a: () => `Every service streams live on our YouTube channel and right on our website.${btn('/live/', 'Watch live')}` },
  { id: 'excerpts', k: ['excerpt', 'excerpts', 'graphic', 'graphics', 'quote', 'quotes'], a: () => `Our sermon excerpts are short graphics with the key points from each message.${btn('/sermons/excerpts/', 'See sermon excerpts')}` },
  { id: 'units', k: ['unit', 'units', 'join', 'serve', 'volunteer', 'worker', 'workforce', 'choir', 'media', 'technical', 'ushering', 'usher', 'sanitation', 'welfare', 'prayer band'], a: (c, q) => {
      const u = (c.ch.units || []).find((x) => q.includes(x.name.toLowerCase().replace(' unit', '')) || q.includes(x.id.replace('-', ' ')));
      if (u) return `<b>${esc(u.name)}</b>: ${esc(u.description || u.tagline || '')}${btn('/units/#' + u.id, 'Join the ' + u.name)}`;
      return `You can serve God in any of our units:<ul>${(c.ch.units || []).map((x) => `<li>${link('/units/#' + x.id, x.name)}</li>`).join('')}</ul>${btn('/units/', 'Find your place')}`; } },
  { id: 'depts', k: ['children', 'kids', 'child', 'teen', 'teens', 'teenagers', 'youth', 'young', 'students', 'department', 'departments'], a: (c) => `Our departments:<ul>${(c.ch.departments || []).map((d) => `<li><b>${esc(d.name)}</b> <small>(${esc(d.ages || '')})</small><br>${esc(d.description || '')}</li>`).join('')}</ul>${btn('/units/#departments', 'Departments')}` },
  { id: 'library', k: ['library', 'book', 'books', 'borrow', 'librarian', 'read'], a: (c) => `Our library lends books in person. See ${esc(c.lib.librarian || 'our librarian')} at any service to borrow a book.${btn('/units/#library', 'How to borrow')}` },
  { id: 'leaders', k: ['pastor', 'pastors', 'leader', 'leaders', 'leadership', 'shepherd', 'minister', 'ogbeye', 'resident pastor'], a: (c) => `Our leadership:<ul>${(c.ch.leaders || []).slice(0, 6).map((l) => `<li><b>${esc(l.name)}</b><br><small>${esc(l.role || '')}</small></li>`).join('')}</ul>${btn('/about/#leadership', 'Meet our leaders')}` },
  { id: 'visit', k: ['new', 'first time', 'visit', 'visitor', 'newcomer', 'dress', 'what to expect', 'plan my visit'], a: (c) => {
      const sun = (c.ch.services || []).find((s) => s.weekday === 0 && (s.rule === 'weekly' || !s.nth));
      return `We'd love to have you! 🎉 ${sun ? `Our Sunday service starts at <b>${A().fmtTime ? A().fmtTime(sun.time) : sun.time}</b>. ` : ''}Come as you are. Our ushers will welcome you at the door.<br><small>📍 ${esc(c.st.address || '')}</small>${btn('/services/', 'Plan your visit')}` } },
  { id: 'scam', k: ['scam', 'fraud', 'fake', 'someone asked me to pay'], a: (c) => `⚠️ ${esc(c.st.antiScam || 'ACFM FUTA will never ask you to pay into any account not listed on our Give page.')}${btn('/give/', 'Official accounts')}` },
  { id: 'about', k: ['about', 'believe', 'beliefs', 'history', 'vision', 'mission', 'denomination', 'acfm'], a: (c) => `${esc(c.st.churchName || 'All Christian Fellowship Ministry')}, ${esc(c.st.assembly || 'FUTA Assembly')}. ${esc(c.st.tagline || '')}${btn('/about/', 'About us')}` },
  { id: 'social', k: ['instagram', 'tiktok', 'telegram', 'social', 'socials', 'follow'], a: (c) => `Follow us:<ul>${Object.entries(c.st.socials || {}).filter(([, v]) => v).map(([k, v]) => `<li>${link(v, k[0].toUpperCase() + k.slice(1))}</li>`).join('')}</ul>` },
];

function score(q, intent) {
  let s = 0;
  for (const k of intent.k) {
    if (k.includes(' ')) { if (q.includes(k)) s += 3; }
    else if (new RegExp(`\\b${k}`).test(q)) s += k.length > 3 ? 2 : 1.5;
  }
  return s;
}

async function searchContent(c, q) {
  const terms = words(q).filter((w) => !STOP.has(w) && w.length > 2);
  if (!terms.length) return '';
  const hit = (t) => terms.reduce((n, w) => n + (String(t).toLowerCase().includes(w) ? 1 : 0), 0);
  const ser = c.sermons.map((s) => [hit(`${s.title} ${s.preacher} ${s.series}`), s]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 3);
  const posts = c.blog.map((p) => [hit(`${p.title} ${p.series} ${p.category} ${p.excerpt}`), p]).filter(([n]) => n).sort((a, b) => b[0] - a[0]).slice(0, 3);
  const prog = c.programs.map((p) => [hit(`${p.title} ${p.theme || ''} ${p.summary || ''}`), p]).filter(([n, p]) => n && Date.parse(p.end || p.start) > Date.now()).slice(0, 2);
  if (!ser.length && !posts.length && !prog.length) return '';
  let h = 'Here is what I found on our site:';
  if (prog.length) h += `<p><b>Programmes</b></p><ul>${prog.map(([, p]) => `<li>${link('/programmes/' + p.slug + '/', p.title)}</li>`).join('')}</ul>`;
  if (ser.length) h += `<p><b>Sermons</b></p><ul>${ser.map(([, s]) => `<li>${link('/sermons/?q=' + encodeURIComponent(s.title), s.title)}${s.preacher ? ` <small>· ${esc(s.preacher)}</small>` : ''}</li>`).join('')}</ul>`;
  if (posts.length) h += `<p><b>Study notes</b></p><ul>${posts.map(([, p]) => `<li>${link('/blog/' + p.slug + '/', p.title)}</li>`).join('')}</ul>`;
  return h;
}

async function answer(text) {
  const c = await ctx();
  const q = ' ' + text.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9₦'\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
  if (/\b(sermon|sermons|message|messages|preach|preached|teaching|topic|study notes|blog)\b/.test(q)) {
    const r = await searchContent(c, q.replace(/\b(sermon|sermons|message|messages|on|about|preach|preached|teaching|topic|study|notes|blog)\b/g, ' '));
    return r || `You can listen to and watch all our messages, and filter them by preacher or topic.${btn('/sermons/', 'Browse sermons')}${btn('/blog/', 'Read study notes')}`;
  }
  // a programme named in the question wins over generic words like "when is"
  if (upcoming(c).some((p) => words(p.title).some((w) => w.length > 4 && !STOP.has(w) && q.includes(w)))) return INTENTS.find((i) => i.id === 'programmes').a(c, q);
  const ranked = INTENTS.map((i) => [score(q, i), i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
  if (ranked.length) return ranked[0][1].a(c, q);
  const r = await searchContent(c, q);
  if (r) return r;
  return `I'm not sure about that one yet. 🙈 A real person from the church can help you on WhatsApp.${btn('https://wa.me/' + (c.st.whatsapp || ''), 'Chat with the church on WhatsApp', true)}`;
}

/* ---------------- UI ---------------- */
const QUICK = ['Service times', 'Upcoming programmes', 'How do I give?', 'Where are you located?', 'Join a unit', 'Prayer request'];
let box, log, input, opened = false;
const save = () => { try { sessionStorage.setItem(KEY, log.innerHTML); } catch (e) {} };

function bubble(html, who = 'bot') {
  const el = document.createElement('div');
  el.className = `efzy-msg ${who}`;
  el.innerHTML = who === 'bot' ? `<img src="${AVATAR}" alt="" width="28" height="28"><div class="efzy-b">${html}</div>` : `<div class="efzy-b">${esc(html)}</div>`;
  log.appendChild(el); log.scrollTop = log.scrollHeight; save();
  return el;
}

async function ask(text) {
  text = String(text || '').trim(); if (!text) return;
  bubble(text, 'me'); input.value = '';
  const t = bubble('<span class="efzy-typing"><i></i><i></i><i></i></span>');
  const [html] = await Promise.all([answer(text).catch(() => 'Sorry, something went wrong. Please try again.'), new Promise((r) => setTimeout(r, 550))]);
  $('.efzy-b', t).innerHTML = html; log.scrollTop = log.scrollHeight; save();
}

function build() {
  const root = document.createElement('div');
  root.className = 'efzy';
  root.innerHTML = `
  <div class="efzy-hint" hidden><button type="button" class="efzy-hint-x" aria-label="Dismiss">×</button><b>Ask Efzy anything today</b><span>Service times, giving, programmes…</span></div>
  <button type="button" class="efzy-fab" aria-label="Chat with Efzy, the church assistant" aria-expanded="false" aria-controls="efzy-panel">
    <img src="${AVATAR}" alt="" width="60" height="60"><span class="efzy-dot" aria-hidden="true"></span>
  </button>
  <section class="efzy-panel" id="efzy-panel" role="dialog" aria-label="Chat with Efzy" hidden>
    <header class="efzy-head"><img src="/assets/img/efzy.webp" alt="" width="44" height="44"><div><b>Efzy</b><small><span class="efzy-on"></span>ACFM FUTA assistant</small></div><button type="button" class="efzy-x" aria-label="Close chat">×</button></header>
    <div class="efzy-log" aria-live="polite"></div>
    <div class="efzy-quick">${QUICK.map((q) => `<button type="button" class="chip">${q}</button>`).join('')}</div>
    <form class="efzy-form"><label class="sr-only" for="efzy-in">Ask Efzy</label><input id="efzy-in" autocomplete="off" placeholder="Ask Efzy anything…" maxlength="300"><button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10l12 2-12 2z"/></svg></button></form>
  </section>`;
  document.body.appendChild(root);
  box = root; log = $('.efzy-log', root); input = $('#efzy-in', root);
  const fab = $('.efzy-fab', root), panel = $('.efzy-panel', root), hint = $('.efzy-hint', root);
  let saved = ''; try { saved = sessionStorage.getItem(KEY) || ''; } catch (e) {}
  const toggle = (on = !opened) => {
    opened = on; panel.hidden = !on; root.classList.toggle('open', on); fab.setAttribute('aria-expanded', on); hint.hidden = true;
    try { localStorage.setItem(KEY + '-hint', '1'); } catch (e) {}
    if (on) {
      if (!log.children.length) { if (saved) { log.innerHTML = saved; log.scrollTop = log.scrollHeight; } else bubble(`Hi, I'm <b>Efzy</b> 👋 the ACFM FUTA assistant.<br>Ask me anything about our services, programmes, giving, units or sermons. Or tap a question below.`); }
      setTimeout(() => input.focus({ preventScroll: true }), 60);
    } else fab.focus({ preventScroll: true });
  };
  fab.addEventListener('click', () => toggle());
  $('.efzy-x', root).addEventListener('click', () => toggle(false));
  $('.efzy-hint-x', root).addEventListener('click', (e) => { e.stopPropagation(); hint.hidden = true; try { localStorage.setItem(KEY + '-hint', '1'); } catch (er) {} });
  hint.addEventListener('click', () => toggle(true));
  $('.efzy-quick', root).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) ask(b.textContent); });
  $('.efzy-form', root).addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && opened) toggle(false); });
  log.addEventListener('click', (e) => {
    const c = e.target.closest('[data-efzy-copy]');
    if (c) { navigator.clipboard?.writeText(c.dataset.efzyCopy); c.textContent = 'Copied ✓'; setTimeout(() => (c.textContent = 'Copy'), 1600); }
  });
  let seen = ''; try { seen = localStorage.getItem(KEY + '-hint'); } catch (e) {}
  if (!seen) setTimeout(() => { if (!opened) hint.hidden = false; }, 5000);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
