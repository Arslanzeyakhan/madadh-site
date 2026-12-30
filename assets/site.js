(function () {
  'use strict';

  var doc = document;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  doc.documentElement.classList.add('js');

  doc.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* Chrome height: header + any visible cookie notice. The hero fills the rest of the first screen
     so its controls are never pushed below the fold. */
  var setChrome = function () {
    var heroEl = doc.getElementById('hero');
    var head = doc.querySelector('.site-header');
    var h;
    if (heroEl) {
      /* the hero's own offset from the top of the document is exactly the chrome above it */
      h = heroEl.getBoundingClientRect().top + (window.scrollY || window.pageYOffset || 0);
    } else {
      h = head ? head.getBoundingClientRect().height : 73;
    }
    doc.documentElement.style.setProperty('--chrome-h', Math.round(h) + 'px');
  };
  setChrome();
  window.addEventListener('resize', setChrome);
  window.addEventListener('load', setChrome);
  if (window.ResizeObserver) {
    var headEl = doc.querySelector('.site-header');
    var bannerEl = doc.getElementById('cookie-banner');
    var ro = new ResizeObserver(setChrome);
    if (headEl) { ro.observe(headEl); }
    if (bannerEl) { ro.observe(bannerEl); }
  }

  /* Scroll reveal */
  var revealEls = doc.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        /* Reveal when in view, or when a jump link has already scrolled past it. */
        if (en.isIntersecting || en.boundingClientRect.top < 0) {
          en.target.classList.add('is-in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    /* After any jump or fast scroll, catch anything left above the viewport. */
    var settle = function () {
      revealEls.forEach(function (el) {
        if (el.classList.contains('is-in')) { return; }
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.96) { el.classList.add('is-in'); io.unobserve(el); }
      });
    };
    window.addEventListener('hashchange', function () { window.setTimeout(settle, 60); });
    window.addEventListener('scroll', function () { window.setTimeout(settle, 80); }, { passive: true });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Mobile navigation */
  var toggle = doc.querySelector('.nav-toggle');
  var nav = doc.getElementById('primary-nav');
  function setNav(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
  }
  if (toggle && nav) {
    toggle.addEventListener('click', function () { setNav(!nav.classList.contains('is-open')); });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setNav(false); toggle.focus(); }
    });
  }

  /* Generic WAI-ARIA tabs with arrow keys (services showcase) */
  doc.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var svcWorld = tablist.closest ? tablist.closest('.svc-world') : null;
    var card = svcWorld ? svcWorld.querySelector('.svc-card') : null;
    var counter = doc.getElementById('svc-count');
    var bar = doc.getElementById('svc-progress');
    var select = function (tab, moveFocus) {
      var idx = tabs.indexOf(tab);
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) { panel.hidden = !on; }
      });
      if (moveFocus) {
        tab.focus();
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      /* Each service is its own colour world with its own background animation. */
      if (svcWorld) { svcWorld.setAttribute('data-world', String(idx)); }
      if (counter) { counter.textContent = (idx + 1) + ' / ' + tabs.length; }
      if (bar) { bar.style.width = ((idx + 1) / tabs.length * 100) + '%'; }
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t, false); });
      t.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') { next = tabs[(i + 1) % tabs.length]; }
        if (e.key === 'ArrowLeft') { next = tabs[(i - 1 + tabs.length) % tabs.length]; }
        if (e.key === 'Home') { next = tabs[0]; }
        if (e.key === 'End') { next = tabs[tabs.length - 1]; }
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
    /* Previous and next loop through all four services. */
    var step = function (dir) {
      var cur = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      if (cur < 0) { cur = 0; }
      select(tabs[(cur + dir + tabs.length) % tabs.length], false);
    };
    var prevBtn = doc.getElementById('svc-prev');
    var nextBtn = doc.getElementById('svc-next');
    if (prevBtn) { prevBtn.addEventListener('click', function () { step(-1); }); }
    if (nextBtn) { nextBtn.addEventListener('click', function () { step(1); }); }
    /* Swipe left or right on the card (touch and pen only). */
    if (card) {
      var sx = 0;
      var sy = 0;
      var tracking = false;
      card.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse') { return; }
        tracking = true;
        sx = e.clientX;
        sy = e.clientY;
      });
      card.addEventListener('pointerup', function (e) {
        if (!tracking) { return; }
        tracking = false;
        var dx = e.clientX - sx;
        var dy = e.clientY - sy;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) { step(dx < 0 ? 1 : -1); }
      });
      card.addEventListener('pointercancel', function () { tracking = false; });
    }
    var fromHash = tabs.filter(function (t) { return ('#' + t.getAttribute('aria-controls')) === window.location.hash; })[0];
    select(fromHash || tabs[0], false);
  });

  /* Generic accordion cells (fit / requirements / depth content on inner pages). */
  doc.querySelectorAll('.stat-cell-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var body = doc.getElementById(btn.getAttribute('aria-controls'));
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      if (body) { body.hidden = !open; }
    });
  });

  /* Call simulator. All content is illustrative sample data. */
  var sim = doc.getElementById('sim');
  if (sim) {
    var TRADES = {
      plumbing: { label: 'Plumbing', business: 'Sample plumbing company', issue: 'Water leaking from the ceiling in the upstairs bathroom', job: 'Leak repair' },
      dental: { label: 'Dental', business: 'Sample dental office', issue: 'Tooth pain since last night, swelling on one side', job: 'Urgent exam' },
      hvac: { label: 'HVAC', business: 'Sample heating and cooling company', issue: 'Furnace stopped working and the house is getting cold', job: 'Heating repair' }
    };
    var SCENARIOS = {
      after: {
        label: 'After-hours emergency',
        urgency: 'Emergency', window: 'Next available, today', language: 'English', time: '9:14 pm',
        lines: [
          ['assistant', 'Thanks for calling {business}. I am an AI assistant. This call may be recorded, and I can take your details and get the right person to call you back.'],
          ['caller', 'Hi, I have an emergency. {issue_caller}'],
          ['assistant', 'I am sorry. Is anyone in danger, or is something getting worse right now?'],
          ['caller', 'It is getting worse. I need someone tonight if possible.'],
          ['assistant', 'Got it. I have marked this as an emergency and alerted the on-call team. What is the address and the best number to reach you?'],
          ['caller', '14 Sample Street. My number is 555 0142.']
        ],
        escalate: 'We send emergencies to the on-call contact you chose at setup.'
      },
      overflow: {
        label: 'Overflow, busy line',
        urgency: 'Routine', window: 'Weekday morning', language: 'English', time: '11:40 am',
        lines: [
          ['assistant', 'Thanks for calling {business}. I am an AI assistant, and I can take your request while the team is on other calls.'],
          ['caller', 'Hi, I need help. {issue_caller}'],
          ['assistant', 'I can help with that. Is it urgent today, or can it wait for a weekday?'],
          ['caller', 'Not today. Sometime this week is fine. Mornings work best.'],
          ['assistant', 'Thanks. I have logged it as routine with a weekday morning window. Can I get your name and the best number to confirm?'],
          ['caller', 'Sample caller. Call me at 555 0187.']
        ],
        escalate: 'Routine requests go into the queue your team works in order.'
      },
      spanish: {
        label: 'Spanish-speaking caller',
        urgency: 'Routine', window: 'Afternoon', language: 'Spanish', time: '3:05 pm',
        lines: [
          ['assistant', 'Gracias por llamar a {business}. Soy un asistente de inteligencia artificial. ¿En qué puedo ayudarle?'],
          ['caller', 'Hola, necesito ayuda. {issue_caller_es}'],
          ['assistant', '¿Es urgente hoy, o puede esperar a una visita en un día de semana?'],
          ['caller', 'Puede esperar. Prefiero por la tarde.'],
          ['assistant', 'Perfecto. Lo registré con horario de tarde. ¿Cuál es su nombre y su número para confirmar?'],
          ['caller', 'Cliente de muestra. Mi número es 555 0199.']
        ],
        escalate: 'The assistant answers in the caller\u2019s language and writes the ticket in English for your team.'
      }
    };
    var ISSUE_ES = {
      plumbing: 'Hay agua que gotea del techo del baño de arriba.',
      dental: 'Me duele un diente desde anoche y tengo hinchazón.',
      hvac: 'La calefacción dejó de funcionar y hace frío en casa.'
    };
    var state = { trade: 'plumbing', scenario: 'after', timers: [], running: false };
    var transcript = doc.getElementById('sim-transcript');
    var ticket = doc.getElementById('sim-ticket');
    var playBtn = doc.getElementById('sim-play');
    var caption = doc.getElementById('sim-caption');

    var clearTimers = function () { state.timers.forEach(clearTimeout); state.timers = []; };
    var fill = function (text, trade, scenario) {
      return text
        .replace('{business}', TRADES[trade].business)
        .replace('{issue_caller}', TRADES[trade].issue.charAt(0).toLowerCase() + TRADES[trade].issue.slice(1) + '.')
        .replace('{issue_caller_es}', ISSUE_ES[trade]);
    };
    var setPressed = function (attr, value) {
      sim.querySelectorAll('[data-' + attr + ']').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-' + attr) === value));
      });
    };
    var renderTicket = function () {
      var t = TRADES[state.trade];
      var s = SCENARIOS[state.scenario];
      var urgent = s.urgency === 'Emergency';
      var rows = [
        ['Caller', 'Sample caller'],
        ['Business', t.business],
        ['Job', t.job],
        ['Issue', t.issue],
        ['Urgency', '<span class="urgency' + (urgent ? '' : ' routine') + '">' + s.urgency + '</span>'],
        ['Window', s.window],
        ['Language', s.language],
        ['Received', s.time + ', after-hours line'],
        ['Status', 'Open. Waiting for callback.']
      ];
      ticket.innerHTML =
        '<h3>Ticket in the queue <span class="note">(sample)</span></h3>' +
        '<dl>' +
        rows.map(function (r) {
          return '<div class="tk-row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
        }).join('') +
        '</dl>';
      ticket.hidden = false;
      return ticket.querySelectorAll('.tk-row');
    };
    var showRows = function (rows, n) {
      Array.prototype.forEach.call(rows, function (row, i) { row.classList.toggle('on', i < n); });
    };
    var addTurn = function (who, text) {
      var row = doc.createElement('div');
      row.className = 'turn ' + who;
      var label = doc.createElement('b');
      label.textContent = who === 'assistant' ? 'Assistant' : 'Caller';
      var body = doc.createElement('span');
      body.textContent = text;
      row.appendChild(label);
      row.appendChild(body);
      transcript.appendChild(row);
    };
    var reset = function () {
      clearTimers();
      state.running = false;
      transcript.innerHTML = '';
      transcript.hidden = false;
      ticket.hidden = true;
      if (caption) { caption.textContent = ''; }
      var empty = doc.getElementById('sim-empty');
      if (empty) { empty.hidden = false; }
      playBtn.disabled = false;
      playBtn.textContent = 'Play sample call';
      var sc = doc.getElementById('sim-scrub');
      if (sc) { sc.value = '0'; }
      var tb = doc.getElementById('sim-track-bar');
      if (tb) { tb.style.transform = 'scaleX(0)'; }
    };
    var scrub = doc.getElementById('sim-scrub');
    var trackBar = doc.getElementById('sim-track-bar');
    var setProgress = function (p) {
      var s = SCENARIOS[state.scenario];
      var lines = s.lines.length;
      var gap = 1100;
      var linesEnd = (lines + 1) * gap;
      var rowMs = 150;
      var total = linesEnd + rowMs * 9;
      var t = Math.max(0, Math.min(total, p * total));
      // transcript lines up to this moment
      var shown = Math.min(lines, Math.floor(t / gap));
      if (transcript.children.length !== shown) {
        transcript.innerHTML = '';
        for (var i = 0; i < shown; i++) { addTurn(s.lines[i][0], fill(s.lines[i][1], state.trade, state.scenario)); transcript.lastElementChild.style.animationDelay = (i * 0.2) + 's'; }
      }
      if (t >= linesEnd) {
        var rows = ticket.hidden ? renderTicket() : ticket.querySelectorAll('.tk-row');
        if (!rows || !rows.length) { rows = renderTicket(); }
        showRows(rows, Math.max(1, Math.floor((t - linesEnd) / rowMs) + 1));
        if (caption) { caption.textContent = s.escalate; }
      } else {
        ticket.hidden = true;
        if (caption) { caption.textContent = ''; }
      }
      if (trackBar) { trackBar.style.transform = 'scaleX(' + p.toFixed(3) + ')'; }
      if (scrub) { scrub.value = String(Math.round(p * 100)); }
      var empty = doc.getElementById('sim-empty');
      if (empty) { empty.hidden = p > 0; }
    };
    var play = function () {
      reset();
      var s = SCENARIOS[state.scenario];
      var empty = doc.getElementById('sim-empty');
      if (empty) { empty.hidden = true; }
      state.running = true;
      playBtn.disabled = true;
      playBtn.textContent = 'Playing…';
      var lines = s.lines.length;
      var gap = reduceMotion ? 0 : 1100;
      var linesEnd = (lines + 1) * gap;
      var total = linesEnd + 150 * 9;
      if (reduceMotion) { setProgress(0); setProgress(1); state.running = false; playBtn.disabled = false; playBtn.textContent = 'Play again'; return; }
      var t = 0;
      s.lines.forEach(function (line, i) {
        t += gap;
        state.timers.push(setTimeout(function () {
          addTurn(line[0], fill(line[1], state.trade, state.scenario));
          if (trackBar) { trackBar.style.transform = 'scaleX(' + (((i + 1) * gap) / total).toFixed(3) + ')'; }
          if (scrub) { scrub.value = String(Math.round(((i + 1) * gap) / total * 100)); }
        }, t));
      });
      state.timers.push(setTimeout(function () {
        var rows = renderTicket();
        Array.prototype.forEach.call(rows, function (row, i) {
          state.timers.push(setTimeout(function () { row.classList.add('on'); }, i * 150));
        });
        if (caption) { caption.textContent = s.escalate; }
      }, linesEnd));
      state.timers.push(setTimeout(function () {
        if (trackBar) { trackBar.style.transform = 'scaleX(1)'; }
        if (scrub) { scrub.value = '100'; }
        state.running = false;
        playBtn.disabled = false;
        playBtn.textContent = 'Play again';
      }, total));
    };
    if (scrub) {
      scrub.addEventListener('input', function () {
        if (state.running) { reset(); }
        setProgress(Number(scrub.value) / 100);
      });
    }

    sim.querySelectorAll('[data-trade]').forEach(function (b) {
      b.addEventListener('click', function () { state.trade = b.getAttribute('data-trade'); setPressed('trade', state.trade); reset(); });
    });
    sim.querySelectorAll('[data-scenario]').forEach(function (b) {
      b.addEventListener('click', function () { state.scenario = b.getAttribute('data-scenario'); setPressed('scenario', state.scenario); reset(); });
    });
    playBtn.addEventListener('click', play);
    setPressed('trade', state.trade);
    setPressed('scenario', state.scenario);
    reset();
  }

  /* Before / after */
  var ba = doc.getElementById('ba');
  if (ba) {
    var BA = {
      missed: [
        ['6:42 pm', 'The phone rings out. It goes to voicemail.'],
        ['6:44 pm', 'The caller leaves no message and calls the next company.'],
        ['Next day', 'Your office finds one voicemail with no number. The job is already booked somewhere else.']
      ],
      booked: [
        ['6:42 pm', 'The assistant answers. It says it is AI and asks what the caller needs.'],
        ['6:44 pm', 'It takes the name, address, problem, and urgency. Emergencies go to your on-call contact.'],
        ['6:46 pm', 'A ticket goes into your queue. The caller gets the next open time and a confirmation.']
      ]
    };
    var baPanel = doc.getElementById('ba-panel');
    var baBtns = ba.querySelectorAll('[data-ba]');
    var renderBA = function (key) {
      baBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-ba') === key)); });
      var rows = BA[key];
      baPanel.innerHTML = '';
      rows.forEach(function (r) {
        var row = doc.createElement('div');
        row.className = 'ba-row';
        var t = doc.createElement('span');
        t.className = 't';
        t.textContent = r[0];
        var d = doc.createElement('span');
        d.textContent = r[1];
        row.appendChild(t);
        row.appendChild(d);
        baPanel.appendChild(row);
      });
      var out = doc.createElement('p');
      out.className = 'ba-outcome';
      out.textContent = key === 'missed'
        ? 'Result: no booking. The caller went to someone else.'
        : 'Result: a ticket in your queue and a booking request for the caller.';
      baPanel.appendChild(out);
    };
    baBtns.forEach(function (b) {
      b.addEventListener('click', function () { renderBA(b.getAttribute('data-ba')); });
    });
    renderBA('missed');
  }

  /* Section floats: parallax on scroll, transform only; static under reduced motion */
  var floatsAll = Array.prototype.slice.call(doc.querySelectorAll('.sec-float'));
  if (floatsAll.length && !reduceMotion) {
    var fTicking = false;
    var placeFloats = function () {
      fTicking = false;
      var vh = window.innerHeight || 1;
      floatsAll.forEach(function (f) {
        var sec = f.parentNode;
        var r = sec.getBoundingClientRect();
        var p = (vh - r.top) / (vh + r.height);
        var sp = parseFloat(f.getAttribute('data-speed')) || 120;
        f.style.transform = 'translate3d(0,' + ((0.5 - Math.max(0, Math.min(1, p))) * sp).toFixed(1) + 'px,0)';
      });
    };
    var reqFloat = function () { if (!fTicking) { fTicking = true; window.requestAnimationFrame(placeFloats); } };
    window.addEventListener('scroll', reqFloat, { passive: true });
    window.addEventListener('resize', reqFloat);
    placeFloats();
  }

  /* Section ambience: cursor spotlight, shape wake-up and particle parallax for the
     simulator and before/after sections. Pointer move only; the hover state is a class. */
  var fxSecs = Array.prototype.slice.call(doc.querySelectorAll('.sec-fx'));
  if (fxSecs.length && fine && !reduceMotion) {
    fxSecs.forEach(function (sec) {
      sec.addEventListener('pointermove', function (e) {
        var r = sec.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width;
        var ny = (e.clientY - r.top) / r.height;
        sec.style.setProperty('--mouse-x', (nx * 100).toFixed(2) + '%');
        sec.style.setProperty('--mouse-y', (ny * 100).toFixed(2) + '%');
        sec.style.setProperty('--px', ((nx - 0.5) * 2).toFixed(3));
        sec.style.setProperty('--py', ((ny - 0.5) * 2).toFixed(3));
      });
      sec.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'touch') { sec.classList.add('is-hot'); }
      });
      sec.addEventListener('pointerleave', function () {
        sec.classList.remove('is-hot');
        sec.style.setProperty('--px', '0');
        sec.style.setProperty('--py', '0');
      });
    });
  }

  /* Hero: eight service worlds. Flat colour layers crossfade; keys, dots, arrows, drag and timed advance. */
  var hero = doc.getElementById('hero');
  if (hero) {
    var worlds = Array.prototype.slice.call(hero.querySelectorAll('.world'));
    var bgs = Array.prototype.slice.call(hero.querySelectorAll('.hero-bg i'));
    var dots = Array.prototype.slice.call(hero.querySelectorAll('.dot'));
    var countEl = doc.getElementById('hero-count');
    var barEl = doc.getElementById('hero-bar');
    var hint = doc.getElementById('swipe-hint');
    var N = worlds.length;
    var cur = 0;
    var timer = null;
    /* DotField background for the hero only (assets/dotfield.js). */
    var dotHost = doc.getElementById('hero-dots');
    var dotField = (dotHost && window.MaddadhDotField) ? window.MaddadhDotField.mount(dotHost, { world: 0 }) : null;
    var manual = false;
    var ADVANCE_MS = 6000;
    /* Chart engine: one data table, rendered into every hero world. Sample data only. */
    var CHARTS = {
      answered: { title: 'Answered vs missed', axis: ['8p', '10p', '12a', '2a', '4a', '6a'], v: [.18, .34, .52, .7, .86, 1], unit: 'answered instead of lost' },
      overflow: { title: 'After-hours capture', axis: ['6p', '8p', '10p', '12a', '2a'], v: [.42, .58, .74, .88, 1], unit: 'captured after hours' },
      language: { title: 'Language mix, sample', axis: ['EN', 'ES', 'UR', 'Other'], v: [1, .46, .22, .12], unit: 'of sample calls' },
      urgency: { title: 'Ticket urgency queue', axis: ['Today', 'Urgent', 'Routine', 'Later'], v: [.44, .68, 1, .3], unit: 'of sample tickets' },
      booking: { title: 'Booking fill', axis: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], v: [.6, .82, .46, 1, .72], unit: 'slots filled' },
      revival: { title: 'Revival funnel', axis: ['Cold', 'Texted', 'Reply', 'Booked'], v: [1, .66, .38, .2], unit: 'of cold leads' },
      rating: { title: 'Rating mix, sample', axis: ['5', '4', '3', '2', '1'], v: [1, .28, .1, .04, .02], unit: 'of sample replies' },
      handoff: { title: 'Where calls end up', axis: ['Answered', 'Ticket', 'Transfer', 'Voicemail'], v: [1, .92, .3, .06], unit: 'of sample calls' }
    };
    var buildChart = function (host) {
      var key = host.getAttribute('data-chart');
      var d = CHARTS[key];
      if (!d) { return; }
      var title = doc.createElement('p');
      title.className = 'wchart-title';
      title.textContent = d.title;
      var bars = doc.createElement('div');
      bars.className = 'wchart-bars';
      bars.setAttribute('role', 'group');
      bars.setAttribute('aria-label', d.title + ' (illustrative sample data)');
      d.v.forEach(function (v, i) {
        var b = doc.createElement('button');
        b.type = 'button';
        b.className = 'wchart-bar';
        b.setAttribute('data-i', String(i));
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', d.axis[i] + ': ' + Math.round(v * 100) + '% ' + d.unit + ' (sample)');
        var s = doc.createElement('span');
        s.style.setProperty('--v', '0');
        b.appendChild(s);
        bars.appendChild(b);
      });
      var axis = doc.createElement('div');
      axis.className = 'wchart-axis';
      d.axis.forEach(function (a) {
        var sp = doc.createElement('span');
        sp.textContent = a;
        axis.appendChild(sp);
      });
      var live = doc.createElement('p');
      live.className = 'wchart-live';
      live.setAttribute('data-live', '');
      live.textContent = 'Tap a bar to see the sample value.';
      var note = doc.createElement('p');
      note.className = 'wchart-note';
      note.textContent = 'Demo data only. These are not client results.';
      host.appendChild(title);
      host.appendChild(bars);
      host.appendChild(axis);
      host.appendChild(live);
      host.appendChild(note);
    };
    var growChart = function (host, delay) {
      if (!host) { return; }
      var d = CHARTS[host.getAttribute('data-chart')];
      if (!d) { return; }
      Array.prototype.forEach.call(host.querySelectorAll('.wchart-bar span'), function (s, i) {
        var v = String(d.v[i]);
        if (reduceMotion) { s.style.setProperty('--v', v); return; }
        window.setTimeout(function () { s.style.setProperty('--v', v); }, 60 * i + (delay || 0));
      });
    };
    var initCharts = function () {
      Array.prototype.forEach.call(hero.querySelectorAll('.wchart'), function (host) {
        buildChart(host);
        var d = CHARTS[host.getAttribute('data-chart')];
        var read = function (b) {
          if (!b) { return; }
          var i = Number(b.getAttribute('data-i'));
          Array.prototype.forEach.call(host.querySelectorAll('.wchart-bar'), function (x) {
            x.setAttribute('aria-pressed', String(x === b));
          });
          var live = host.querySelector('[data-live]');
          if (live) { live.textContent = d.axis[i] + ': ' + Math.round(d.v[i] * 100) + '% ' + d.unit + '. Sample data.'; }
        };
        var barAt = function (e) {
          var list = host.querySelectorAll('.wchart-bar');
          var best = null, bestD = 1e9;
          Array.prototype.forEach.call(list, function (x) {
            var r = x.getBoundingClientRect();
            if (!r.width) { return; }
            var dist = Math.abs((r.left + r.right) / 2 - e.clientX);
            if (e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && dist < bestD) { bestD = dist; best = x; }
          });
          return best;
        };
        host.addEventListener('click', function (e) {
          read(e.target.closest ? e.target.closest('.wchart-bar') : null);
        });
        /* Scrub: moving the pointer across the bars reads each value live. */
        if (fine) {
          host.addEventListener('pointermove', function (e) { read(barAt(e)); });
        }
      });
    };

    /* Text reveal: split each slide's heading, subtext and button into words.
       Words fade in one by one on slide change; reduced motion shows them at once. */
    var revealGroups = [];
    var revealWords = [];
    var revealShown = false;
    var STAGGER = 65;
    var FADE = 300;
    var revealRaf = 0;
    var splitReveal = function (el, out) {
      var nodes = Array.prototype.slice.call(el.childNodes);
      nodes.forEach(function (node) {
        if (node.nodeType === 3) {
          var parts = node.nodeValue.split(/(\s+)/);
          var frag = doc.createDocumentFragment();
          parts.forEach(function (part) {
            if (!part) { return; }
            if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(part)); return; }
            var span = doc.createElement('span');
            span.className = 'tr-word';
            var clean = part.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '').toLowerCase();
            if (clean === 'maddadh') { span.className += ' tr-hl-sage'; }
            else if (clean === 'emergencies') { span.className += ' tr-hl-amber'; }
            span.textContent = part;
            frag.appendChild(span);
            out.push(span);
          });
          el.replaceChild(frag, node);
        } else if (node.nodeType === 1 && !node.classList.contains('tr-word')) {
          splitReveal(node, out);
        }
      });
    };
    worlds.forEach(function (w) {
      var list = [];
      Array.prototype.forEach.call(w.querySelectorAll('.world-head, .world-sub, .world-cta .btn'), function (el) {
        splitReveal(el, list);
      });
      revealGroups.push(list);
    });
    var stopReveal = function () {
      if (revealRaf) { cancelAnimationFrame(revealRaf); revealRaf = 0; }
    };
    var litAll = function (list) {
      list.forEach(function (s) { s.style.opacity = ''; s.classList.add('is-revealed'); });
    };
    var startReveal = function (index) {
      stopReveal();
      var list = revealGroups[index] || [];
      revealWords = list;
      if (!list.length) { return; }
      if (reduceMotion) { litAll(list); return; }
      list.forEach(function (s) { s.classList.remove('is-revealed'); s.style.opacity = '0.2'; });
      var t0 = 0;
      var step = function (now) {
        if (!t0) { t0 = now; }
        var elapsed = now - t0;
        var done = true;
        for (var k = 0; k < list.length; k++) {
          var p = Math.max(0, Math.min(1, (elapsed - k * STAGGER) / FADE));
          if (p < 1) { done = false; }
          var eased = p * p * (3 - 2 * p);
          list[k].style.opacity = String(0.2 + 0.8 * eased);
          if (p >= 1) { list[k].classList.add('is-revealed'); }
        }
        if (!done) { revealRaf = requestAnimationFrame(step); }
        else { revealRaf = 0; list.forEach(function (s) { s.style.opacity = ''; }); }
      };
      revealRaf = requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window) {
      var revealIO = new IntersectionObserver(function (entries) {
        var inView = entries.some(function (en) { return en.isIntersecting; });
        if (inView && !revealShown) { revealShown = true; startReveal(cur); }
      }, { threshold: 0.15 });
      revealIO.observe(hero);
    }

    /* Hero dashboard: split the title into characters, track the pointer for the glow,
       and play the gauge counter on every slide change. */
    var dashRafs = {};
    var DASH_VALUE = 87;
    var playDash = function (w, idx) {
      var num = w.querySelector('[data-gauge-num]');
      if (!num) { return; }
      if (dashRafs[idx]) { cancelAnimationFrame(dashRafs[idx]); dashRafs[idx] = 0; }
      if (reduceMotion) { num.textContent = String(DASH_VALUE); return; }
      num.textContent = '0';
      var t0 = 0;
      var step = function (now) {
        if (!t0) { t0 = now; }
        var p = Math.min(1, (now - t0) / 1800);
        var e = 1 - Math.pow(1 - p, 3);
        num.textContent = String(Math.round(DASH_VALUE * e));
        if (p < 1) { dashRafs[idx] = requestAnimationFrame(step); }
        else { dashRafs[idx] = 0; num.textContent = String(DASH_VALUE); }
      };
      dashRafs[idx] = requestAnimationFrame(step);
    };
    worlds.forEach(function (w, wi) {
      var title = w.querySelector('[data-dash-title]');
      if (title && !title.getAttribute('data-split')) {
        title.setAttribute('data-split', '1');
        var text = title.textContent;
        var frag = doc.createDocumentFragment();
        var ci = 0;
        for (var c = 0; c < text.length; c++) {
          var ch = text.charAt(c);
          if (/\s/.test(ch)) { frag.appendChild(doc.createTextNode(ch)); continue; }
          var sp = doc.createElement('span');
          sp.className = 'dash-ch';
          sp.style.setProperty('--c', String(ci));
          sp.textContent = ch;
          frag.appendChild(sp);
          ci++;
        }
        title.textContent = '';
        title.appendChild(frag);
      }
      var dash = w.querySelector('.dash');
      if (dash) {
        dash.addEventListener('pointermove', function (e) {
          var r = dash.getBoundingClientRect();
          if (!r.width || !r.height) { return; }
          dash.style.setProperty('--mouse-x', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
          dash.style.setProperty('--mouse-y', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
        }, { passive: true });
        dash.addEventListener('pointerleave', function () {
          dash.style.removeProperty('--mouse-x');
          dash.style.removeProperty('--mouse-y');
        });
      }
    });

    var show = function (i, userAction) {
      cur = (i + N) % N;
      hero.setAttribute('data-world', String(cur));
      if (dotField) { dotField.setWorld(cur); }
      startReveal(cur);
      worlds.forEach(function (w, n) { w.classList.toggle('is-active', n === cur); w.setAttribute('aria-hidden', String(n !== cur)); });
      bgs.forEach(function (b, n) { b.classList.toggle('on', n === cur); });
      dots.forEach(function (d, n) {
        d.setAttribute('aria-selected', String(n === cur));
        d.tabIndex = n === cur ? 0 : -1;
      });
      if (countEl) { countEl.textContent = '0' + (cur + 1) + ' / 0' + N; }
      if (barEl) { barEl.style.width = ((cur + 1) / N * 100) + '%'; }
      worlds[cur].classList.remove('is-live');
      void worlds[cur].offsetWidth;
      worlds[cur].classList.add('is-live');
      playDash(worlds[cur], cur);
      var chart = worlds[cur].querySelector('.wchart');
      if (chart) { growChart(chart, 120); }
      if (userAction) {
        manual = true;
        stop();
        if (hint) { hint.classList.remove('is-on'); }
      }
    };
    var stop = function () { if (timer) { clearInterval(timer); timer = null; } };
    var restart = function () {
      stop();
      if (!manual && !reduceMotion && !doc.hidden) {
        timer = setInterval(function () { show(cur + 1, false); }, ADVANCE_MS);
      }
    };
    var go = function (i) { show(i, true); };

    var prev = doc.getElementById('hero-prev');
    var next = doc.getElementById('hero-next');
    if (prev) { prev.addEventListener('click', function () { go(cur - 1); }); }
    if (next) { next.addEventListener('click', function () { go(cur + 1); }); }
    dots.forEach(function (d, n) { d.addEventListener('click', function () { go(n); }); });

    hero.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input, textarea, select')) { return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
    });

    /* Follow-finger drag: the object tracks the pointer at half speed, then snaps to the next or previous world past 60px. */
    var WORLDS_HEX = ['#26332A', '#26332A', '#26332A', '#26332A', '#26332A', '#26332A', '#26332A', '#26332A'];
    var hexToRgb = function (h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
    var mixHex = function (a, b, t) {
      var A = hexToRgb(a), B = hexToRgb(b);
      return 'rgb(' + A.map(function (x, i) { return Math.round(x + (B[i] - x) * t); }).join(',') + ')';
    };
    /* Continuous colour morph while dragging: the neighbour world layer fades in by opacity,
       so the blend is composited (no full-screen repaint) and never a jump cut. */
    var bgLayers = hero.querySelectorAll('.hero-bg i');
    var paintDrag = function (dx) {
      if (reduceMotion) { return; }
      var dir = dx < 0 ? 1 : -1;
      var n = (cur + dir + N) % N;
      var t = Math.min(1, Math.abs(dx) / 220) * 0.6;
      Array.prototype.forEach.call(bgLayers, function (l, i) {
        l.style.opacity = (i === cur) ? '' : (i === n && t > 0.01 ? String(t) : '');
      });
    };
    var clearDragPaint = function () {
      Array.prototype.forEach.call(bgLayers, function (l) { l.style.opacity = ''; });
    };
    var startX = null;
    var startY = null;
    var dragging = false;
    var previewDrag = function (dx) {
      var n = (cur + (dx < 0 ? 1 : -1) + N) % N;
      if (countEl) { countEl.textContent = '0' + (n + 1) + ' / 0' + N; }
      if (barEl) { barEl.style.width = ((n + 1) / N * 100) + '%'; }
      dots.forEach(function (d, i) { d.setAttribute('aria-selected', String(i === n)); });
    };
    var setDrag = function (dx) {
      hero.style.setProperty('--dx', dx + 'px');
      paintDrag(dx);
      if (Math.abs(dx) > 20) { previewDrag(dx); }
    };
    hero.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('a, button')) { return; }
      startX = e.clientX;
      startY = e.clientY;
      dragging = false;
    });
    hero.addEventListener('pointermove', function (e) {
      if (startX === null) { return; }
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (!dragging && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        dragging = true;
        hero.classList.add('is-dragging');
        try { hero.setPointerCapture(e.pointerId); } catch (err) { /* capture unsupported */ }
      }
      if (dragging) { setDrag(dx * 0.5); }
    });
    var endDrag = function (e) {
      if (startX === null) { return; }
      var dx = e.clientX - startX;
      var wasDragging = dragging;
      startX = null;
      dragging = false;
      hero.classList.remove('is-dragging');
      clearDragPaint();
      setDrag(0);
      if (wasDragging && Math.abs(dx) > 60) { go(dx < 0 ? cur + 1 : cur - 1); }
    };
    hero.addEventListener('pointerup', endDrag);
    hero.addEventListener('pointercancel', endDrag);
    /* Pointer parallax on hero object and chips: depth, transform only. */
    if (fine && !reduceMotion) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
        hero.style.setProperty('--rx', (-y * 7).toFixed(2) + 'deg');
        hero.style.setProperty('--px', (x * 22).toFixed(1) + 'px');
        hero.style.setProperty('--py', (y * 16).toFixed(1) + 'px');
        hero.style.setProperty('--mx', (x * 520).toFixed(0) + 'px');
        hero.style.setProperty('--my', (y * 360).toFixed(0) + 'px');
      }, { passive: true });
      hero.addEventListener('pointerleave', function () {
        hero.style.setProperty('--ry', '0deg');
        hero.style.setProperty('--rx', '0deg');
        hero.style.setProperty('--px', '0px');
        hero.style.setProperty('--py', '0px');
        hero.style.setProperty('--mx', '0px');
        hero.style.setProperty('--my', '0px');
      });
    }
    if (hint && window.matchMedia('(max-width: 900px)').matches) { hint.classList.add('is-on'); }

    hero.addEventListener('mouseenter', stop);
    hero.addEventListener('mouseleave', restart);
    hero.addEventListener('focusin', stop);
    hero.addEventListener('focusout', restart);
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) { stop(); } else { restart(); } });

    show(0, false);
    initCharts();
    var firstChart = worlds[0].querySelector('.wchart');
    if (firstChart) { growChart(firstChart, 260); }
    restart();
  }

  /* Story timeline: full-screen cards, fixed progress nav, reveal, count-ups and cursor glow */
  var tl = doc.getElementById('story');
  if (tl) {
    var tlCards = Array.prototype.slice.call(tl.querySelectorAll('.tl-card'));
    var tlDots = Array.prototype.slice.call(tl.querySelectorAll('.tl-dot'));
    var tlFill = doc.getElementById('tl-fill');
    var tlNav = doc.getElementById('tl-nav');
    var tlActive = -1;

    /* Count-up once per element when its card comes into view */
    var tlCountUp = function (card) {
      card.querySelectorAll('[data-tl-count]').forEach(function (el) {
        if (el.getAttribute('data-done')) { return; }
        el.setAttribute('data-done', '1');
        var target = parseFloat(el.getAttribute('data-tl-count')) || 0;
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        if (reduceMotion) { el.textContent = target.toFixed(dec); return; }
        var t0 = null;
        var dur = 1200;
        var tick = function (ts) {
          if (t0 === null) { t0 = ts; }
          var p = Math.min(1, (ts - t0) / dur);
          var e = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * e).toFixed(dec);
          if (p < 1) { window.requestAnimationFrame(tick); }
        };
        el.textContent = (0).toFixed(dec);
        window.requestAnimationFrame(tick);
      });
    };

    var tlSetIn = function (card, on) {
      card.classList.toggle('is-in', on);
      card.querySelectorAll('.reveal-content').forEach(function (el) { el.classList.toggle('active', on); });
      if (on) { tlCountUp(card); }
    };

    if ('IntersectionObserver' in window) {
      var tlIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { tlSetIn(en.target, en.isIntersecting); });
      }, { threshold: 0.3 });
      tlCards.forEach(function (c) { tlIO.observe(c); });
    } else {
      tlCards.forEach(function (c) { tlSetIn(c, true); });
    }

    var tlSetActive = function (idx) {
      if (idx === tlActive) { return; }
      tlActive = idx;
      tlDots.forEach(function (d, n) {
        d.classList.toggle('active', n === idx);
        if (n === idx) { d.setAttribute('aria-current', 'step'); } else { d.removeAttribute('aria-current'); }
      });
      tlNav.classList.toggle('is-dark', idx === tlCards.length - 1);
    };

    var tlUpdate = function () {
      var vh = window.innerHeight || 1;
      var sy = window.scrollY || window.pageYOffset || 0;
      var r = tl.getBoundingClientRect();
      var top = r.top + sy;
      var span = Math.max(1, r.height - vh);
      var p = Math.max(0, Math.min(1, (sy - top) / span));
      if (tlFill) { tlFill.style.height = (p * 100).toFixed(2) + '%'; }
      tlNav.classList.toggle('is-on', r.top < vh * 0.6 && r.bottom > vh * 0.4);
      var mid = vh * 0.5;
      var idx = 0;
      for (var i = 0; i < tlCards.length; i++) {
        var cr = tlCards[i].getBoundingClientRect();
        if (cr.top <= mid) { idx = i; }
        /* Same 30% visibility rule as the observer; keeps reveal and count-ups in sync on every scroll. */
        var vis = Math.min(cr.bottom, vh) - Math.max(cr.top, 0);
        tlSetIn(tlCards[i], vis >= cr.height * 0.3);
      }
      tlSetActive(idx);
    };
    var tlTicking = false;
    var tlReq = function () {
      if (tlTicking) { return; }
      tlTicking = true;
      window.requestAnimationFrame(function () { tlTicking = false; tlUpdate(); });
    };
    window.addEventListener('scroll', tlReq, { passive: true });
    window.addEventListener('resize', tlReq);
    tlUpdate();

    /* Cursor glow: the gradient center follows the pointer inside each card */
    if (fine && !reduceMotion) {
      tlCards.forEach(function (card) {
        card.addEventListener('pointermove', function (e) {
          var cr = card.getBoundingClientRect();
          card.style.setProperty('--mx', (((e.clientX - cr.left) / cr.width) * 100).toFixed(1) + '%');
          card.style.setProperty('--my', (((e.clientY - cr.top) / cr.height) * 100).toFixed(1) + '%');
        });
      });
    }
  }

  /* Before / after wipe slider: pointer and keyboard set --split on the slider */
  var baRange = doc.getElementById('ba-range');
  if (baRange) {
    var baSlider = baRange.parentNode;
    var setSplit = function (v) { baSlider.style.setProperty('--split', v + '%'); };
    baRange.addEventListener('input', function () { setSplit(baRange.value); });
    setSplit(baRange.value);
  }

  /* ROI calculator: sliders drive four counters. Numbers count up on scroll into view
     and re-animate from the current value to the new target when a slider moves. */
  var roi = doc.getElementById('roi');
  if (roi) {
    var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var plain = function (n) { return Math.round(n).toLocaleString('en-US'); };
    var sliders = {
      calls: doc.getElementById('roi-calls'),
      missed: doc.getElementById('roi-missed'),
      job: doc.getElementById('roi-job'),
      low: doc.getElementById('roi-low'),
      high: doc.getElementById('roi-high')
    };
    var outs = {
      calls: doc.getElementById('roi-calls-val'),
      missed: doc.getElementById('roi-missed-val'),
      job: doc.getElementById('roi-job-val'),
      low: doc.getElementById('roi-low-val'),
      high: doc.getElementById('roi-high-val')
    };
    var counters = [
      { id: 'roi-missed-month', fmt: plain, delay: 100, target: 0 },
      { id: 'roi-jobs-low', fmt: plain, delay: 200, target: 0 },
      { id: 'roi-jobs-high', fmt: plain, delay: 300, target: 0 },
      { id: 'roi-rev-high', fmt: money, delay: 400, target: 0 }
    ];
    counters.forEach(function (c) {
      c.el = doc.getElementById(c.id);
      c.val = 0;
      c.raf = 0;
      if (c.el) { c.el.dataset.val = '0'; }
    });
    var paint = function (el) {
      if (!el) { return; }
      var min = +el.min || 0;
      var max = +el.max || 100;
      var p = max > min ? ((+el.value - min) / (max - min)) * 100 : 0;
      el.style.setProperty('--p', p.toFixed(1) + '%');
    };
    var paintAll = function () {
      Object.keys(sliders).forEach(function (k) { paint(sliders[k]); });
      outs.calls.textContent = plain(+sliders.calls.value);
      outs.missed.textContent = plain(+sliders.missed.value);
      outs.job.textContent = money(+sliders.job.value);
      outs.low.textContent = plain(+sliders.low.value);
      outs.high.textContent = plain(+sliders.high.value);
    };
    var compute = function () {
      var calls = +sliders.calls.value || 0;
      var missedPct = +sliders.missed.value || 0;
      var job = +sliders.job.value || 0;
      var lowPct = +sliders.low.value || 0;
      var highPct = +sliders.high.value || 0;
      var missedMonth = calls * (52 / 12) * (missedPct / 100);
      var jobsLow = missedMonth * (lowPct / 100);
      var jobsHigh = missedMonth * (highPct / 100);
      var revLow = jobsLow * job;
      var revHigh = jobsHigh * job;
      counters[0].target = Math.round(missedMonth);
      counters[1].target = Math.round(jobsLow);
      counters[2].target = Math.round(jobsHigh);
      counters[3].target = Math.round(revHigh);
      var set = function (id, text) { var el = doc.getElementById(id); if (el) { el.textContent = text; } };
      set('roi-a-calls', plain(calls));
      set('roi-a-missed', plain(missedPct));
      set('roi-a-low', plain(lowPct));
      set('roi-a-high', plain(highPct));
      set('roi-a-job', money(job));
      set('roi-range-note', 'Extra revenue each month: ' + money(revLow) + ' to ' + money(revHigh) + ' (estimate). Extra jobs each month: ' + plain(Math.round(jobsLow)) + ' to ' + plain(Math.round(jobsHigh)) + ' (estimate).');
      var mBar = doc.getElementById('rc-missed');
      var hBar = doc.getElementById('rc-high');
      if (mBar) { mBar.style.setProperty('--v', Math.min(1, missedPct / 100).toFixed(3)); }
      if (hBar) { hBar.style.setProperty('--v', (Math.min(1, missedPct / 100) * Math.min(1, highPct / 100)).toFixed(3)); }
      return { lowPct: lowPct, highPct: highPct };
    };
    var reduceRoi = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var tween = function (c, dur, delay) {
      if (!c.el) { return; }
      if (c.raf) { cancelAnimationFrame(c.raf); c.raf = 0; }
      var from = c.val;
      var to = c.target;
      if (reduceRoi || dur <= 0) { c.val = to; c.el.textContent = c.fmt(to); return; }
      var go = function () {
        var start = 0;
        var step = function (now) {
          if (!start) { start = now; }
          var t = Math.min(1, (now - start) / dur);
          var e = 1 - Math.pow(1 - t, 3);
          c.val = from + (to - from) * e;
          c.el.textContent = c.fmt(c.val);
          if (t < 1) { c.raf = requestAnimationFrame(step); }
          else { c.raf = 0; c.val = to; c.el.textContent = c.fmt(to); }
        };
        c.raf = requestAnimationFrame(step);
      };
      if (delay) { setTimeout(go, delay); } else { go(); }
    };
    var played = false;
    var update = function (animate) {
      var pct = compute();
      paintAll();
      if (played && animate) {
        counters.forEach(function (c) { tween(c, 1000, 0); });
      }
    };
    var play = function () {
      if (played) { return; }
      played = true;
      roi.classList.add('is-lit');
      counters.forEach(function (c) { tween(c, 1000, reduceRoi ? 0 : c.delay); });
    };
    Object.keys(sliders).forEach(function (k) {
      var el = sliders[k];
      if (!el) { return; }
      el.addEventListener('input', function () {
        if (k === 'low' && +sliders.low.value > +sliders.high.value) { sliders.high.value = sliders.low.value; }
        if (k === 'high' && +sliders.high.value < +sliders.low.value) { sliders.low.value = sliders.high.value; }
        update(true);
      });
    });
    roi.querySelectorAll('.roi-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        if (!r.width || !r.height) { return; }
        card.style.setProperty('--gx', (((e.clientX - r.left) / r.width) * 100).toFixed(1) + '%');
        card.style.setProperty('--gy', (((e.clientY - r.top) / r.height) * 100).toFixed(1) + '%');
      }, { passive: true });
    });
    compute();
    paintAll();
    if (reduceRoi || !('IntersectionObserver' in window)) {
      play();
    } else {
      var roiIO = new IntersectionObserver(function (entries) {
        if (entries.some(function (en) { return en.isIntersecting; })) {
          play();
          roiIO.disconnect();
        }
      }, { threshold: 0.2 });
      roiIO.observe(roi);
    }
  }

  /* Cookie notice and analytics consent */
  var CHOICE_KEY = 'maddadh-cookie-choice';
  var banner = doc.getElementById('cookie-banner');
  var analyticsLoaded = false;
  var getChoice = function () { try { return window.localStorage.getItem(CHOICE_KEY); } catch (err) { return null; } };
  var saveChoice = function (v) { try { window.localStorage.setItem(CHOICE_KEY, v); } catch (err) { /* storage blocked */ } };
  var loadAnalytics = function () {
    var id = window.MADDADH_GA_ID;
    if (!id || analyticsLoaded) { return; }
    analyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
    var s = doc.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    doc.head.appendChild(s);
  };
  var showBanner = function (show) { if (banner) { banner.hidden = !show; } };
  if (banner) {
    var choice = getChoice();
    if (choice === 'accepted') { loadAnalytics(); }
    showBanner(!choice);
    doc.getElementById('cookie-accept').addEventListener('click', function () { saveChoice('accepted'); loadAnalytics(); showBanner(false); });
    doc.getElementById('cookie-reject').addEventListener('click', function () { saveChoice('rejected'); showBanner(false); });
  }
  var settings = doc.getElementById('cookie-settings');
  if (settings && banner) {
    settings.addEventListener('click', function () { showBanner(true); banner.querySelector('button').focus(); });
  }

  /* Turnstile: loads only when a site key is configured in the page head */
  var tsKey = window.MADDADH_TURNSTILE_SITE_KEY;
  if (tsKey && doc.querySelector('[data-turnstile]')) {
    var ts = doc.createElement('script');
    ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    ts.async = true;
    ts.defer = true;
    doc.head.appendChild(ts);
    doc.querySelectorAll('[data-turnstile]').forEach(function (el) { el.setAttribute('data-sitekey', tsKey); el.classList.add('cf-turnstile'); });
  }

  /* Forms: contact and demo. Both post to the lead Worker set in window.MADDADH_LEAD_ENDPOINT. */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\d{10}$/;
  var MIN_FILL_MS = 3000;
  var LEAD_ENDPOINT = String(window.MADDADH_LEAD_ENDPOINT || '');
  var newIdemKey = function () {
    if (window.crypto && window.crypto.randomUUID) { return window.crypto.randomUUID(); }
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2);
  };

  var setupForm = function (form, rules, endpointStatusText) {
    var status = form.querySelector('.form-status');
    var submitBtn = form.querySelector('button[type="submit"]');
    var field = function (name) { return form.elements.namedItem(name); };
    var value = function (name) { var el = field(name); return el ? String(el.value).trim() : ''; };
    var setErr = function (name, message) {
      var el = field(name);
      var err = doc.getElementById(form.id + '-' + name + '-error');
      if (el) { el.setAttribute('aria-invalid', message ? 'true' : 'false'); }
      if (err) { err.textContent = message || ''; }
      return !message;
    };
    var setStatus = function (kind, text) {
      if (!status) { return; }
      status.className = 'form-status' + (kind ? ' is-' + kind : '');
      status.textContent = text;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      setStatus('', '');
      var trap = field('website');
      if (trap && trap.value) { setStatus('ok', 'Thanks. Your request was received.'); form.reset(); return; }

      var firstBad = null;
      var ok = true;
      rules.forEach(function (rule) {
        var msg = rule(value, field);
        if (!setErr(rule.field, msg)) {
          ok = false;
          if (!firstBad) { firstBad = field(rule.field); }
        }
      });
      if (!ok) {
        setStatus('error', 'Please check the highlighted fields.');
        if (firstBad) { firstBad.focus(); }
        return;
      }
      var started = Number(field('form_started') ? field('form_started').value : 0);
      if (started && Date.now() - started < MIN_FILL_MS) {
        setStatus('error', 'Please check your details, then send again.');
        return;
      }
      if (!LEAD_ENDPOINT) {
        setStatus('error', endpointStatusText);
        return;
      }
      if (submitBtn) { submitBtn.disabled = true; }
      setStatus('', 'Sending…');
      var body = new FormData(form);
      body.set('form_kind', form.getAttribute('data-kind'));
      if (!form._maddadhIdem) { form._maddadhIdem = newIdemKey(); }
      body.set('idem_key', form._maddadhIdem);
      body.set('source_page', window.location.pathname);
      body.set('utm', window.location.search ? window.location.search.slice(1, 300) : '');
      fetch(LEAD_ENDPOINT, { method: 'POST', body: body, headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
        })
        .then(function (r) {
          if (r.status === 200 && r.data.ok) {
            form._maddadhIdem = null;
            form.reset();
            if (field('form_started')) { field('form_started').value = String(Date.now()); }
            setStatus('ok', r.data.message || 'Thanks. Your request was sent.');
          } else if (r.status === 503) {
            setStatus('error', endpointStatusText);
          } else if (r.status === 429) {
            setStatus('error', 'Too many tries from this connection. Please wait a few minutes, then try again.');
          } else {
            setStatus('error', (r.data && r.data.message) || 'We could not send your request. Check the fields and try again.');
          }
        })
        .catch(function () {
          setStatus('error', endpointStatusText);
        })
        .then(function () { if (submitBtn) { submitBtn.disabled = false; } });
    });
    if (field('form_started')) { field('form_started').value = String(Date.now()); }
  };

  /* rule(field, test, message): returns a validator for setupForm */
  var rule = function (name, message, test) {
    var fn = function (value, field) { return test(value, field) ? '' : message; };
    fn.field = name;
    return fn;
  };
  var notEmpty = function (name, message) {
    return rule(name, message, function (v) { return v(name) !== ''; });
  };

  var contactForm = doc.getElementById('contact-form');
  if (contactForm) {
    setupForm(contactForm, [
      notEmpty('name', 'Enter your name.'),
      notEmpty('business', 'Enter your business name.'),
      rule('email', 'Enter an email address such as name@example.com.', function (v) { return EMAIL_RE.test(v('email')); }),
      rule('phone', 'Enter a 10-digit US phone number, or leave it blank.', function (v) {
        var p = v('phone').replace(/\D/g, '');
        return p === '' || PHONE_RE.test(p);
      }),
      rule('message', 'Keep your message under 1,000 characters.', function (v) { return v('message').length <= 1000; }),
      rule('consent', 'Tick the consent box so we can reply to your request.', function (v, f) { return f('consent').checked; })
    ], 'Online sending is not switched on for this site yet. Your request was not sent. Please try again later.');
  }

  var demoForm = doc.getElementById('demo-form');
  if (demoForm) {
    setupForm(demoForm, [
      notEmpty('name', 'Enter your name.'),
      notEmpty('business', 'Enter your business name.'),
      rule('email', 'Enter a work email address. The demo number is sent there, not shown on this page.', function (v) { return EMAIL_RE.test(v('email')); }),
      rule('consent', 'Tick the box so we can send the demo number to your email.', function (v, f) { return f('consent').checked; })
    ], 'The demo line is not switched on for this site yet, so no number is available here. Ask for a setup call instead.');
  }

  /* Sticky mobile bar: hide while footer is visible so it never covers the final links */
  var bar = doc.querySelector('.sticky-bar');
  var foot = doc.querySelector('.site-footer');
  if (bar && foot && 'IntersectionObserver' in window) {
    var fio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { bar.style.visibility = en.isIntersecting ? 'hidden' : ''; });
    });
    fio.observe(foot);
  }
})();

