// Generated pages: one page per programme, and the building project section.
// Everything is rendered to static HTML at build time (fast, and readable by search engines);
// app.js only adds the live parts (countdown, reminders, "ended" notice, copy buttons).

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const naira = (n) => '₦' + Math.round(+n || 0).toLocaleString('en-NG');
const ico = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const msOf = (s) => { if (!s) return NaN; const iso = /T\d\d:\d\d$/.test(s) ? `${s}:00+01:00` : /T/.test(s) ? `${s}+01:00` : `${s}T00:00:00+01:00`; return Date.parse(iso); };
const fmt = (ms, o) => new Date(ms).toLocaleString('en-GB', { timeZone: 'Africa/Lagos', ...o });
const longDate = (ms) => fmt(ms, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const clock = (ms) => fmt(ms, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(':00', '').toUpperCase();

export function acctHTML(a) {
  if (!a) return '';
  const gold = a.id.startsWith('building') || a.scope === 'programme';
  const grouped = a.number.replace(/(\d{4})(\d{3})(\d+)/, '$1 $2 $3');
  return `<article class="acct ${gold ? 'gold' : ''}">
    <div class="bank"><span class="badge ${gold ? 'gold' : ''}">${esc(a.label)}</span><span class="chipset" aria-hidden="true"></span></div>
    <div><small class="muted">${esc(a.bank)} · ${esc(a.currency)}</small><button class="num" data-copy="${esc(a.number)}" aria-label="Copy account number ${esc(a.number)}">${esc(grouped)}</button></div>
    <div style="font:600 15px var(--f-display)">${esc(a.name)}</div>
    <p class="muted" style="margin:0;font-size:14px">${esc(a.note || '')}</p>
    <div class="row" style="margin-top:auto"><button class="btn btn-sm copy-btn" data-copy="${esc(a.number)}">${ico('copy')}Copy number</button>${a.banner ? `<a class="btn btn-sm btn-ghost" href="${esc(a.banner)}" download>${ico('download')}Save card</a>` : ''}</div>
  </article>`;
}

const scam = (st) => `<div class="scam" role="note"><span class="ic">${ico('shield')}</span><div class="stack" style="--s:8px"><h3 class="h3">Official accounts only</h3><p class="muted" style="margin:0">${esc(st.antiScam)}</p></div></div>`;
const crumbs = (items) => `<nav class="crumbs fade-in" aria-label="Breadcrumb">${items.map(([l, h], i) => i < items.length - 1 ? `<a href="${h}">${esc(l)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(l)}</span>`).join('')}</nav>`;
const crumbLD = (base, items) => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([n, h], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: base + h })) });
const progressHTML = (raised, goal, big) => {
  const pct = goal ? Math.min(100, Math.round((raised / goal) * 1000) / 10) : 0;
  return `<div class="stack${big ? ' big-progress' : ''}" style="--s:8px"><div class="progress"><i data-pct="${pct}"></i></div><div class="goal"><span>${raised ? `${naira(raised)} raised · ${pct}%` : 'Be the first to give'}</span><span class="muted">Goal ${naira(goal)}</span></div></div>`;
};
// title helper: put the last word in the display serif italic
export const emTitle = (t) => { const w = esc(t).split(' '); if (w.length < 2) return `<em>${w[0]}</em>`; const last = w.pop(); return `${w.join(' ')} <em>${last}</em>`; };

