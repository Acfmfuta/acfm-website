/* ACFM FUTA — site runtime */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = (n, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Google Apps Script web app (forms-backend/Code.gs). Paste its /exec URL here; empty = use FormSubmit.
const SHEET_ENDPOINT = 'https://script.google.com/macros/s/AKfycby9EbCSACviz8SkVMBidyv-d_2nT7QcUYM8mrbW85m4KUvBl3DoTHlR91_QWl9HH6IFpA/exec';
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/acfmfuta@gmail.com';
const cache = {};
const getJSON = (n) => cache[n] || (cache[n] = fetch(`/data/${n}.json`, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null));

/* ---------------- time (Africa/Lagos = UTC+1, no DST) ---------------- */
const OFF = 3600e3;
const lagos = (ts = Date.now()) => { const d = new Date(ts + OFF); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: d.getUTCDay(), h: d.getUTCHours(), mi: d.getUTCMinutes() }; };
const ts = (y, m, d, h = 0, mi = 0) => Date.UTC(y, m, d, h, mi) - OFF;
const parseLocal = (s) => { if (!s) return NaN; const m = String(s).match(/(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/); return m ? ts(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : NaN; };
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORD = { 1: 'First', 2: 'Second', 3: 'Third', 4: 'Fourth', '-1': 'Last' };
const fmtTime = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); const p = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}${m ? ':' + String(m).padStart(2, '0') : ''} ${p}`; };
const fmtDay = (t) => { const p = lagos(t); return `${DAYS[p.wd].slice(0, 3)}, ${p.d} ${MONTHS[p.m].slice(0, 3)}`; };
const fmtDateLong = (t) => { const p = lagos(t); return `${DAYS[p.wd]}, ${p.d} ${MONTHS[p.m]} ${p.y}`; };
const fmtClock = (t) => { const p = lagos(t); return fmtTime(`${p.h}:${p.mi}`); };
function nthWeekday(y, m, wd, nth) {
  if (nth > 0) { const first = new Date(Date.UTC(y, m, 1)).getUTCDay(); const d = 1 + ((wd - first + 7) % 7) + (nth - 1) * 7; return d <= new Date(Date.UTC(y, m + 1, 0)).getUTCDate() ? d : null; }
  const lastD = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); const lastWd = new Date(Date.UTC(y, m, lastD)).getUTCDay(); return lastD - ((lastWd - wd + 7) % 7);
}
function nextOcc(s, now = Date.now()) {
  if (s.rule === 'announced') return null;
  const [hh, mm] = s.time.split(':').map(Number), dur = (s.durationMins || 120) * 60e3, p = lagos(now);
  if (s.rule === 'weekly') {
    for (let i = 0; i < 8; i++) { const base = new Date(Date.UTC(p.y, p.m, p.d + i)); if (base.getUTCDay() !== s.weekday) continue; const st = ts(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate(), hh, mm); if (st + dur > now) return { start: st, end: st + dur }; }
  } else {
    for (let i = 0; i < 3; i++) { const y = p.y + Math.floor((p.m + i) / 12), m = (p.m + i) % 12; const d = nthWeekday(y, m, s.weekday, s.nth); if (!d) continue; const st = ts(y, m, d, hh, mm); if (st + dur > now) return { start: st, end: st + dur }; }
  }
  return null;
}
const ruleText = (s) => s.rule === 'weekly' ? `Every ${DAYS[s.weekday]}` : s.rule === 'monthly' ? `${ORD[s.nth]} ${DAYS[s.weekday]} of every month` : 'Date announced';
const until = (t) => { const d = Math.max(0, t - Date.now()); return { d: Math.floor(d / 864e5), h: Math.floor(d / 36e5) % 24, m: Math.floor(d / 6e4) % 60, s: Math.floor(d / 1e3) % 60, total: d }; };
const relative = (t) => { const u = until(t); if (u.total <= 0) return 'Happening now'; if (u.d >= 2) return `in ${u.d} days`; if (u.d === 1) return `in 1 day ${u.h}h`; if (u.h >= 1) return `in ${u.h}h ${u.m}m`; return `in ${u.m} min`; };

/* ---------------- ui helpers ---------------- */
let toastT;
function toast(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
async function copy(text) { try { await navigator.clipboard.writeText(text); return true; } catch { const a = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }
const naira = (n, cur = 'NGN') => new Intl.NumberFormat('en-NG', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(n || 0);
const PALETTE = [['rgba(43,179,243,.55)', 'rgba(123,97,255,.5)'], ['rgba(246,185,59,.5)', 'rgba(255,93,122,.45)'], ['rgba(54,224,165,.45)', 'rgba(43,179,243,.5)'], ['rgba(123,97,255,.55)', 'rgba(255,93,122,.4)'], ['rgba(255,93,122,.45)', 'rgba(246,185,59,.4)'], ['rgba(43,179,243,.5)', 'rgba(54,224,165,.4)']];
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const pal = (s) => PALETTE[hash(s) % PALETTE.length];
const durFmt = (s) => { if (!s) return ''; const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}h ${m}m` : `${m} min`; };
const clock = (s) => { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

/* modal */
const modal = $('#modal'); let lastFocus, onModalClose;
function openModal(html, { wide = true, onClose } = {}) {
  lastFocus = document.activeElement; onModalClose = onClose;
  $('[data-modal-body]', modal).innerHTML = html; $('.modal-inner', modal).style.width = wide ? '' : 'min(560px,100%)';
  modal.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(() => $('.modal-close', modal).focus(), 50);
}
function closeModal() { modal.classList.remove('open'); document.body.style.overflow = ''; setTimeout(() => { $('[data-modal-body]', modal).innerHTML = ''; }, 350); onModalClose && onModalClose(); onModalClose = null; lastFocus && lastFocus.focus(); }
modal && modal.addEventListener('click', (e) => { if (e.target === modal || e.target.closest('[data-close]')) closeModal(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && modal?.classList.contains('open')) closeModal(); });

/* ---------------- calendar reminders ---------------- */
const icsDate = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
function rrule(s) { if (!s || s.rule === 'announced') return ''; return s.rule === 'weekly' ? `FREQ=WEEKLY;BYDAY=${BYDAY[s.weekday]}` : `FREQ=MONTHLY;BYDAY=${s.nth}${BYDAY[s.weekday]}`; }
function remind({ title, start, end, location, details, rule }) {
  const loc = location || 'ACFM Auditorium, FUTA Southgate, Akure';
  const g = new URL('https://calendar.google.com/calendar/render');
  g.searchParams.set('action', 'TEMPLATE'); g.searchParams.set('text', title); g.searchParams.set('dates', `${icsDate(start)}/${icsDate(end)}`);
  g.searchParams.set('details', (details || '') + '\n\nACFM FUTA · https://acfmfuta.org'); g.searchParams.set('location', loc); if (rule) g.searchParams.set('recur', 'RRULE:' + rule);
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ACFM FUTA//EN', 'BEGIN:VEVENT', `UID:${hash(title + start)}@acfmfuta.org`, `DTSTAMP:${icsDate(Date.now())}`, `DTSTART:${icsDate(start)}`, `DTEND:${icsDate(end)}`, rule ? `RRULE:${rule}` : '', `SUMMARY:${title}`, `LOCATION:${loc.replace(/,/g, '\\,')}`, `DESCRIPTION:${(details || '').replace(/\n/g, '\\n').replace(/,/g, '\\,')}`, 'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
  const href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  openModal(`<div class="dialog stack" style="--s:16px"><span class="badge">${icon('bell')}Reminder</span><h2 class="h3">${esc(title)}</h2><p class="muted">${fmtDateLong(start)} · ${fmtClock(start)}${rule ? ' · repeats' : ''}<br>We'll add alerts 1 day and 1 hour before.</p><div class="grid" style="gap:10px"><a class="btn btn-primary" target="_blank" rel="noopener" href="${g}">${icon('cal')}Add to Google Calendar</a><a class="btn" href="${href}" download="${title.replace(/[^\w]+/g, '-').toLowerCase()}.ics">${icon('download')}Apple / Outlook (.ics)</a></div></div>`, { wide: false });
}

/* ---------------- header / nav / pwa ---------------- */
function chrome() {
  const header = $('.site-header'); let lastY = 0;
  const onScroll = () => { const y = scrollY; header.classList.toggle('scrolled', y > 20); header.classList.toggle('hide', y > 400 && y > lastY && !document.body.classList.contains('menu-open')); lastY = y; };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const btn = $('.menu-btn');
  btn?.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); btn.setAttribute('aria-expanded', o); btn.setAttribute('aria-label', o ? 'Close menu' : 'Open menu'); });
  $$('.mobile-menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  $$('[data-year]').forEach(e => e.textContent = new Date().getFullYear());
  // install prompt
  let deferred; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; $$('[data-install]').forEach(b => b.classList.add('show')); });
  $$('[data-install]').forEach(b => b.addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $$('[data-install]').forEach(x => x.classList.remove('show')); }));
  if ('serviceWorker' in navigator && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') navigator.serviceWorker.register('/sw.js').catch(() => { });
  // reading progress
  const bar = $('[data-reading-bar]'), art = $('[data-article]');
  if (bar && art) addEventListener('scroll', () => { const r = art.getBoundingClientRect(); const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); bar.style.transform = `scaleX(${p})`; }, { passive: true });
  // share
  document.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-share]'); if (!s) return;
    const data = { title: s.dataset.title || document.title, url: s.dataset.url || location.href };
    if (navigator.share) { try { await navigator.share(data); } catch { } } else { await copy(data.url); toast('Link copied'); }
  });
}