/* Apple-style motion — iOS section ONLY */
(function(){
  var sec=document.getElementById('ios-apps'); if(!sec) return;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduce) return;
  sec.classList.add('ios-anim');
  var cards=sec.querySelectorAll('.ios-card');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('ios-in');io.unobserve(e.target);}});},{threshold:.18});
    cards.forEach(function(c){io.observe(c);});
  } else cards.forEach(function(c){c.classList.add('ios-in');});
  var title=sec.querySelector('.ios-title'), sub=sec.querySelector('.ios-sub'), ticking=false;
  function parallax(){
    var r=sec.getBoundingClientRect(), vh=window.innerHeight||1;
    var p=Math.max(0,Math.min(1,(vh-r.top)/(vh+r.height)));
    if(title) title.style.transform='translateY('+((p-.5)*-36)+'px) scale('+(0.96+p*0.04)+')';
    if(sub) sub.style.transform='translateY('+((p-.5)*-18)+'px)';
    ticking=false;
  }
  window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(parallax);}},{passive:true});
  parallax();
  if(window.matchMedia('(hover:hover) and (pointer:fine)').matches){
    cards.forEach(function(card){
      card.addEventListener('pointermove',function(ev){
        var r=card.getBoundingClientRect();
        var x=(ev.clientX-r.left)/r.width-.5, y=(ev.clientY-r.top)/r.height-.5;
        card.style.transform='perspective(1100px) rotateY('+(x*4)+'deg) rotateX('+(-y*4)+'deg) translateY(-4px)';card.style.setProperty('--mx',((x+.5)*100)+'%');card.style.setProperty('--my',((y+.5)*100)+'%');
      });
      card.addEventListener('pointerleave',function(){card.style.transform='';});
    });
  }
})();
