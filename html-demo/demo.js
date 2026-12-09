/* ACFM FUTA, step by step: the site and the app drawn live in HTML.

   Every step draws the real site (its markup from ref-markup.json and its
   CSS, scoped, in site.css) at 1200 × 750, and sets each moving part from
   t alone, seconds into the step. Times are named at the top of each
   step, so the choreography reads like a script and can be retimed in
   one place. Built on HTMLDemo (step-window.js). */
(function () {
  const { ease, typed, glide, held, mount } = HTMLDemo;
  const M = window.ACX_MARKUP;
  const ICONS = window.ACX_ICONS;
  const A = window.ACX_ASSETS || 'assets/';
  const lerp = (a, b, k) => a + (b - a) * k;
  const icon = (id) => `<svg aria-hidden="true"><use href="#i-${id}"></use></svg>`;

  // ---------- measuring ----------
  // Where an element sits on the 1200 × 750 stage, whatever the window's
  // size: its box over the stage's, divided by the stage's scale.
  function box(el) {
    const stage = el.closest('.hd-stage');
    const s = stage.getBoundingClientRect();
    const k = s.width / 1200;
    const r = el.getBoundingClientRect();
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k };
  }
  // Where a hand lands on it: 55% across, 60% down.
  function aim(el, fx = 0.55, fy = 0.6) {
    const b = box(el);
    return [b.x + b.w * fx, b.y + b.h * fy];
  }
  // How far to scroll the page so `el` sits `top` px below the viewport's top.
  function scrollTo(el, top) {
    const page = el.closest('.acx-scroll');
    let y = 0;
    for (let n = el; n && n !== page; n = n.offsetParent) y += n.offsetTop;
    return Math.max(0, y - top);
  }

  // ---------- the site's pages, as the real markup ----------
  const header = (nav) =>
    M.header.replace(' aria-current="page"', '').replace(`data-acx-nav="${nav}"`, `data-acx-nav="${nav}" aria-current="page"`);
  const MARQUEE = ['Glorious Sunday Service', 'Bible Study', 'Prayer Meeting', 'Miracle Overflow', 'Festival of Deliverance', 'PrayerFest Sunday', 'Thanksgiving Sunday', 'Youth Prays'];
  const marquee = `<div class="marquee" aria-hidden="true"><div class="marquee-track">${[...MARQUEE, ...MARQUEE].map((s) => `<span>${s}</span>`).join('')}</div></div>`;
  // The Efzy chat: the real panel with the typing bubble put back in
  // between the question and the answer, and the question not yet sent.
  const TYPING = `<div class="efzy-msg bot acx-typing"><img src="${A}img/efzy-sm.webp" alt="" width="28" height="28"><div class="efzy-b"><span class="efzy-typing"><i></i><i></i><i></i></span></div></div>`;
  const panel = M.efzy
    .replace('<div class="efzy-msg bot"><img', '<div class="efzy-msg bot acx-hi"><img')
    .replace('<div class="efzy-msg me">', '<div class="efzy-msg me acx-ask">')
    .replace(/(<\/div><\/div>)(<div class="efzy-msg bot"><img)/, `$1${TYPING}<div class="efzy-msg bot acx-answer"><img`)
    .replace('<section class="efzy-panel"', '<section class="efzy-panel" style="display:none"')
    .replace('<input ', '<input value="" ');
  const efzy = `<div class="efzy">${M.fab.replace('aria-expanded="true"', 'aria-expanded="false"')}${panel}</div>`;
  const site = (nav, page, over = '') =>
    `<div class="acx-site">${ICONS}<div class="ambient" aria-hidden="true"><div class="grid-lines"></div></div>${header(nav)}<div class="acx-scroll">${page}<div style="height:400px"></div></div>${efzy}${over}</div>`;

  const HOME = M.hero + marquee + M.weekly;
  // The Give page's own opening (site/pages/give.html), so the page scrolls as far as the real one.
  const GIVE_HERO = `<section class="page-hero"><div class="wrap split"><div class="stack" style="--s:20px"><p class="eyebrow fade-in">Offering time · Blessing time</p><h1 class="h1 fade-in" style="--d:1">Give <em>cheerfully</em></h1><p class="quote fade-in" style="--d:2;font-size:clamp(22px,2.6cqw,32px)">“Every man according as he purposeth in his heart, so let him give… for God loveth a cheerful giver.”</p><p class="muted fade-in" style="--d:3">2 Corinthians 9:7</p></div><div class="frame fade-in" style="--d:2;aspect-ratio:16/9"><img src="${A}uploads/banners/give-page.webp" alt=""></div></div></section>`;
  const GIVE = GIVE_HERO + `<section class="section tight"><div class="wrap stack" style="--s:28px">${M.scam.replace('<p class="muted" data-acx-antiscam=""></p>', '<p class="muted">ACFM FUTA will never ask you to pay into any account other than the ones listed on this page. No pastor, worker or member will privately send you a different account number, ask for your card details or OTP, or ask you to pay for prayers or miracles. If anyone does, it is a scam — please report it to us immediately on WhatsApp.</p>')}${M.accounts}<div class="purpose">${icon('sparkle')}<p><b>One main account for everything.</b> Use the Wema Bank main account for offerings, tithes, donations and seeds of faith, and <b>state the purpose in your transfer narration</b> (for example: OFFERING, TITHE, DONATION or SEED OF FAITH).</p></div><p class="ph-note">Tip: tap an account number to copy it, then paste it into your bank app. After you give, you can send your proof of payment to us on WhatsApp so we can acknowledge it.</p></div></section>`;
  const MODAL = M.modal.replace('class="modal open"', 'class="modal"');
  const TOAST = '<div class="toast" role="status">Copied 0248124607</div>';

  // Shared drawing: the page's scroll, and the header as app.js runs it:
  // frosted past 20 px, and slid away (0.5 s) once the page scrolls down
  // past 400 px. `hideAt` is when that slide starts, in step seconds.
  function scroll($, y, t = 0, hideAt = Infinity) {
    $('.acx-scroll').style.transform = `translateY(${-y}px)`;
    const h = $('.site-header');
    h.classList.toggle('scrolled', y > 20);
    h.style.transform = `translateY(${-100 * ease(t, hideAt, hideAt + 0.5)}%)`;
  }
  // When an eased scroll from a to b over [t0, t1] first passes 400 px.
  function passes400(a, b, t0, t1) {
    for (let t = t0; t <= t1; t += 0.02) if (lerp(a, b, ease(t, t0, t1)) > 400) return t;
    return Infinity;
  }
  const hover = (el, on) => el.classList.toggle('acx-hover', !!on);

  // ---------- 1. Open the site ----------
  // The hero's own entrance (the lines rise, the rest fades up), then a
  // scroll down to the weekly services.
  const S1 = { CURSOR_IN: 2.5, CURSOR_AT: 3.2, SCROLL_FROM: 3.6, SCROLL_TO: 5.6 };
  function drawOpen(t, $) {
    const stage = $('.acx-site');
    $('.hero-bg').style.transform = `scale(${lerp(1.08, 1, ease(t, 0, 2.4))})`;
    stage.querySelectorAll('.hero-title .line > span').forEach((s, i) => {
      s.style.transform = `translateY(${lerp(108, 0, ease(t, 0.2 + i * 0.12, 1.3 + i * 0.12))}%)`;
    });
    stage.querySelectorAll('.hero2 .fade-in').forEach((el) => {
      const d = Number(el.style.getPropertyValue('--d')) || 0;
      const k = ease(t, 0.4 + d * 0.12, 1.4 + d * 0.12);
      el.style.opacity = k;
      el.style.transform = `translateY(${lerp(18, 0, k)}px)`;
    });
    $('.marquee-track').style.transform = `translateX(${-t * 40}px)`;
    const target = scrollTo($('.glass-stage'), 110);
    const hideAt = passes400(0, target, S1.SCROLL_FROM, S1.SCROLL_TO);
    scroll($, lerp(0, target, ease(t, S1.SCROLL_FROM, S1.SCROLL_TO)), t, hideAt);
    if (t < S1.CURSOR_IN) return {};
    return { cursor: glide(t, [[0, 0, 1060, 720], [S1.CURSOR_IN, S1.CURSOR_AT, 700, 430]]) };
  }

  // ---------- 2. Remind me ----------
  // Remind me on Sunday's card opens the site's reminder dialog.
  const S2 = { TO_BTN: [0.3, 1.0], CLICK: 1.4, OPEN: [1.5, 2.1], TO_CAL: [2.5, 3.2], SHINE: [3.3, 4.2] };
  function drawRemind(t, $) {
    scroll($, scrollTo($('.glass-stage'), 110), 1, 0);
    $('.marquee-track').style.transform = `translateX(${-(6.5 + t) * 40}px)`;
    const btn = $('[data-acx-remind="sunday"]');
    const open = t >= S2.CLICK + 0.08;
    const modal = $('.modal');
    const k = ease(t, ...S2.OPEN);
    modal.style.opacity = k;
    modal.style.visibility = open ? 'visible' : 'hidden';
    $('.modal-inner').style.transform = `scale(${lerp(0.96, 1, k)})`;
    const cal = $('.modal .btn-primary');
    const onBtn = t >= S2.TO_BTN[1] && t < S2.TO_CAL[0];
    hover(btn, onBtn && !open);
    btn.classList.toggle('acx-press', held(t, S2.CLICK));
    hover(cal, t >= S2.TO_CAL[1]);
    cal.style.setProperty('--acx-shine', `${lerp(-120, 120, ease(t, ...S2.SHINE))}%`);
    const [bx, by] = aim(btn);
    const [cx, cy] = aim(cal, 0.5, 0.6);
    return { cursor: glide(t, [[0, 0, 700, 430], [...S2.TO_BTN, bx, by], [...S2.TO_CAL, cx, cy]], [S2.CLICK]) };
  }

  // ---------- 3. Copy the account ----------
  // Copy number on the main account: the button turns to Copied and the
  // site's own toast confirms the number.
  const S3 = { SCROLL: [0.2, 1.2], TO_BTN: [1.0, 1.6], CLICK: 2.0, TOAST: [2.1, 2.5] };
  function drawCopy(t, $) {
    const from = scrollTo($('.scam'), 130);
    const to = scrollTo($('[data-acx-accounts]'), 36);
    scroll($, lerp(from, to, ease(t, ...S3.SCROLL)), t, Math.max(S3.SCROLL[0], passes400(from, to, ...S3.SCROLL)));
    const btn = $('[data-acx-accounts] .copy-btn');
    const copied = t >= S3.CLICK + 0.08;
    btn.dataset.copied = copied ? 'true' : '';
    btn.innerHTML = copied ? `${icon('check')}Copied` : `${icon('copy')}Copy number`;
    hover(btn, t >= S3.TO_BTN[1] && !copied);
    btn.classList.toggle('acx-press', held(t, S3.CLICK));
    const toast = $('.toast');
    const k = ease(t, ...S3.TOAST);
    toast.style.opacity = k;
    toast.style.transform = `translate(-50%, ${lerp(30, 0, k)}px)`;
    const [bx, by] = aim(btn);
    return { cursor: glide(t, [[0, 0, 640, 430], [...S3.TO_BTN, bx, by]], [S3.CLICK]) };
  }

  // ---------- 4. Ask Efzy ----------
  // The church assistant answers with the church's address.
  const ASK = 'Where are you located?';
  const S4 = { TO_FAB: [0.2, 0.9], OPEN: 1.2, TO_INPUT: [1.8, 2.3], FOCUS: 2.5, TYPE: [2.7, 3.6], TO_SEND: [3.7, 4.0], SEND: 4.2, THINK: 4.45, ANSWER: 5.6, AWAY: 6.4 };
  function drawEfzy(t, $) {
    scroll($, scrollTo($('[data-acx-accounts]'), 36), 1, 0);
    const fab = $('.efzy-fab');
    const panel = $('.efzy-panel');
    const open = t >= S4.OPEN + 0.06;
    $('.efzy').classList.toggle('open', open);
    fab.setAttribute('aria-expanded', open);
    hover(fab, t >= S4.TO_FAB[1] && !open);
    panel.style.display = open ? '' : 'none';
    const k = ease(t, S4.OPEN + 0.06, S4.OPEN + 0.5);
    panel.style.opacity = k;
    panel.style.transform = `translateY(${lerp(14, 0, k)}px) scale(${lerp(0.94, 1, k)})`;
    const input = $('.efzy-form input');
    const sent = t >= S4.SEND + 0.05;
    const focused = t >= S4.FOCUS;
    input.value = sent ? '' : typed(ASK, t, ...S4.TYPE);
    input.classList.toggle('acx-focus', focused);
    const msg = (sel, at) => {
      const el = $(sel);
      el.style.display = t >= at ? '' : 'none';
      const m = ease(t, at, at + 0.35);
      el.style.opacity = m;
      el.style.transform = `translateY(${lerp(10, 0, m)}px)`;
    };
    msg('.acx-ask', S4.SEND + 0.05);
    msg('.acx-answer', S4.ANSWER);
    const typing = $('.acx-typing');
    typing.style.display = t >= S4.THINK && t < S4.ANSWER ? '' : 'none';
    // The three dots bob in turn, each a pure function of t.
    for (let i = 1; i <= 3; i++) {
      const p = (((t - i * 0.15) % 1) + 1) % 1;
      typing.style.setProperty(`--acx-d${i}`, p < 0.3 ? lerp(0.3, 1, p / 0.3) : p < 0.6 ? lerp(1, 0.3, (p - 0.3) / 0.3) : 0.3);
    }
    const log = $('.efzy-log');
    log.scrollTop = log.scrollHeight;
    const [fx, fy] = aim(fab, 0.5, 0.5);
    const [ix, iy] = open ? aim(input, 0.3, 0.55) : [fx, fy];
    const send = $('.efzy-form button');
    const [sx, sy] = open ? aim(send, 0.5, 0.55) : [fx, fy];
    const c = glide(t, [[0, 0, 420, 430], [...S4.TO_FAB, fx, fy], [...S4.TO_INPUT, ix, iy], [...S4.TO_SEND, sx, sy]], [S4.OPEN, S4.FOCUS, S4.SEND]);
    c.hide = t >= S4.AWAY;
    return { cursor: c };
  }

  // ---------- 5. Open the app ----------
  // ACFM FUTA on Android: tap the icon, the splash, the app's home, and
  // its menu.
  const S5 = { TAP_ICON: 0.8, SPLASH: [1.0, 1.25], SPLASH_OUT: [2.2, 2.5], TOUCH_MENU: 3.1, TAP_MENU: 3.6, MENU: [3.65, 3.95] };
  const PHONE_HOME = `<div class="acx-home">${['', '', '', '', '', 'acfm', '', ''].map((a) => (a ? `<span class="acx-home-app"><img src="${A}img/icon-512.png" alt="">ACFM FUTA</span>` : '<span class="acx-home-app acx-ghost"><b></b><span></span></span>')).join('')}</div>`;
  const APP_HTML = `<div class="acx-app">
    <div class="acx-app-copy">
      <img src="${A}img/icon-512.png" alt="">
      <h2>ACFM FUTA</h2>
      <p>The app for Android, with shortcuts to</p>
      <div class="acx-app-short"><span>${icon('radio')}Watch live</span><span>${icon('heart')}Give</span><span>${icon('head')}Sermons</span></div>
    </div>
    <div class="acx-phone"><div class="acx-screen-clip"><div class="acx-screen">
      <div class="acx-status"><span>8:45</span><i></i></div>
      <div class="acx-site">${ICONS}<div class="ambient" aria-hidden="true"><div class="grid-lines"></div></div>${header('home')}<div class="acx-scroll">${M.hero}</div>${M.mmenu}${efzy}</div>
      <div class="acx-splash"><img src="${A}img/icon-512.png" alt=""></div>
      ${PHONE_HOME}
    </div></div></div>
    <span class="acx-touch"></span>
  </div>`;
  function drawApp(t, $) {
    const home = $('.acx-home');
    const launched = t >= S5.TAP_ICON + 0.2;
    home.style.opacity = 1 - ease(t, S5.TAP_ICON + 0.2, S5.SPLASH[1]);
    home.style.display = t >= S5.SPLASH[1] ? 'none' : '';
    const splash = $('.acx-splash');
    splash.style.opacity = launched ? 1 - ease(t, ...S5.SPLASH_OUT) : 0;
    splash.style.display = t >= S5.SPLASH_OUT[1] ? 'none' : '';
    $('.acx-splash img').style.transform = `scale(${lerp(0.85, 1, ease(t, ...S5.SPLASH))})`;
    const site = $('.acx-screen .acx-site');
    const open = t >= S5.TAP_MENU + 0.05;
    site.classList.toggle('menu-open', open);
    const menu = $('.mobile-menu');
    const k = ease(t, ...S5.MENU);
    menu.style.opacity = k;
    menu.style.visibility = open ? 'visible' : 'hidden';
    menu.querySelectorAll(':scope > a').forEach((a, i) => {
      const m = ease(t, S5.MENU[0] + 0.05 + i * 0.035, S5.MENU[0] + 0.65 + i * 0.035);
      a.style.opacity = m;
      a.style.transform = `translateY(${lerp(16, 0, m)}px)`;
    });
    // The finger: a touch mark that lands, presses and lifts.
    const touch = $('.acx-touch');
    const icn = $('.acx-home-app img');
    const [ix, iy] = launched ? [0, 0] : aim(icn, 0.5, 0.5);
    const [mx, my] = aim($('.acx-screen .menu-btn'), 0.5, 0.5);
    let x, y, show, press;
    if (t < S5.TAP_ICON + 0.35) {
      [x, y] = [ix, iy];
      show = ease(t, 0.3, 0.55) * (1 - ease(t, S5.TAP_ICON + 0.15, S5.TAP_ICON + 0.35));
      press = held(t, S5.TAP_ICON, 0.2);
    } else {
      [x, y] = [mx, my];
      show = ease(t, S5.TOUCH_MENU, S5.TOUCH_MENU + 0.25) * (1 - ease(t, S5.TAP_MENU + 0.2, S5.TAP_MENU + 0.45));
      press = held(t, S5.TAP_MENU, 0.2);
    }
    touch.style.left = `${x}px`;
    touch.style.top = `${y}px`;
    touch.style.opacity = show;
    touch.style.transform = `scale(${press ? 0.8 : 1})`;
    return {};
  }

  const STEPS = [
    { id: 'open', name: 'Open the site', dur: 6.5, html: site('home', HOME), draw: drawOpen },
    { id: 'remind', name: 'Remind me', dur: 6.5, html: site('home', HOME, MODAL), draw: drawRemind },
    { id: 'copy', name: 'Copy the account', dur: 5.5, html: site('', GIVE, TOAST), draw: drawCopy },
    { id: 'efzy', name: 'Ask Efzy', dur: 8, html: site('', GIVE), draw: drawEfzy },
    { id: 'app', name: 'Open the app', dur: 7, html: APP_HTML, draw: drawApp },
  ];

  // Pictures for every step load once, up front, so no step starts with
  // empty boxes on a cold cache.
  ['uploads/banners/hero-banner.webp', 'uploads/gallery/acfm-030.webp', 'img/efzy.webp', 'img/efzy-sm.webp', 'img/icon-512.png'].forEach((src) => {
    new Image().src = A + src;
  });

  const el = document.getElementById('acx-demo');
  const demo = mount(el, { steps: STEPS, tabs: ['acfmfuta.org'], label: 'ACFM FUTA website and app' });
  window.__hd = demo;

  // ---------- the controls under the window ----------
  const scrub = document.getElementById('acx-scrub');
  if (!scrub) return;
  const time = document.getElementById('acx-time');
  const playBtn = document.getElementById('acx-play');
  const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const show = (s) => {
    scrub.value = Math.round((s.elapsed / s.total) * 1000);
    time.textContent = fmt(s.elapsed);
    playBtn.textContent = s.paused ? 'Play' : 'Pause';
    playBtn.setAttribute('aria-label', s.paused ? 'Play' : 'Pause');
    playBtn.hidden = s.still;
  };
  demo.onChange(show);
  scrub.addEventListener('input', () => {
    const s = demo.state();
    if (!s.paused) demo.pause();
    demo.seek((scrub.value / 1000) * s.total);
  });
  playBtn.addEventListener('click', () => (demo.state().paused ? demo.resume() : demo.pause()));
  // The engine renders before onChange is hooked up: draw the controls now.
  show(demo.state());
})();