/* ---------------- motion ---------------- */
function motion() {
  $$('.split-words').forEach(el => { if (el.dataset.split) return; el.dataset.split = 1; let i = 0;
    const words = (node) => [...node.childNodes].map(c => c.nodeType === 3 ? c.textContent.split(/(\s+)/).map(w => w.trim() ? `<span class="w" style="--i:${i++}">${esc(w)}</span>` : w).join('') : c.nodeType === 1 ? (c.tagName === 'BR' ? '<br>' : `<${c.tagName.toLowerCase()}${c.className ? ` class="${c.className}"` : ''}>${words(c)}</${c.tagName.toLowerCase()}>`) : '').join('');
    el.innerHTML = words(el).trim(); });
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const watch = () => $$('.reveal:not(.in),.reveal-scale:not(.in),.split-words:not(.in)').forEach(el => io.observe(el));
  watch(); motion.watch = watch;
  if (matchMedia('(hover:hover)').matches) document.addEventListener('pointermove', (e) => { const c = e.target.closest?.('.spot'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--x', `${e.clientX - r.left}px`); c.style.setProperty('--y', `${e.clientY - r.top}px`); }, { passive: true });
}
const stagger = (root) => { $$(':scope > *', root).forEach((el, i) => { el.classList.add('reveal'); el.style.setProperty('--i', i % 6); }); motion.watch && motion.watch(); };

/* ---------------- globe (hero) ---------------- */
function globe() {
  const c = $('#globe'); if (!c) return;
  const ctx = c.getContext('2d'); let W, H, R, dpr, raf, rot = 0, visible = true;
  const pts = []; const N = 900;
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = Math.PI * (3 - Math.sqrt(5)) * i; pts.push([Math.cos(th) * r, y, Math.sin(th) * r]); }
  const arcs = Array.from({ length: 7 }, () => { const a = pts[(Math.random() * N) | 0], b = pts[(Math.random() * N) | 0]; return { a, b, t: Math.random(), sp: .002 + Math.random() * .003 }; });
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = c.getBoundingClientRect(); W = c.width = r.width * dpr; H = c.height = r.height * dpr; R = Math.min(W, H) * .36; };
  size(); addEventListener('resize', size);
  const proj = ([x, y, z], tilt = .32) => { const cr = Math.cos(rot), sr = Math.sin(rot); let X = x * cr - z * sr, Z = x * sr + z * cr; const ct = Math.cos(tilt), st = Math.sin(tilt); const Y = y * ct - Z * st; Z = y * st + Z * ct; return [W / 2 + X * R, H / 2 + Y * R, Z]; };
  const slerp = (a, b, t) => { const d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) || 1e-6, s = Math.sin(d); const k1 = Math.sin((1 - t) * d) / s, k2 = Math.sin(t * d) / s; const p = [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2]; const lift = 1 + Math.sin(Math.PI * t) * .25; return p.map(v => v * lift); };
  function frame() {
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W / 2, H / 2, R * .2, W / 2, H / 2, R * 1.6); g.addColorStop(0, 'rgba(43,179,243,.22)'); g.addColorStop(.55, 'rgba(43,179,243,.05)'); g.addColorStop(1, 'rgba(43,179,243,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(127,214,255,.18)'; ctx.lineWidth = dpr; ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(127,214,255,.08)'; ctx.beginPath(); ctx.ellipse(W / 2, H / 2, R * 1.35, R * .38, -.3, 0, Math.PI * 2); ctx.stroke();
    for (const p of pts) { const [x, y, z] = proj(p); if (z < -.15) continue; const a = (z + .15) / 1.15; ctx.fillStyle = `rgba(${z > .55 ? '210,240,255' : '90,200,255'},${Math.min(1, a * 1.1)})`; const s = (z > .55 ? 2.2 : 1.6) * dpr; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
    for (const arc of arcs) {
      arc.t += arc.sp; if (arc.t > 1.4) { arc.t = 0; arc.a = pts[(Math.random() * N) | 0]; arc.b = pts[(Math.random() * N) | 0]; }
      ctx.beginPath(); let started = false; const head = Math.min(1, arc.t), tail = Math.max(0, arc.t - .45);
      for (let t = tail; t <= head; t += .02) { const [x, y, z] = proj(slerp(arc.a, arc.b, t)); if (z < -.1) { started = false; continue; } started ? ctx.lineTo(x, y) : (ctx.moveTo(x, y), started = true); }
      ctx.strokeStyle = 'rgba(246,185,59,.75)'; ctx.lineWidth = 1.4 * dpr; ctx.shadowColor = 'rgba(246,185,59,.9)'; ctx.shadowBlur = 8 * dpr; ctx.stroke(); ctx.shadowBlur = 0;
      if (arc.t <= 1) { const [x, y, z] = proj(slerp(arc.a, arc.b, head)); if (z > -.1) { ctx.fillStyle = '#ffe3a1'; ctx.beginPath(); ctx.arc(x, y, 2.2 * dpr, 0, 7); ctx.fill(); } }
    }
    rot += .0022; if (visible && !reduced) raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) frame(); }).observe(c);
  frame();
}

/* ---------------- renderers ---------------- */
function svcCard(s, now) {
  const n = nextOcc(s, now); const live = n && now >= n.start && now < n.end;
  return `<article class="card spot card-body svc">
    <div class="row" style="justify-content:space-between"><span class="day">${DAYS[s.weekday]}s</span>${live ? `<span class="badge live"><span class="dot pulse"></span>On now</span>` : ''}</div>
    <div class="when" style="margin:18px 0 10px">${fmtTime(s.time)}</div>
    <h3 class="h3">${esc(s.name)}</h3>
    <p class="muted" style="margin:10px 0 0">${esc(s.summary || '')}</p>
    <div class="foot"><span class="count" data-count="${n ? n.start : ''}">${n ? (live ? 'Happening now' : `Next: ${fmtDay(n.start)} · ${relative(n.start)}`) : ''}</span>
    <button class="btn btn-sm" data-remind="${esc(s.id)}">${icon('bell')}Remind me</button></div></article>`;
}
function specialRow(s, now) {
  const n = nextOcc(s, now);
  const when = s.rule === 'announced' ? `${fmtTime(s.time)} · date announced` : `${ruleText(s)} · ${fmtTime(s.time)}`;
  return `<article class="special">
    <img src="${esc(s.image)}" alt="" loading="lazy">
    <div><h3>${esc(s.name)}</h3><div class="meta">${esc(when)}</div><p class="muted" style="margin:6px 0 0;font-size:14px">${esc(s.summary || '')}</p>${n ? `<div class="count" style="margin-top:8px;color:var(--sky-2)">Next: ${fmtDateLong(n.start)} · ${relative(n.start)}</div>` : ''}</div>
    <div class="act">${n ? `<button class="btn btn-sm" data-remind="${esc(s.id)}">${icon('bell')}Remind me</button>` : `<a class="btn btn-sm" href="/programmes/">See dates</a>`}</div></article>`;
}
function bindRemind(root, services) {
  root.addEventListener('click', (e) => { const b = e.target.closest('[data-remind]'); if (!b) return; const s = services.find(x => x.id === b.dataset.remind); const n = s && nextOcc(s); if (!n) return; remind({ title: `${s.name} — ACFM FUTA`, start: n.start, end: n.end, details: s.summary, rule: rrule(s) }); });
}