/* ---------------- programmes ---------------- */
export function programmePage(p, { settings: st, siteUrl }) {
  const start = msOf(p.start), end = msOf(p.end) || start + 3 * 36e5;
  const multi = fmt(start, { day: 'numeric', month: 'numeric' }) !== fmt(end - 1, { day: 'numeric', month: 'numeric' });
  const dateLabel = multi && end - start > 864e5 ? `${fmt(start, { weekday: 'short', day: 'numeric', month: 'short' })} – ${longDate(end)}` : longDate(start);
  const acct = p.donation?.enabled && (st.accounts || []).find((a) => a.id === p.donation.accountId);
  const needs = (p.needs || []).filter((g) => g.items?.length).map((g) => ({ ...g, items: g.items.map((i) => Array.isArray(i) ? i : [i.item, i.qty, i.cost]) }));
  const total = needs.reduce((s, g) => s + g.items.reduce((t, i) => t + (+i[2] || 0), 0), 0);
  const url = `/programmes/${p.slug}/`;
  const art = p.banner
    ? `<div class="frame prog-banner"><img src="${esc(p.banner)}" alt="${esc(p.title)} flyer" fetchpriority="high"></div>`
    : `<div class="frame prog-banner art"><canvas class="confetti" data-confetti></canvas><div class="stack" style="--s:12px;position:relative;padding:32px"><span class="badge gold">${esc(fmt(start, { weekday: 'long' }))}</span><b class="art-date">${esc(fmt(start, { day: 'numeric' }))}<small>${esc(fmt(start, { month: 'long', year: 'numeric' }))}</small></b><span class="muted">${esc(p.venue || '')}</span></div></div>`;
  const needsHTML = needs.length ? `<section class="stack" style="--s:20px" id="needs">
      <div class="stack" style="--s:10px"><p class="eyebrow">Where your gift goes</p><h2 class="h2">The <em>breakdown</em></h2></div>
      ${needs.map((g) => { const sub = g.items.reduce((t, i) => t + (+i[2] || 0), 0); return `<div class="ledger"><h3>${esc(g.title)}</h3><table><thead><tr><th>Item</th><th>Qty</th><th class="r">Cost</th></tr></thead><tbody>${g.items.map((i) => `<tr><td>${esc(i[0])}</td><td class="muted">${esc(i[1] || '—')}</td><td class="r">${naira(i[2])}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Subtotal</td><td class="r">${naira(sub)}</td></tr></tfoot></table></div>`; }).join('')}
      <div class="ledger-total"><span>Total needed</span><b>${naira(total)}</b></div>
    </section>` : '';
  const giveHTML = acct ? `<aside class="give-panel" id="give">
      <div class="card card-body stack" style="--s:18px">
        <span class="badge gold">${ico('heart')}Support this programme</span>
        <h2 class="h3">Give towards <em>${esc(p.title)}</em></h2>
        ${progressHTML(p.donation.raised || 0, p.donation.goal || total)}
        <p class="muted" style="margin:0">This is the <b style="color:var(--text)">only</b> account for this programme.${p.donation.narration ? ` Please use the narration <b style="color:var(--text)">${esc(p.donation.narration)}</b>.` : ''}</p>
        ${acctHTML(acct)}
        <a class="btn btn-sm" target="_blank" rel="noopener" href="https://wa.me/${esc(st.whatsapp)}?text=${encodeURIComponent(`Hello ACFM FUTA, I have given towards ${p.title}. Here is my proof of payment:`)}">${ico('whatsapp')}Send proof of payment</a>
        <p class="ph-note" style="margin:0">Only pay into accounts shown on acfmfuta.org. If anyone sends you a different number for this programme, it is a scam.</p>
      </div>
    </aside>` : '';
  const body = `<div data-prog-page data-slug="${esc(p.slug)}" data-start="${start}" data-end="${end}">