function progCard(p, settings) {
  const start = parseLocal(p.start), end = parseLocal(p.end) || start + 864e5;
  const multi = lagos(start).d !== lagos(end).d || end - start > 864e5;
  const dateLabel = multi ? `${fmtDay(start)} – ${fmtDateLong(end)}` : fmtDateLong(start);
  const acct = p.donation?.enabled && (settings.accounts || []).find(a => a.id === p.donation.accountId);
  const pct = p.donation?.goal ? Math.min(100, Math.round((p.donation.raised || 0) / p.donation.goal * 100)) : 0;
  const art = p.banner ? `<a href="/programmes/${esc(p.slug)}/" aria-label="${esc(p.title)}"><img class="fit" src="${esc(p.banner)}" alt="${esc(p.title)} banner" loading="lazy"><img class="fit-bg" src="${esc(p.banner)}" alt="" aria-hidden="true"></a>` : `<div class="prog-art"><canvas class="confetti" data-confetti></canvas><div class="stack" style="--s:12px;position:relative"><span class="badge gold">${esc(fmtDay(start))}</span><h3>${esc(p.title)}</h3><p class="muted">${esc(p.venue || '')}</p></div></div>`;
  return `<article class="card prog spot" id="${esc(p.slug)}">
    <div class="media">${art}</div>
    <div class="card-body">
      <div class="row">${now() >= start ? '<span class="badge live"><span class="dot pulse"></span>Happening now</span>' : `<span class="badge">${relative(start)}</span>`}${p.theme ? `<span class="badge gold">${esc(p.theme)}</span>` : ''}</div>
      <h3 class="h2" style="font-size:clamp(26px,3vw,38px)"><a href="/programmes/${esc(p.slug)}/">${esc(p.title)}</a></h3>
      <p class="muted" style="margin:0">${esc(p.summary || '')}</p>
      <div class="meta-list"><div>${icon('cal')}<span>${esc(dateLabel)}</span></div>${p.hideTime ? '' : `<div>${icon('clock')}<span>${esc(p.timeLabel || fmtClock(start))}</span></div>`}<div>${icon('pin')}<span>${esc(p.venue || '')}</span></div></div>
      ${now() < start ? `<div class="countdown" data-countdown="${start}"></div>` : ''}
      ${acct ? `<div class="stack" style="--s:6px"><div class="progress"><i data-pct="${pct}"></i></div><div class="goal"><span>${p.donation.raised ? naira(p.donation.raised) + ' raised' : 'Be the first to give'}</span><span class="muted">Goal ${naira(p.donation.goal)}</span></div></div>` : ''}
      <div class="row">
        <button class="btn btn-sm" data-prog-remind="${esc(p.slug)}">${icon('bell')}Remind me</button>
        ${acct ? `<a class="btn btn-sm btn-gold" href="/programmes/${esc(p.slug)}/#give">${icon('heart')}Donate</a>` : ''}
        <a class="btn btn-sm btn-ghost" href="/programmes/${esc(p.slug)}/">Details${icon('arrow')}</a>
        <button class="btn btn-sm btn-ghost btn-icon" data-share data-title="${esc(p.title)}" data-url="${location.origin}/programmes/${esc(p.slug)}/" aria-label="Share">${icon('share')}</button>
      </div>
    </div></article>`;
}
const now = () => Date.now();
const activePrograms = (list) => (list || []).filter(p => (parseLocal(p.end) || parseLocal(p.start) + 864e5) > now());

function acctCard(a) {
  const gold = a.id.startsWith('building');
  return `<article class="acct ${gold ? 'gold' : ''} reveal">
    <div class="bank"><span class="badge ${gold ? 'gold' : ''}">${esc(a.label)}</span><span class="chipset" aria-hidden="true"></span></div>
    <div><small class="muted">${esc(a.bank)} · ${esc(a.currency)}</small><button class="num" data-copy="${esc(a.number)}" aria-label="Copy account number ${esc(a.number)}">${esc(a.number.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3'))}</button></div>
    <div style="font:600 15px var(--f-display)">${esc(a.name)}</div>
    <p class="muted" style="margin:0;font-size:14px">${esc(a.note || '')}</p>
    <div class="row" style="margin-top:auto"><button class="btn btn-sm copy-btn" data-copy="${esc(a.number)}">${icon('copy')}Copy number</button>${a.banner ? `<a class="btn btn-sm btn-ghost" href="${esc(a.banner)}" download>${icon('download')}Save card</a>` : ''}</div>
  </article>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  if (await copy(b.dataset.copy)) { toast(`Copied ${b.dataset.copy}`); if (b.classList.contains('copy-btn')) { b.dataset.copied = 'true'; b.innerHTML = `${icon('check')}Copied`; setTimeout(() => { b.dataset.copied = ''; b.innerHTML = `${icon('copy')}Copy number`; }, 2200); } }
});

/* sermons */
function unify(sermons = [], videos = []) {
  const a = sermons.map(s => ({ kind: 'audio', key: 'a-' + s.slug, title: s.title, preacher: s.preacher || 'ACFM FUTA', series: s.series || '', date: s.date || '', cover: s.cover, audio: s.audio, youtube: s.youtube, dur: s.durationSecs, notes: s.notes }));
  const seen = new Set();
  const v = videos.filter(x => { const k = x.title.trim().toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
    .map(x => ({ kind: 'video', key: 'v-' + x.id, id: x.id, title: x.title.replace(/\s*\|\|\s*/g, ' · '), preacher: 'ACFM FUTA', series: x.category, date: (x.date || '').slice(0, 10), cover: `https://i.ytimg.com/vi/${x.id}/hqdefault.jpg` }));
  return [...v, ...a];
}
function sermonCard(s) {
  const [c1, c2] = pal(s.title);
  const wave = Array.from({ length: 28 }, (_, i) => `<i style="--h:${20 + Math.abs(Math.sin(hash(s.title) + i * 1.7)) * 80}"></i>`).join('');
  const media = s.kind === 'video' || s.cover ? `<img src="${esc(s.cover)}" alt="" loading="lazy">` : `<div class="audio-art" style="--c1:${c1};--c2:${c2}"><div class="wave">${wave}</div><b>${esc(s.title)}</b></div>`;
  const attrs = s.kind === 'video' ? `data-video="${esc(s.id)}"` : `data-play-audio="${esc(s.audio)}" data-sub="${esc(s.preacher)}"`;
  return `<article class="card hover sermon spot">
    <button class="media" ${attrs} data-title="${esc(s.title)}" aria-label="${s.kind === 'video' ? 'Watch' : 'Listen to'} ${esc(s.title)}" style="width:100%;display:block">
      ${media}<span class="badge type ${s.kind === 'video' ? 'live' : ''}">${icon(s.kind === 'video' ? 'video' : 'head')}${s.kind === 'video' ? 'Video' : 'Audio'}</span>${s.dur ? `<span class="dur">${durFmt(s.dur)}</span>` : ''}
      <span class="play"><span>${icon('play')}</span></span>
    </button>
    <div class="card-body stack" style="--s:8px">
      <small class="dim" style="font:600 11px var(--f-display);letter-spacing:.14em;text-transform:uppercase">${esc(s.series || 'Message')}${s.date ? ' · ' + esc(fmtDay(parseLocal(s.date))) : ''}</small>
      <h3>${esc(s.title)}</h3>
      <p class="muted" style="margin:0;font-size:14px">${esc(s.preacher)}${s.notes ? ` · <a class="link-arrow" style="font-size:14px" href="/blog/${esc(s.notes)}/">Read notes</a>` : ''}</p>
    </div></article>`;
}
document.addEventListener('click', (e) => {
  const v = e.target.closest('[data-video]'); if (!v) return;
  openModal(`<div class="player-shell"><div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.dataset.video)}?autoplay=1&rel=0" title="${esc(v.dataset.title || 'Video')}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div></div><div class="row" style="justify-content:space-between;margin-top:16px"><b style="font:600 17px var(--f-display)">${esc(v.dataset.title || '')}</b><a class="btn btn-sm" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(v.dataset.video)}">${icon('youtube')}Open on YouTube</a></div>`);
});

/* mini audio player */
const mini = $('#mini'); const audio = mini && $('audio', mini); const RATES = [1, 1.25, 1.5, 1.75, 2, .75];
function playAudio(src, title, sub) {
  if (!audio) return;
  if (audio.dataset.src !== src) { audio.src = src; audio.dataset.src = src; $('[data-mini-title]', mini).textContent = title || ''; $('[data-mini-sub]', mini).textContent = sub || ''; const saved = +localStorage.getItem('pos:' + src) || 0; audio.addEventListener('loadedmetadata', () => { if (saved > 5 && saved < audio.duration - 10) audio.currentTime = saved; }, { once: true }); }
  mini.classList.add('on'); audio.play().catch(() => { });
  if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title, artist: sub || 'ACFM FUTA', album: 'ACFM FUTA Sermons', artwork: [{ src: '/assets/img/icon-512.png', sizes: '512x512', type: 'image/png' }] });
}
if (mini) {
  const tgl = $('[data-mini-toggle]', mini), seek = $('[data-mini-seek]', mini), time = $('[data-mini-time]', mini), rateB = $('[data-mini-rate]', mini); let ri = 0, lastSave = 0;
  const sync = () => { tgl.innerHTML = icon(audio.paused ? 'play' : 'pause'); tgl.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause'); };
  audio.addEventListener('play', sync); audio.addEventListener('pause', sync);
  audio.addEventListener('timeupdate', () => { if (audio.duration) seek.value = audio.currentTime / audio.duration * 1000; time.textContent = `${clock(audio.currentTime)} / ${clock(audio.duration)}`; if (Date.now() - lastSave > 5000) { lastSave = Date.now(); localStorage.setItem('pos:' + audio.dataset.src, audio.currentTime); } });
  seek.addEventListener('input', () => { if (audio.duration) audio.currentTime = seek.value / 1000 * audio.duration; });
  tgl.addEventListener('click', () => audio.paused ? audio.play() : audio.pause());
  $('[data-mini-back]', mini).addEventListener('click', () => audio.currentTime -= 15);
  $('[data-mini-fwd]', mini).addEventListener('click', () => audio.currentTime += 15);
  rateB.addEventListener('click', () => { ri = (ri + 1) % RATES.length; audio.playbackRate = RATES[ri]; rateB.textContent = RATES[ri] + '×'; });
  $('[data-mini-close]', mini).addEventListener('click', () => { audio.pause(); mini.classList.remove('on'); });
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-play-audio]'); if (!b) return; playAudio(b.dataset.playAudio, b.dataset.title, b.dataset.sub); });
}

/* posts */
function postCard(p) {
  const [c1, c2] = pal(p.title);
  return `<a class="card hover post-card spot" href="/blog/${esc(p.slug)}/">
    <div class="cover">${p.cover ? `<img src="${esc(p.cover)}" alt="" loading="lazy" style="width:100%;height:100%;object-fit:cover">` : `<div class="typo-cover" style="--c1:${c1};--c2:${c2}"><small>${esc(p.category)}</small><b>${esc(p.title)}</b></div>`}</div>
    <div class="card-body stack" style="--s:10px"><small class="dim" style="font-size:13px">${esc(p.series || p.category)} · ${p.minutes} min read</small><h3>${esc(p.title)}</h3><p class="excerpt" style="margin:0">${esc(p.excerpt || '')}</p></div></a>`;
}

/* socials */
const SOC = { youtube: ['YouTube', '#ff0033', 'Livestreams & sermons', '@acfmfuta'], facebook: ['Facebook', '#1877f2', 'Live services & updates', 'Acfm FUTA'], instagram: ['Instagram', '#e1306c', 'Photos, reels & stories', '@acfmfuta'], tiktok: ['TikTok', '#111827', 'Short clips & declarations', '@acfmfuta'], telegram: ['Telegram', '#229ed9', 'Download all our messages', 'ACFM FUTA'], whatsapp: ['WhatsApp', '#25d366', 'Chat with the church', '+234 902 203 1420'] };
const socialLinks = (st) => ({ ...st.socials, whatsapp: `https://wa.me/${st.whatsapp}` });