<section class="page-hero prog-hero"><div class="wrap split" style="align-items:center">
  <div class="stack" style="--s:20px">
    ${crumbs([['Home', '/'], ['Programmes', '/programmes/'], [p.title, url]])}
    <div class="row fade-in" style="--d:1"><span class="badge" data-rel="${start}"></span>${p.theme ? `<span class="badge gold">${esc(p.theme)}</span>` : ''}</div>
    <h1 class="h1 fade-in" style="--d:2">${emTitle(p.title)}</h1>
    <p class="lead fade-in" style="--d:3">${esc(p.summary || '')}</p>
    <div class="meta-list fade-in" style="--d:4"><div>${ico('cal')}<span>${esc(dateLabel)}</span></div>${p.hideTime ? '' : `<div>${ico('clock')}<span>${esc(p.timeLabel || clock(start))}</span></div>`}<div>${ico('pin')}<span>${esc(p.venue || '')}</span></div></div>
    <div class="ended-note" hidden>${ico('check')}<span>This programme has ended. Thank you to everyone who took part. <a href="/programmes/">See what's coming up</a>.</span></div>
    <div class="countdown fade-in" style="--d:5" data-countdown="${start}"></div>
    <div class="row fade-in" style="--d:6">
      <button class="btn btn-primary" data-page-remind>${ico('bell')}Remind me</button>
      ${acct ? `<a class="btn btn-gold" href="#give">${ico('heart')}Donate</a>` : ''}
      <button class="btn btn-icon" data-share data-title="${esc(p.title)}" aria-label="Share this programme">${ico('share')}</button>
    </div>
  </div>
  <div class="reveal-scale">${art}</div>
</div></section>
<section class="section tight"><div class="wrap prog-layout${acct ? '' : ' solo'}">
  <div class="stack" style="--s:40px">
    ${p.html ? `<div class="article" style="max-width:none">${p.html}</div>` : ''}
    ${(p.photos || []).length ? `<section class="stack" style="--s:20px"><div class="stack" style="--s:10px"><p class="eyebrow">From last time</p><h2 class="h2">Moments we <em>treasure</em></h2></div><div class="prog-photos">${p.photos.map((ph) => `<a href="${esc(ph)}" target="_blank" rel="noopener" class="frame"><img src="${esc(ph)}" alt="${esc(p.title)} photo" loading="lazy"></a>`).join('')}</div></section>` : ''}
    ${needsHTML}
  </div>
  ${giveHTML}