/* ---------------- theme + welcome reel ---------------- */
function theme() {
  const root = document.documentElement;
  const label = () => $$('[data-theme-toggle]').forEach(b => b.setAttribute('aria-label', root.getAttribute('data-theme') === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'));
  const set = (t) => { root.setAttribute('data-theme', t); try { localStorage.setItem('acfm-theme', t); } catch (e) {} label(); };
  label();
  $$('[data-theme-toggle]').forEach(b => b.addEventListener('click', () => set(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')));
}
function reel() {
  $$('[data-reel]').forEach(stage => {
    const ring = $('.reel-ring', stage); const sec = stage.closest('.reel'); if (!ring) return;
    const n = ring.children.length;
    const size = () => { const w = ring.offsetWidth; ring.style.setProperty('--r', Math.round((w + 18) / (2 * Math.tan(Math.PI / n))) + 'px'); };
    size(); addEventListener('resize', size, { passive: true });
    if (!('IntersectionObserver' in window)) { sec.classList.add('in'); return; }
    const io = new IntersectionObserver((es) => es.forEach(e => {
      if (e.isIntersecting) sec.classList.add('in');
      ring.style.animationPlayState = e.isIntersecting ? '' : 'paused';
    }), { threshold: .2 });
    io.observe(sec);
  });
}

/* ---------------- page wiring ---------------- */
async function init() {
  theme(); chrome(); motion(); globe(); reel();
  const site = await getJSON('site'); if (!site) return;
  const { settings: st, church } = site; const services = church.services; const t0 = now();
  const links = socialLinks(st);

  $$('[data-socials]').forEach(el => { el.innerHTML = Object.entries(links).filter(([k]) => SOC[k]).map(([k, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${SOC[k][0]}" style="--brand:${SOC[k][1]}">${icon(k)}</a>`).join(''); });
  $$('[data-social-grid]').forEach(el => { el.innerHTML = Object.entries(links).filter(([k]) => SOC[k]).map(([k, u]) => `<a class="social reveal" href="${esc(u)}" target="_blank" rel="noopener" style="--brand:${SOC[k][1]}"><span class="ic">${icon(k)}</span><span><b>${SOC[k][0]}</b><small>${SOC[k][2]} · ${SOC[k][3]}</small></span></a>`).join(''); stagger(el); });
  $$('[data-dl-links]').forEach(el => { el.innerHTML = ['telegram', 'youtube'].map(k => `<a class="btn" target="_blank" rel="noopener" href="${esc(links[k])}">${icon(k)}${SOC[k][0]}</a>`).join(''); });
  $$('[data-address]').forEach(el => el.textContent = st.address);
  $$('[data-map]').forEach(el => { el.innerHTML = `<iframe loading="lazy" title="Map to ACFM FUTA" src="https://maps.google.com/maps?q=${encodeURIComponent(st.mapQuery)}&z=16&output=embed"></iframe>`; });
  $$('[data-directions]').forEach(el => el.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(st.mapQuery)}`);
  $$('[data-antiscam]').forEach(el => el.textContent = st.antiScam);

  // next gathering + live state
  const occ = services.map(s => ({ s, n: nextOcc(s, t0) })).filter(x => x.n).sort((a, b) => a.n.start - b.n.start || (b.s.kind === 'monthly') - (a.s.kind === 'monthly'));
  const onAir = occ.find(x => x.s.live && t0 >= x.n.start && t0 < x.n.end);
  const isLive = st.live.forceLive || !!onAir;
  $$('[data-live-pill]').forEach(p => p.classList.toggle('on', isLive));
  $$('[data-next-up]').forEach(el => { const x = occ[0]; if (!x) return; const live = t0 >= x.n.start; el.innerHTML = `<span class="ic">${icon(live ? 'radio' : 'clock')}</span><span><b>${live ? 'On now · ' : 'Next · '}${esc(x.s.name)}</b><small>${fmtDateLong(x.n.start)} · ${fmtClock(x.n.start)} · ${relative(x.n.start)}</small></span>`; el.href = live ? '/live/' : '/services/'; });
  $$('[data-next-card]').forEach(el => { const x = occ[0]; if (!x) return; const live = t0 >= x.n.start;
    $('b', el).textContent = x.s.name;
    $('small', el).textContent = live ? 'Happening now · join the stream' : `${fmtDateLong(x.n.start)} · ${fmtClock(x.n.start)} · ${relative(x.n.start)}`;
    $('.hc-go', el).firstChild.textContent = live ? 'Watch live' : 'Plan your visit';
    el.href = live ? '/live/' : '/services/'; });

  // live player
  const videos = (await getJSON('youtube')) || [];
  const latest = videos.find(v => v.category !== 'Shorts');
  $$('[data-live-player]').forEach(el => {
    const nextLive = occ.find(x => x.s.live && x.n.start > t0);
    const tabs = [['youtube', 'YouTube'], ...(st.live.facebookVideoUrl ? [['facebook', 'Facebook']] : [])];
    el.innerHTML = `<div class="player-shell"><div class="player" data-player>
      <div class="player-facade" style="--poster:url('${latest ? `https://i.ytimg.com/vi/${latest.id}/hqdefault.jpg` : '/assets/uploads/banners/sunday-service.webp'}')" role="button" tabindex="0" aria-label="${isLive ? 'Join the live stream' : 'Play the latest service'}">
        <div class="stack" style="--s:10px;padding:20px">
          <div class="play-orb">${icon('play')}</div>
          ${isLive ? `<span class="badge live" style="margin:0 auto"><span class="dot pulse"></span>${esc(st.live.liveTitle || (onAir ? onAir.s.name : 'We are live'))}</span><b style="font:700 clamp(20px,2.6vw,30px) var(--f-display)">Tap to join the live stream</b>`
        : `<span class="badge" style="margin:0 auto">Off air</span><b style="font:700 clamp(18px,2.4vw,28px) var(--f-display)">${latest ? 'Watch the latest service' : 'Watch on YouTube'}</b>${nextLive ? `<small class="muted">Next live: ${esc(nextLive.s.name)} · ${fmtDay(nextLive.n.start)}, ${fmtClock(nextLive.n.start)} · <span data-rel="${nextLive.n.start}">${relative(nextLive.n.start)}</span></small>` : ''}`}
        </div></div></div></div>
      <div class="row" style="justify-content:space-between;margin-top:18px">
        <div class="player-tabs">${tabs.map(([k, n], i) => `<button class="chip" aria-pressed="${i === 0}" data-src="${k}">${icon(k)}${n}</button>`).join('')}</div>
        <a class="link-arrow" href="${esc(links.youtube)}" target="_blank" rel="noopener">Subscribe on YouTube${icon('arrow')}</a></div>`;
    const player = $('[data-player]', el);
    const load = (src) => {
      let url;
      if (src === 'facebook') url = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(st.live.facebookVideoUrl)}&show_text=false&autoplay=true`;
      else url = isLive ? `https://www.youtube.com/embed/live_stream?channel=${st.live.youtubeChannelId}&autoplay=1` : latest ? `https://www.youtube-nocookie.com/embed/${latest.id}?autoplay=1&rel=0` : null;
      if (!url) { open(links.youtube, '_blank'); return; }
      player.innerHTML = `<iframe src="${url}" title="ACFM FUTA live stream" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    };
    const fac = $('.player-facade', el); fac.addEventListener('click', () => load(st.live.preferred === 'facebook' && st.live.facebookVideoUrl ? 'facebook' : 'youtube')); fac.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fac.click(); } });
    $$('[data-src]', el).forEach(b => b.addEventListener('click', () => { $$('[data-src]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); load(b.dataset.src); }));
  });
  $$('[data-live-links]').forEach(el => { el.innerHTML = ['youtube', 'facebook', 'telegram'].map(k => `<a class="social reveal" href="${esc(links[k])}" target="_blank" rel="noopener" style="--brand:${SOC[k][1]}"><span class="ic">${icon(k)}</span><span><b>${SOC[k][0]}</b><small>${SOC[k][2]}</small></span></a>`).join(''); stagger(el); });

  // services
  $$('[data-weekly]').forEach(el => { el.innerHTML = services.filter(s => s.kind === 'weekly').map(s => svcCard(s, t0)).join(''); stagger(el); bindRemind(el, services); });
  $$('[data-specials]').forEach(el => { const k = el.dataset.kind; el.innerHTML = services.filter(s => !k || s.kind === k).map(s => specialRow(s, t0)).join(''); stagger(el); bindRemind(el, services); });

  // programmes (auto-expire past ones)
  const progEls = $$('[data-programs]');
  if (progEls.length) {
    const all = activePrograms(await getJSON('programs'));
    progEls.forEach(el => {
      let list = all; if ('donationsOnly' in el.dataset) list = list.filter(p => p.donation?.enabled);
      if (el.dataset.limit) list = list.slice(0, +el.dataset.limit);
      el.innerHTML = list.length ? list.map(p => progCard(p, st)).join('') : `<div class="empty">${'donationsOnly' in el.dataset ? 'No special appeals right now. You can still give through the accounts above.' : 'No upcoming programmes right now. Check back soon, or see our <a class="link-arrow" href="/services/">monthly specials</a>.'}</div>`;
      stagger(el);
      el.addEventListener('click', (e) => {
        const r = e.target.closest('[data-prog-remind]'), g = e.target.closest('[data-prog-give]'), m = e.target.closest('[data-prog-more]');
        const p = all.find(x => x.slug === (r || g || m)?.dataset[r ? 'progRemind' : g ? 'progGive' : 'progMore']); if (!p) return;
        const start = parseLocal(p.start), end = parseLocal(p.end) || start + 36e5 * 3;
        if (r) remind({ title: p.title, start, end, location: p.venue, details: p.summary });
        if (m) openModal(`<div class="dialog stack" style="--s:14px;max-width:720px"><span class="badge">${esc(fmtDateLong(start))}</span><h2 class="h2" style="font-size:32px">${esc(p.title)}</h2><div class="article" style="font-size:17px">${p.html}</div></div>`, { wide: false });
        if (g) { const a = st.accounts.find(x => x.id === p.donation.accountId); openModal(`<div class="dialog stack" style="--s:16px"><span class="badge gold">${icon('heart')}Donate</span><h2 class="h3">${esc(p.title)}</h2><p class="muted">Transfer to the official account below${p.donation.narration ? ` and use the narration <b style="color:var(--text)">${esc(p.donation.narration)}</b>` : ''}.</p>${acctCard(a).replace('reveal', '')}<p class="ph-note">Only pay into accounts shown on acfmfuta.org. ${esc(st.antiScam.split('.')[0])}.</p><a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/${st.whatsapp}?text=${encodeURIComponent('Hello ACFM FUTA, I have given towards ' + p.title + '. Here is my proof of payment:')}">${icon('whatsapp')}Send proof of payment</a></div>`, { wide: false }); }
      });
    });
    tickers();
  }

  // accounts
  $$('[data-accounts]').forEach(el => { const f = el.dataset.filter; el.innerHTML = st.accounts.filter(a => f ? a.id.startsWith(f) : a.scope !== 'programme').map(acctCard).join(''); motion.watch(); });

  // building progress
  const bd = site.building || {};
  $$('[data-b-progress]').forEach(el => { if (!bd.showProgress || !bd.goal) return; const pct = Math.min(100, Math.round(bd.raised / bd.goal * 1000) / 10); el.innerHTML = `<div class="progress"><i data-pct="${pct}"></i></div><div class="goal"><span>${naira(bd.raised)} raised · ${pct}%</span><span class="muted">Goal ${naira(bd.goal)}</span></div>`; });
  $$('[data-hotline]').forEach(el => { const tel = (st.hotline || st.phone).replace(/[^\d+]/g, ''); el.href = el.dataset.hotline === 'wa' ? `https://wa.me/${st.whatsapp}?text=${encodeURIComponent('Hello ACFM FUTA, I would like to become a partner.')}` : `tel:${tel}`; if (el.dataset.hotline === 'text') el.textContent = st.hotline || st.phone; });

  const pa = st.partnership; $$('[data-partner]').forEach(el => { if (pa && pa.enabled === false) { el.hidden = true; return; } if (pa?.text) $('[data-partner-text]', el).textContent = pa.text; });


  // giving: food in the house, special requests, recorded gifts
  const fith = st.foodInTheHouse;
  if (fith) { $$('[data-fith-cash]').forEach(el => el.textContent = fith.cash); $$('[data-fith-kind]').forEach(el => el.textContent = fith.kind); }
  const fs = $('#food-in-the-house'); if (fs) bindRemind(fs, services);
  $$('[data-requests]').forEach(el => {
    const main = st.accounts.find(a => a.id === 'offering');
    el.innerHTML = (st.specialRequests || []).map((r, i) => `<article class="card req reveal" style="--i:${i}"><span class="req-ic">${icon(r.icon || 'heart')}</span><h3 class="h3">${esc(r.title)}</h3><p class="muted">${esc(r.description || '')}</p>${r.narration ? `<span class="chip">Narration: <b>${esc(r.narration)}</b></span>` : ''}<button class="btn btn-sm btn-gold" data-req="${i}">${icon('heart')}Give towards this</button></article>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('[data-req]'); if (!b) return; const r = st.specialRequests[+b.dataset.req];
      openModal(`<div class="dialog stack" style="--s:16px"><span class="badge gold">${icon(r.icon || 'heart')}Special request</span><h2 class="h3">${esc(r.title)}</h2><p class="muted" style="margin:0">Transfer to the church main account${r.narration ? ` with the narration <b style="color:var(--text)">${esc(r.narration)}</b>` : ''}. To give the item itself, reach out on the church hotline.</p>${main ? acctCard(main).replace('reveal', '') : ''}<div class="row"><a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/${st.whatsapp}?text=${encodeURIComponent('Hello ACFM FUTA, I would like to give towards: ' + r.title + '.')}">${icon('whatsapp')}Talk to us</a><a class="btn btn-sm btn-ghost" href="tel:${(st.hotline || st.phone).replace(/[^\d+]/g, '')}">${icon('phone')}Call the hotline</a></div></div>`, { wide: false }); });
    stagger(el);
  });
  giftsFeed();

  // programme page
  const pp = $('[data-prog-page]');
  if (pp) {
    const start = +pp.dataset.start, end = +pp.dataset.end, over = now() > end;
    if (over) { $('.ended-note', pp).hidden = false; $$('[data-countdown],[data-page-remind],a[href="#give"]', pp).forEach(x => x.remove()); const g = $('#give', pp); if (g) g.remove(); }
    else if (now() >= start) { const c = $('[data-countdown]', pp); if (c) c.outerHTML = '<span class="badge live"><span class="dot pulse"></span>Happening now</span>'; }
    $$('[data-rel]', pp).forEach(el => { if (over) el.textContent = 'Ended'; });
    const all = (await getJSON('programs')) || []; const p = all.find(x => x.slug === pp.dataset.slug);
    $('[data-page-remind]', pp)?.addEventListener('click', () => p && remind({ title: p.title, start, end, location: p.venue, details: p.summary }));
    tickers();
  }
  bars();

  // sermons
  const latestEls = $$('[data-sermons-latest]');
  const sermonsPage = $('[data-s-grid]');
  if (latestEls.length || sermonsPage) {
    const items = unify(await getJSON('sermons'), videos.filter(v => v.category !== 'Shorts'));
    latestEls.forEach(el => { const only = el.dataset.only; const vids = items.filter(i => i.kind === 'video'), aud = items.filter(i => i.kind === 'audio'); const pick = only === 'video' ? vids.slice(0, 6) : [...vids.slice(0, 2), ...aud.slice(0, 1)]; el.innerHTML = pick.length ? pick.map(sermonCard).join('') : '<div class="empty">Sermons are on their way.</div>'; stagger(el); });
    if (sermonsPage) sermonsUI(items);
  }

  // blog
  const postEls = $$('[data-posts]'); const blogGrid = $('[data-b-grid]');
  if (postEls.length || blogGrid) {
    const posts = (await getJSON('blog')) || [];
    postEls.forEach(el => { el.innerHTML = posts.slice(0, +el.dataset.limit || 3).map(postCard).join(''); stagger(el); });
    if (blogGrid) blogUI(posts);
  }

  // gallery
  const photos = (site.gallery.albums || []).flatMap(a => (a.photos || []).map(p => ({ ...p, album: a.title })));
  $$('[data-gallery-strip]').forEach(el => { const pick = photos.filter((_, i) => i % 3 === 0).slice(0, 14); el.innerHTML = [...pick, ...pick].map(p => `<img src="${esc(p.thumb || thumb(p.image))}" alt="${esc(p.caption || 'ACFM FUTA')}" loading="lazy">`).join(''); });
  if ($('[data-gallery]')) galleryUI(site.gallery.albums || []);

  // people / units
  $$('[data-leaders]').forEach(el => { const f = church.leaders.filter(l => l.featured), o = church.leaders.filter(l => !l.featured); el.innerHTML = f.map(leaderCard).join('') + (o.length ? `<div class="grid g-3">${o.map(leaderCard).join('')}</div>` : ''); stagger(el); $$('.grid > *', el).forEach((c, i) => { c.classList.add('reveal'); c.style.setProperty('--i', i); }); });
  $$('[data-units]').forEach(el => { el.innerHTML = church.units.map(unitCard).join(''); stagger(el); });
  $$('[data-departments]').forEach(el => { el.innerHTML = church.departments.map(d => unitCard({ ...d, tagline: d.ages, icon: 'users', dept: true })).join(''); stagger(el); });
  $$('[data-lib-intro]').forEach(el => el.textContent = site.library.intro || '');
  $$('[data-lib-books]').forEach(el => { const b = site.library.books || []; el.innerHTML = b.length ? `<h3 class="h3" style="font-size:18px">On our shelves</h3>` + b.map(x => `<div class="row" style="justify-content:space-between;padding:12px 16px;border:1px solid var(--line);border-radius:14px"><span><b>${esc(x.title)}</b>${x.author ? `<span class="muted"> · ${esc(x.author)}</span>` : ''}</span><span class="badge ${x.available === false ? 'live' : ''}">${x.available === false ? 'On loan' : 'Available'}</span></div>`).join('') : ''; });
  document.addEventListener('click', (e) => { const j = e.target.closest('[data-join]'); if (!j) return; joinForm(j.dataset.join); });

  excerptsUI();
  forms();
  thanks();
  motion.watch();
}

async function excerptsUI() {
  const rail = $('[data-ex-rail]'), page = $('.ex-grid');
  if (!rail && !page) return;
  const open = (src, title) => openModal(`<figure class="ex-view"><img src="${esc(src)}" alt="${esc(title)}"><figcaption class="row" style="justify-content:space-between"><b>${esc(title)}</b><span class="row"><a class="btn btn-sm" href="${esc(src)}" download>${icon('download')}Save</a><button class="btn btn-sm" data-share data-title="${esc(title)}" data-url="${location.origin}/sermons/excerpts/">${icon('share')}Share</button></span></figcaption></figure>`, { wide: false });
  if (rail) {
    const list = (await getJSON('excerpts')) || [];
    if (!list.length) { rail.closest('section').hidden = true; return; }
    rail.innerHTML = `<div class="ex-track">${[...list, ...list].map((e, i) => `<button class="ex-slide" data-ex-open="${esc(e.image)}" data-title="${esc(e.title)}" ${i >= list.length ? 'aria-hidden="true" tabindex="-1"' : ''}><img src="${esc(e.thumb || e.image)}" alt="${esc(e.title)}" loading="lazy" width="420" height="524"></button>`).join('')}</div>`;
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-ex-open]'); if (b) open(b.dataset.exOpen, b.dataset.title); });
  const f = $('[data-ex-filter]');
  if (f) f.addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (!b) return; $$('[data-ex]', f).forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.ex-card').forEach(c => c.hidden = !!b.dataset.ex && c.dataset.series !== b.dataset.ex); });
}

// Real gifts only: entries the finance team records in /admin → Recorded gifts.
async function giftsFeed() {
  const list = (await getJSON('donations')) || [];
  const ago = (d) => { const t = Date.parse(d.length === 10 ? d + 'T12:00:00+01:00' : d); if (isNaN(t)) return ''; const m = Math.max(0, Math.round((now() - t) / 6e4)); if (d.length === 10) { const dd = Math.floor(m / 1440); return dd <= 0 ? 'today' : dd === 1 ? 'yesterday' : `${dd} days ago`; } return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)} days ago`; };
  const line = (g) => `<b>${esc(g.name)}</b> gave <b>${naira(g.amount)}</b>${g.purpose ? ` towards ${esc(g.purpose)}` : ''}`;
  $$('[data-gifts]').forEach(el => { if (!list.length) return; el.closest('[data-gifts-section]').hidden = false; el.innerHTML = list.slice(0, 12).map(g => `<div class="gift reveal"><span class="gift-ic">${icon('heart')}</span><span>${line(g)}</span><small>${esc(ago(g.date))}</small></div>`).join(''); });
  const page = document.body.dataset.page;
  if (!list.length || !['home', 'give', 'programmes', 'building'].includes(page) || reduced) return;
  let i = 0, shown = +(sessionStorage.getItem('acfm-gifts') || 0); if (shown >= 6) return;
  const box = document.createElement('a'); box.className = 'gift-toast'; box.href = '/give/#recent-gifts'; box.setAttribute('aria-live', 'polite'); document.body.appendChild(box);
  const show = () => { if (shown >= 6 || document.hidden) return; const g = list[i++ % list.length]; box.innerHTML = `<span class="gift-ic">${icon('heart')}</span><span>${line(g)}<small>${esc(ago(g.date))}</small></span>`; box.classList.add('on'); shown++; sessionStorage.setItem('acfm-gifts', shown); setTimeout(() => box.classList.remove('on'), 6000); };
  setTimeout(() => { show(); setInterval(show, 22000); }, 7000);
}

function thumb(src) { return src.includes('/gallery/') && !src.includes('/thumbs/') ? src.replace('/gallery/', '/gallery/thumbs/') : src; }

function leaderCard(l) {
  const img = l.photo ? `<img src="${esc(l.photo)}" alt="${esc(l.name)}" loading="lazy">` : `<div class="placeholder-art">${icon('users')}</div>`;
  if (l.featured) return `<article class="card person feature spot"><div class="media">${img}</div><div class="card-body stack" style="--s:16px;align-self:center;padding:clamp(24px,4vw,48px)"><span class="role">${esc(l.role)}</span><h3 class="h2" style="font-size:clamp(28px,3.4vw,44px)">${esc(l.name)}</h3><p class="lead" style="font-size:17px">${esc(l.bio)}</p></div></article>`;
  return `<article class="card person spot"><div class="media">${img}</div><div class="card-body stack" style="--s:10px"><span class="role">${esc(l.role)}</span><h3 class="h3">${esc(l.name)}</h3><p class="muted" style="margin:0;font-size:15px">${esc(l.bio)}</p></div></article>`;
}
function unitCard(u) {
  const [c1, c2] = pal(u.name);
  const media = u.photo ? `<img src="${esc(u.photo)}" alt="${esc(u.name)}" loading="lazy">` : `<div class="unit-icon" style="--c1:${c1};--c2:${c2}">${icon(u.icon || 'users')}</div>`;
  return `<article class="card hover unit spot" id="${esc(u.id)}"><div class="media">${media}</div><div class="card-body stack" style="--s:12px"><h3 class="h3">${esc(u.name)}</h3><p class="tag" style="margin:0">${esc(u.tagline || '')}</p><p class="muted" style="margin:0;font-size:15px">${esc(u.description)}</p><div class="row" style="margin-top:6px">${u.librarian ? `<a class="btn btn-sm btn-primary" href="#library">${icon('book')}How to borrow</a>` : ''}<button class="btn btn-sm ${u.librarian ? '' : 'btn-primary'}" data-join="${esc(u.name)}">${icon('users')}${u.dept ? 'Get involved' : 'Join this unit'}</button></div></div></article>`;
}
function joinForm(unit) {
  openModal(`<form class="dialog form" data-form="join" novalidate><span class="badge">${icon('users')}Serve with us</span><h2 class="h3">Join the ${esc(unit)}</h2><p class="muted" style="margin:0">Leave your details and the unit head will reach out to you.</p>
  <input type="hidden" name="_subject" value="New unit member: ${esc(unit)} — ACFM FUTA website"><input type="hidden" name="unit" value="${esc(unit)}"><input class="hp" type="text" name="_honey" tabindex="-1" autocomplete="off">
  <div class="field"><label for="j-n">Full name</label><input class="input" id="j-n" name="name" required autocomplete="name"></div>
  <div class="field"><label for="j-p">Phone / WhatsApp</label><input class="input" id="j-p" name="phone" required inputmode="tel" autocomplete="tel"></div>
  <div class="field"><label for="j-m">Anything we should know? <span class="dim">(skills, availability)</span></label><textarea class="textarea" id="j-m" name="message" style="min-height:100px"></textarea></div>
  <button class="btn btn-primary" type="submit">Send${icon('arrow')}</button><p class="form-status" role="status"></p></form>`, { wide: false });
  forms();
}

function forms() {
  $$('form[data-form]:not([data-bound])').forEach(f => {
    f.dataset.bound = 1;
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const status = $('.form-status', f), btn = $('button[type=submit]', f);
      if (!f.checkValidity()) { status.className = 'form-status err'; status.textContent = 'Please fill in the required fields.'; f.reportValidity(); return; }
      // A field ticked more than once (checkbox groups) keeps every value, joined.
      const data = {}; for (const [k, v] of new FormData(f)) data[k] = k in data ? `${data[k]}, ${v}` : v;
      if (data._honey) return;
      data._template = 'table'; data._captcha = 'false'; data.source = location.href; if (data.email) data._replyto = data.email;
      btn.disabled = true; status.className = 'form-status'; status.textContent = 'Sending…';
      try {
        data.form = f.dataset.form;
        // Apps Script takes text/plain (no CORS preflight); FormSubmit takes JSON.
        const r = SHEET_ENDPOINT
          ? await fetch(SHEET_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) })
          : await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === 'false' || j.success === false) throw new Error(j.message || 'Failed');
        status.className = 'form-status ok'; status.textContent = 'Sent! Taking you on…'; f.reset();
        location.href = `/thank-you/?form=${encodeURIComponent(f.dataset.form)}`; return;
      } catch (err) { console.warn('Form not sent:', err && err.message); status.className = 'form-status err'; status.innerHTML = `Couldn't send right now. Please message us on <a class="link-arrow" href="https://wa.me/2349022031420" target="_blank" rel="noopener">WhatsApp</a> instead.`; }
      btn.disabled = false;
    });
  });
}

function bars() { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.width = e.target.dataset.pct + '%'; io.unobserve(e.target); } })); $$('.progress i[data-pct]').forEach(b => io.observe(b)); }
function tickers() {
  const cds = $$('[data-countdown]'); const rels = $$('[data-rel]');
  const tick = () => { cds.forEach(el => { const u = until(+el.dataset.countdown); el.innerHTML = [['d', 'Days'], ['h', 'Hours'], ['m', 'Mins'], ['s', 'Secs']].map(([k, l]) => `<div><b>${String(u[k]).padStart(2, '0')}</b><small>${l}</small></div>`).join(''); }); rels.forEach(el => el.textContent = relative(+el.dataset.rel)); };
  tick(); if (cds.length || rels.length) setInterval(tick, 1000);
  $$('[data-confetti]').forEach(confetti);
}
function confetti(c) {
  if (reduced) return; const x = c.getContext('2d'); let W, H; const parts = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 2 + Math.random() * 4, v: .0006 + Math.random() * .0014, c: ['#f6b93b', '#ff5d7a', '#2bb3f3', '#36e0a5', '#7b61ff'][(Math.random() * 5) | 0], a: Math.random() * 6 }));
  const size = () => { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; }; size(); addEventListener('resize', size);
  (function f() { x.clearRect(0, 0, W, H); parts.forEach(p => { p.y += p.v; p.a += .03; if (p.y > 1.05) p.y = -.05; x.save(); x.translate(p.x * W + Math.sin(p.a) * 10, p.y * H); x.rotate(p.a); x.fillStyle = p.c; x.globalAlpha = .8; x.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); x.restore(); }); requestAnimationFrame(f); })();
}