</div></section>
</div>`;
  const ld = [{
    '@context': 'https://schema.org', '@type': 'Event', name: p.title, description: p.summary || '', startDate: new Date(start).toISOString(), endDate: new Date(end).toISOString(),
    eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: p.venue || 'ACFM FUTA', address: { '@type': 'PostalAddress', streetAddress: p.venue || '', addressLocality: 'Akure', addressCountry: 'NG' } },
    image: p.banner ? [siteUrl + p.banner] : [siteUrl + '/assets/uploads/banners/upcoming-programme.webp'],
    organizer: { '@type': 'Organization', name: 'All Christian Fellowship Ministry, FUTA Assembly', url: siteUrl },
    isAccessibleForFree: true,
  }, { '@context': 'https://schema.org', ...crumbLD(siteUrl, [['Home', '/'], ['Programmes', '/programmes/'], [p.title, url]]) }];
  return { body, url, end, meta: { title: `${p.title} — ACFM FUTA`, desc: (p.summary || p.title).slice(0, 158), nav: 'programmes', image: p.banner || '/assets/uploads/banners/upcoming-programme.webp', ogType: 'website', jsonld: ld } };
}

/* ---------------- building project ---------------- */
const BNAV = [['Overview', '/building/'], ['Plans & designs', '/building/plans/'], ['Budget breakdown', '/building/budget/']];
const bnav = (cur) => `<nav class="subnav" aria-label="Building project">${BNAV.map(([l, h]) => `<a href="${h}"${h === cur ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;
const giveBlock = (st) => {
  const accts = (st.accounts || []).filter((a) => a.id.startsWith('building'));
  return `<section class="section tight" id="give"><div class="wrap stack" style="--s:28px">
    <div class="sec-head" style="margin:0"><div class="stack"><p class="eyebrow">Building accounts</p><h2 class="h2">Give towards the <em>building</em></h2></div>
    <a class="btn btn-sm" href="/assets/uploads/building/building-account-card.webp" download>${ico('download')}Save the account card</a></div>
    <div class="grid g-2">${accts.map(acctHTML).join('')}</div>
    ${scam(st)}
  </div></section>`;
};
export function buildingPages(b, { settings: st, siteUrl }) {
  const mat = (b.materials || []).map((m) => Array.isArray(m) ? m : [m.item, m.qty, m.unitPrice, m.total]), work = (b.workmanship || []).map((w) => Array.isArray(w) ? w : [w.item, w.cost]);
  const matT = mat.reduce((s, m) => s + (+m[3] || 0), 0), workT = work.reduce((s, w) => s + (+w[1] || 0), 0);
  const hero = (b.renders || [])[0];
  const out = [];
  // overview
  out.push({
    url: '/building/',
    meta: { title: 'Building Project — ACFM FUTA', desc: `Help build the new ACFM FUTA church. ${naira(b.raised)} raised of ${naira(b.goal)}. Wema Bank — Naira 0437985530, Dollar 0622047801.`, nav: 'building', image: hero?.image, jsonld: [{ '@context': 'https://schema.org', ...crumbLD(siteUrl, [['Home', '/'], ['Building project', '/building/']]) }] },
    body: `<section class="b-hero"><div class="b-frame">
  <img class="b-bg" src="${esc(hero?.image || '')}" srcset="/assets/uploads/building/render-front-left-sm.webp 800w, ${esc(hero?.image || '')} 1600w" sizes="100vw" alt="${esc(hero?.caption || 'Proposed church building')}" fetchpriority="high">
  <div class="b-shade" aria-hidden="true"></div>
  <div class="b-in">
    ${crumbs([['Home', '/'], ['Building project', '/building/']])}
    <h1 class="hero-title" style="font-size:clamp(46px,7vw,110px)"><span class="line"><span style="--d:0">Arise and</span></span><span class="line"><span style="--d:1"><em>build.</em></span></span></h1>
    <p class="hero-sub fade-in" style="--d:3">${esc(b.scripture)}</p>
    <div class="b-raise fade-in" style="--d:4">${b.showProgress ? progressHTML(b.raised, b.goal, true) : ''}</div>
    <div class="row fade-in" style="--d:5"><a class="btn btn-light" href="#give">${ico('heart')}Give now</a><a class="btn btn-glass" href="/building/plans/">See the plans${ico('arrow')}</a></div>
  </div>
</div></section>
<div class="wrap" style="margin-top:28px">${bnav('/building/')}</div>
<section class="section tight"><div class="wrap split">
  <div class="stack" style="--s:20px">
    <p class="eyebrow reveal">The vision</p>
    <h2 class="h2 reveal">A house for <em>His glory</em> at FUTA Southgate</h2>
    <p class="lead reveal">${esc(b.description)}</p>
    <div class="b-stats reveal">
      <div><b>${naira(b.raised)}</b><small>raised so far</small></div>
      <div><b>${naira(b.goal)}</b><small>target</small></div>
      <div><b>${naira(Math.max(0, b.goal - b.raised))}</b><small>still needed</small></div>
    </div>
  </div>
  <div class="b-renders reveal-scale">${(b.renders || []).map((r, i) => `<a href="${esc(r.image)}" class="frame" target="_blank" rel="noopener" style="--i:${i}"><img src="${esc(r.image)}" alt="${esc(r.caption)}" loading="lazy"><span>${esc(r.caption)}</span></a>`).join('')}</div>
</div></section>
<section class="section tight"><div class="wrap grid g-2">
  <a class="card hover b-link reveal" href="/building/plans/"><img src="${esc((b.plans || [])[1]?.image || '')}" alt="" loading="lazy"><div class="card-body stack" style="--s:8px"><p class="eyebrow">Plans &amp; designs</p><h3 class="h3">Site plan, ground floor and gallery</h3><span class="link-arrow">View the plans${ico('arrow')}</span></div></a>
  <a class="card hover b-link reveal" href="/building/budget/"><div class="b-figure"><small>Rough estimate</small><b>${naira(matT + workT)}</b><span>${mat.length} materials · ${work.length} work items</span></div><div class="card-body stack" style="--s:8px"><p class="eyebrow">Budget breakdown</p><h3 class="h3">Every material and every job, itemised</h3><span class="link-arrow">See the breakdown${ico('arrow')}</span></div></a>
</div></section>
${giveBlock(st)}`,
  });
  // plans
  out.push({
    url: '/building/plans/',
    meta: { title: 'Plans & Designs — Building Project — ACFM FUTA', desc: 'Site plan, ground floor and first floor (gallery) plans for the new ACFM FUTA church building.', nav: 'building', image: (b.plans || [])[0]?.image, jsonld: [{ '@context': 'https://schema.org', ...crumbLD(siteUrl, [['Home', '/'], ['Building project', '/building/'], ['Plans & designs', '/building/plans/']]) }] },
    body: `<section class="page-hero"><div class="wrap stack">
  ${crumbs([['Home', '/'], ['Building project', '/building/'], ['Plans & designs', '/building/plans/']])}
  <h1 class="h1 fade-in" style="--d:1">Plans &amp; <em>designs</em></h1>
  <p class="lead fade-in" style="--d:2">See what we are building: the site layout, the main church hall on the ground floor and the gallery above it. Tap any plan to open it full size.</p>
  ${bnav('/building/plans/')}
</div></section>
<section class="section tight"><div class="wrap stack" style="--s:clamp(48px,7vw,90px)">
  ${(b.plans || []).map((pl, i) => `<figure class="plan reveal${i % 2 ? ' flip' : ''}"><a href="${esc(pl.image)}" target="_blank" rel="noopener" class="frame plan-img"><img src="${esc(pl.image)}" alt="${esc(pl.title)}" loading="lazy"></a><figcaption class="stack" style="--s:12px"><span class="num-tag">0${i + 1}</span><h2 class="h2">${emTitle(pl.title)}</h2><p class="lead">${esc(pl.caption)}</p></figcaption></figure>`).join('')}
  <div class="b-renders wide reveal">${(b.renders || []).map((r) => `<a href="${esc(r.image)}" class="frame" target="_blank" rel="noopener"><img src="${esc(r.image)}" alt="${esc(r.caption)}" loading="lazy"><span>${esc(r.caption)}</span></a>`).join('')}</div>
</div></section>
${giveBlock(st)}`,
  });
  // budget
  const ledger = (title, head, rows, total) => `<div class="ledger reveal"><h3>${title}</h3><div class="ledger-scroll"><table><thead><tr>${head.map((h, i) => `<th${i >= head.length - 2 && i > 0 ? ' class="r"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody><tfoot><tr><td colspan="${head.length - 1}">Total</td><td class="r">${naira(total)}</td></tr></tfoot></table></div></div>`;
  out.push({
    url: '/building/budget/',
    meta: { title: 'Budget Breakdown — Building Project — ACFM FUTA', desc: `Itemised materials and workmanship for the ACFM FUTA church building. Target ${naira(b.goal)}.`, nav: 'building', image: hero?.image, jsonld: [{ '@context': 'https://schema.org', ...crumbLD(siteUrl, [['Home', '/'], ['Building project', '/building/'], ['Budget breakdown', '/building/budget/']]) }] },
    body: `<section class="page-hero"><div class="wrap stack">
  ${crumbs([['Home', '/'], ['Building project', '/building/'], ['Budget breakdown', '/building/budget/']])}
  <h1 class="h1 fade-in" style="--d:1">Budget <em>breakdown</em></h1>
  <p class="lead fade-in" style="--d:2">Every block, bar and bag of cement, and every job, so you can see exactly what your gift builds.</p>
  ${bnav('/building/budget/')}
</div></section>
<section class="section tight"><div class="wrap stack" style="--s:28px">
  <div class="b-summary reveal">
    <div><small>Raised so far</small><b>${naira(b.raised)}</b></div>
    <div><small>Target</small><b>${naira(b.goal)}</b></div>
    <div><small>Still needed</small><b>${naira(Math.max(0, b.goal - b.raised))}</b></div>
  </div>
  ${b.showProgress ? `<div class="reveal">${progressHTML(b.raised, b.goal, true)}</div>` : ''}
  <div class="stack reveal" style="--s:10px;margin-top:20px"><p class="eyebrow">${esc(b.estimateTitle || 'Rough estimate')}</p><p class="muted" style="margin:0;max-width:70ch">${esc(b.estimateNote || '')}</p></div>
  ${ledger('Materials', ['#', 'Material', 'Quantity', 'Unit price', 'Total'], mat.map((m, i) => `<tr><td class="dim">${i + 1}</td><td>${esc(m[0])}</td><td class="muted">${esc(m[1] || '—')}</td><td class="r muted">${m[2] ? naira(m[2]) : '—'}</td><td class="r">${naira(m[3])}</td></tr>`).join(''), matT)}
  ${ledger('Workmanship', ['#', 'Nature of work', 'Cost'], work.map((w, i) => `<tr><td class="dim">${i + 1}</td><td>${esc(w[0])}</td><td class="r">${naira(w[1])}</td></tr>`).join(''), workT)}
  <div class="ledger-total reveal"><span>Materials ${naira(matT)} + workmanship ${naira(workT)}</span><b>${naira(matT + workT)}</b></div>
</div></section>
${giveBlock(st)}`,
  });
  return out;
}

/* ---------------- sermon excerpts (sub page of sermons) ---------------- */
export function excerptsPage(list, { siteUrl }) {
  const series = [...new Set(list.map((e) => e.series).filter(Boolean))];
  const url = '/sermons/excerpts/';
  return {
    url,
    meta: { title: 'Sermon Excerpts — ACFM FUTA', desc: 'Key points from recent ACFM FUTA messages, as shareable graphics.', nav: 'sermons', image: list[0]?.image, jsonld: [{ '@context': 'https://schema.org', ...crumbLD(siteUrl, [['Home', '/'], ['Sermons', '/sermons/'], ['Sermon excerpts', url]]) }] },
    body: `<section class="page-hero"><div class="wrap stack">
  ${crumbs([['Home', '/'], ['Sermons', '/sermons/'], ['Sermon excerpts', url]])}
  <h1 class="h1 fade-in" style="--d:1">Sermon <em>excerpts</em></h1>
  <p class="lead fade-in" style="--d:2">The heart of each message in one picture. Tap any excerpt to open it, then save it or share it with someone who needs the Word today.</p>
  ${series.length > 1 ? `<div class="row fade-in" style="--d:3" data-ex-filter><button class="chip" aria-pressed="true" data-ex="">All</button>${series.map((s) => `<button class="chip" aria-pressed="false" data-ex="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
</div></section>
<section class="section tight"><div class="wrap">
  <div class="ex-grid">${list.map((e, i) => `<figure class="ex-card reveal" style="--i:${i % 6}" data-series="${esc(e.series || '')}"><button class="ex-open" data-ex-open="${esc(e.image)}" data-title="${esc(e.title)}" aria-label="Open ${esc(e.title)}"><img src="${esc(e.thumb || e.image)}" alt="${esc(e.title)}${e.preacher ? ` — ${esc(e.preacher)}` : ''}" loading="lazy" width="420" height="524"></button><figcaption><b>${esc(e.title)}</b><small>${esc([e.preacher, e.series].filter(Boolean).join(' · '))}</small></figcaption></figure>`).join('')}</div>
</div></section>`,
  };
}