/* sermons page */
function sermonsUI(items) {
  const grid = $('[data-s-grid]'), q = $('[data-s-q]'), pr = $('[data-s-preacher]'), se = $('[data-s-series]'), more = $('[data-s-more]'), count = $('[data-s-count]');
  const params = new URLSearchParams(location.search); let type = params.get('type') || 'all', shown = 12;
  [...new Set(items.map(i => i.preacher))].sort().forEach(p => pr.add(new Option(p, p)));
  [...new Set(items.map(i => i.series).filter(Boolean))].sort().forEach(p => se.add(new Option(p, p)));
  if (params.get('q')) q.value = params.get('q');
  const render = () => {
    const term = q.value.trim().toLowerCase();
    const list = items.filter(i => (type === 'all' || i.kind === type) && (!pr.value || i.preacher === pr.value) && (!se.value || i.series === se.value) && (!term || `${i.title} ${i.preacher} ${i.series}`.toLowerCase().includes(term)));
    grid.innerHTML = list.length ? list.slice(0, shown).map(sermonCard).join('') : '<div class="empty" style="grid-column:1/-1">No sermons match your filters.</div>';
    count.textContent = `${list.length} message${list.length === 1 ? '' : 's'}`; more.hidden = list.length <= shown; stagger(grid);
  };
  $$('[data-s-type]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.sType === type); b.addEventListener('click', () => { type = b.dataset.sType; shown = 12; $$('[data-s-type]').forEach(x => x.setAttribute('aria-pressed', x === b)); render(); }); });
  [q, pr, se].forEach(el => el.addEventListener('input', () => { shown = 12; render(); }));
  more.addEventListener('click', () => { shown += 12; render(); });
  render();
}
/* blog page */
function blogUI(posts) {
  const grid = $('[data-b-grid]'), q = $('[data-b-q]'), cats = $('[data-b-cats]'), ser = $('[data-b-series]'); let cat = 'All';
  cats.innerHTML = ['All', ...new Set(posts.map(p => p.category))].map(c => `<button class="chip" aria-pressed="${c === 'All'}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
  [...new Set(posts.map(p => p.series).filter(Boolean))].forEach(s => ser.add(new Option(s, s)));
  const render = () => { const t = q.value.trim().toLowerCase(); const l = posts.filter(p => (cat === 'All' || p.category === cat) && (!ser.value || p.series === ser.value) && (!t || `${p.title} ${p.excerpt} ${p.series}`.toLowerCase().includes(t))); grid.innerHTML = l.length ? l.map(postCard).join('') : '<div class="empty" style="grid-column:1/-1">No posts match.</div>'; stagger(grid); };
  cats.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; $$('[data-c]', cats).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  q.addEventListener('input', render); ser.addEventListener('input', render); render();
}
/* gallery page + lightbox */
function galleryUI(albums) {
  const grid = $('[data-gallery]'), bar = $('[data-albums]'); let album = 'All', list = [];
  bar.innerHTML = albums.length > 1 ? ['All', ...albums.map(a => a.title)].map(a => `<button class="chip" aria-pressed="${a === 'All'}" data-a="${esc(a)}">${esc(a)}</button>`).join('') : '';
  const render = () => { list = albums.filter(a => album === 'All' || a.title === album).flatMap(a => a.photos || []); grid.innerHTML = list.map((p, i) => `<button data-i="${i}" aria-label="Open photo ${i + 1}" class="reveal" style="--i:${i % 6}"><img src="${esc(p.thumb || thumb(p.image))}" alt="${esc(p.caption || 'ACFM FUTA gallery photo')}" loading="lazy"></button>`).join(''); motion.watch(); };
  bar.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; album = b.dataset.a; $$('[data-a]', bar).forEach(x => x.setAttribute('aria-pressed', x === b)); render(); });
  grid.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) lightbox(list, +b.dataset.i); });
  render();
}
function lightbox(list, i) {
  const show = () => { const p = list[i]; $('[data-lb]').innerHTML = `<img class="lb-img" src="${esc(p.image)}" alt="${esc(p.caption || '')}">${p.caption ? `<p class="muted" style="text-align:center;margin-top:12px">${esc(p.caption)}</p>` : ''}`; $('.lb-count').textContent = `${i + 1} / ${list.length}`; };
  openModal(`<div data-lb style="touch-action:pan-y"></div><button class="lb-nav lb-prev" aria-label="Previous">${icon('left')}</button><button class="lb-nav lb-next" aria-label="Next">${icon('right')}</button><div class="lb-count"></div>`, { onClose: () => removeEventListener('keydown', key) });
  const go = (d) => { i = (i + d + list.length) % list.length; show(); };
  const key = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  addEventListener('keydown', key); $('.lb-prev').onclick = () => go(-1); $('.lb-next').onclick = () => go(1);
  let sx = 0; const box = $('[data-lb]'); box.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); box.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  show();
}

// scroll to top
function toTop() {
  const b = document.createElement('button');
  b.className = 'to-top'; b.type = 'button'; b.setAttribute('aria-label', 'Back to top');
  b.innerHTML = '<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22"/></svg><svg class="arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(b);
  let tick = false;
  const upd = () => { tick = false; const max = document.documentElement.scrollHeight - innerHeight; const p = max > 0 ? scrollY / max : 0; b.classList.toggle('on', scrollY > innerHeight * 0.8); b.style.setProperty('--p', p.toFixed(3)); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  b.addEventListener('click', () => { scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); $('#main, main')?.focus?.({ preventScroll: true }); });
  upd();
}
// Thank-you page: wording follows the form that was sent.
function thanks() {
  const box = $('[data-thanks]'); if (!box) return;
  const kind = new URLSearchParams(location.search).get('form');
  const copy = {
    contact: ['Thank you. <em>We are praying with you.</em>', 'Your message has reached the pastorate. Every prayer request is treated with care and confidentiality, and someone will get back to you soon.'],
    welcome: ['You are <em>welcome home.</em>', 'Thank you for saying hello. Someone from the church will reach out to you soon. Our Sunday service is at 9:00 AM at the ACFM Auditorium, FUTA Southgate, Akure.'],
    join: ['Thank you for <em>stepping up.</em>', 'The unit head has your details and will reach out to you shortly.'],
  }[kind];
  if (copy) { $('[data-thanks-title]', box).innerHTML = copy[0]; $('[data-thanks-text]', box).textContent = copy[1]; }
}
window.acfm = { nextOcc, fmtTime, naira };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { init(); toTop(); }); else { init(); toTop(); }
})();

