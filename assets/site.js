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

  /* Generic WAI-ARIA tabs with arrow keys (services explorer) */
  doc.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
    var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
    var select = function (tab, moveFocus) {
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
      var idx = tabs.indexOf(tab);
      var svcWorld = tab.closest ? tab.closest('.svc-world') : null;
      if (svcWorld) { svcWorld.setAttribute('data-world', ['0', '2', '3', '4'][idx] || '0'); }
      var counter = doc.getElementById('svc-count');
      if (counter) { counter.textContent = (idx + 1) + ' / ' + tabs.length; }
      var prev = doc.getElementById('svc-prev');
      var next = doc.getElementById('svc-next');
      if (prev) { prev.disabled = idx === 0; }
      if (next) { next.disabled = idx === tabs.length - 1; }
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
    var step = function (dir) {
      var cur = tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
      var n = Math.min(tabs.length - 1, Math.max(0, cur + dir));
      select(tabs[n], true);
    };
    var prevBtn = doc.getElementById('svc-prev');
    var nextBtn = doc.getElementById('svc-next');
    if (prevBtn) { prevBtn.addEventListener('click', function () { step(-1); }); }
    if (nextBtn) { nextBtn.addEventListener('click', function () { step(1); }); }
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
          ['assistant', 'I am sorry. Is anyone in danger, or is there a risk of damage that is getting worse right now?'],
          ['caller', 'It is getting worse. I need someone tonight if possible.'],
          ['assistant', 'Understood. I have marked this as an emergency and logged it for the on-call team. What is the address and the best number to reach you?'],
          ['caller', 'Sample Street 14. My number is 555 0142.']
        ],
        escalate: 'Emergency is escalated to the on-call contact you set during setup.'
      },
      overflow: {
        label: 'Overflow, busy line',
        urgency: 'Routine', window: 'Weekday morning', language: 'English', time: '11:40 am',
        lines: [
          ['assistant', 'Thanks for calling {business}. I am an AI assistant, and I can take your request while the team is on other calls.'],
          ['caller', 'Hi, I need help. {issue_caller}'],
          ['assistant', 'I can help with that. Is this urgent today, or can it wait until a weekday visit?'],
          ['caller', 'Not today. Sometime this week is fine, mornings work best.'],
          ['assistant', 'Thank you. I have logged it as routine with a weekday morning window. Can I have your name and the best number to confirm?'],
          ['caller', 'Sample caller. Call me at 555 0187.']
        ],
        escalate: 'Routine requests go to the queue your team works in order.'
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
        escalate: 'The assistant answers in the caller\u2019s language and logs the request in English for your team.'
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
        for (var i = 0; i < shown; i++) { addTurn(s.lines[i][0], fill(s.lines[i][1], state.trade, state.scenario)); }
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
        ['6:42 pm', 'Call rings out. The line goes to voicemail.'],
        ['6:44 pm', 'Caller leaves no message and calls the next company on the list.'],
        ['Next day', 'Your office sees one voicemail with no number. The job is already booked elsewhere.']
      ],
      booked: [
        ['6:42 pm', 'Call is answered by the assistant. It says it is AI and asks what is needed.'],
        ['6:44 pm', 'Name, address, issue, and urgency are captured. Emergencies are flagged for the on-call contact.'],
        ['6:46 pm', 'A ticket enters your queue. The caller is offered the next available window and gets a confirmation.']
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
        ? 'Outcome: no booking. The caller went elsewhere.'
        : 'Outcome: a ticket in your queue and a booking request for the caller.';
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
      live.textContent = 'Tap a bar to read the sample value.';
      var note = doc.createElement('p');
      note.className = 'wchart-note';
      note.textContent = 'Illustrative demo — sample data, not client results.';
      host.appendChild(title);
      host.appendChild(bars);
      host.appendChild(axis);
      host.appendChild(live);
      host.appendChild(note);
    };
    var growChart = function (host, delay) {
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

    var show = function (i, userAction) {
      cur = (i + N) % N;
      hero.setAttribute('data-world', String(cur));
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
    var WORLDS_HEX = ['#0B7A4B', '#F2A21B', '#066A73', '#FF7A59', '#6C3BE0', '#F5C518', '#B0134F', '#1D4DFF'];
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
    growChart(worlds[0].querySelector('.wchart'), 260);
    restart();
  }

  /* Story: active step and visual state follow scroll */
  var storyWrap = doc.getElementById('story');
  if (storyWrap) {
    var steps = Array.prototype.slice.call(storyWrap.querySelectorAll('.step-block'));
    var sps = Array.prototype.slice.call(storyWrap.querySelectorAll('.story-stage .sp'));
    var rail = storyWrap.querySelector('.story-rail');
    var railDots = rail ? Array.prototype.slice.call(rail.querySelectorAll('i')) : [];
    var stage = storyWrap.querySelector('.story-stage');
    if (rail && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { rail.classList.toggle('is-on', en.isIntersecting); });
      }, { threshold: 0.2 }).observe(storyWrap);
    }
    var setStep = function (idx) {
      steps.forEach(function (s, n) { s.classList.toggle('is-current', n === idx); });
      sps.forEach(function (sp, n) {
        sp.classList.toggle('on', n === idx);
        var inner = sp.firstElementChild;
        if (inner) { inner.classList.toggle('is-live', n === idx); }
      });
      railDots.forEach(function (d, n) { d.classList.toggle('on', n === idx); });
      storyWrap.setAttribute('data-world', String(idx));
    };
    if ('IntersectionObserver' in window && !reduceMotion) {
      var sio = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { setStep(steps.indexOf(en.target)); }
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      steps.forEach(function (s) { sio.observe(s); });
    }
    setStep(0);
    /* Scroll-linked stage: tilt and float follow the section's position (transform only) */
    if (stage && !reduceMotion && doc.body) {
      var floats = Array.prototype.slice.call(stage.querySelectorAll('.story-float'));
      var ticking = false;
      var place = function () {
        ticking = false;
        var r = storyWrap.getBoundingClientRect();
        var vh = window.innerHeight || 1;
        var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
        stage.style.setProperty('--ry', ((p - 0.5) * 10).toFixed(2) + 'deg');
        stage.style.setProperty('--rx', ((0.5 - p) * 4).toFixed(2) + 'deg');
        floats.forEach(function (f, n) {
          var k = (n + 1) * 26;
          f.style.transform = 'translate3d(0,' + ((p - 0.5) * -k).toFixed(1) + 'px,0)';
        });
      };
      var req = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(place); } };
      window.addEventListener('scroll', req, { passive: true });
      window.addEventListener('resize', req);
      place();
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

  /* ROI calculator: illustration only, assumptions shown */
  var roi = doc.getElementById('roi');
  if (roi) {
    var num = function (id) {
      var el = doc.getElementById(id);
      var v = parseFloat(el.value);
      var ok = isFinite(v) && v >= 0;
      el.setAttribute('aria-invalid', String(!ok));
      return ok ? v : null;
    };
    var money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
    var update = function () {
      var calls = num('roi-calls');
      var missedPct = num('roi-missed');
      var job = num('roi-job');
      var lowPct = num('roi-low');
      var highPct = num('roi-high');
      var out = doc.getElementById('roi-out');
      var msg = doc.getElementById('roi-error');
      var valid = [calls, missedPct, job, lowPct, highPct].every(function (v) { return v !== null; });
      if (!valid || missedPct > 100 || lowPct > 100 || highPct > 100 || lowPct > highPct) {
        msg.textContent = 'Check the numbers: percentages must be 0 to 100, the low share must not be above the high share, and all values must be 0 or more.';
        out.hidden = true;
        return;
      }
      msg.textContent = '';
      out.hidden = false;
      var missedMonth = calls * (52 / 12) * (missedPct / 100);
      var jobsLow = missedMonth * (lowPct / 100);
      var jobsHigh = missedMonth * (highPct / 100);
      doc.getElementById('roi-missed-month').textContent = Math.round(missedMonth).toLocaleString('en-US');
      doc.getElementById('roi-jobs').textContent = Math.round(jobsLow) + ' to ' + Math.round(jobsHigh);
      doc.getElementById('roi-rev').textContent = money(jobsLow * job) + ' to ' + money(jobsHigh * job);
      doc.getElementById('roi-a-calls').textContent = calls;
      doc.getElementById('roi-a-missed').textContent = missedPct;
      doc.getElementById('roi-a-low').textContent = lowPct;
      doc.getElementById('roi-a-high').textContent = highPct;
      doc.getElementById('roi-a-job').textContent = money(job);
    };
    var baseUpdate = update;
    update = function () {
      baseUpdate();
      var calls = parseFloat(doc.getElementById('roi-calls').value);
      var missed = parseFloat(doc.getElementById('roi-missed').value);
      var high = parseFloat(doc.getElementById('roi-high').value);
      if (!isFinite(calls) || calls <= 0) { return; }
      var m = Math.max(0, Math.min(100, missed || 0)) / 100;
      var h = Math.max(0, Math.min(100, high || 0)) / 100;
      var mBar = doc.getElementById('rc-missed');
      var hBar = doc.getElementById('rc-high');
      if (mBar) { mBar.style.setProperty('--v', m.toFixed(3)); }
      if (hBar) { hBar.style.setProperty('--v', (m * h).toFixed(3)); }
    };
    roi.querySelectorAll('input').forEach(function (i) { i.addEventListener('input', update); });
    update();
  }

  /* Cookie notice and analytics consent */
  var CHOICE_KEY = 'madadh-cookie-choice';
  var banner = doc.getElementById('cookie-banner');
  var analyticsLoaded = false;
  var getChoice = function () { try { return window.localStorage.getItem(CHOICE_KEY); } catch (err) { return null; } };
  var saveChoice = function (v) { try { window.localStorage.setItem(CHOICE_KEY, v); } catch (err) { /* storage blocked */ } };
  var loadAnalytics = function () {
    var id = window.MADADH_GA_ID;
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
  var tsKey = window.MADADH_TURNSTILE_SITE_KEY;
  if (tsKey && doc.querySelector('[data-turnstile]')) {
    var ts = doc.createElement('script');
    ts.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    ts.async = true;
    ts.defer = true;
    doc.head.appendChild(ts);
    doc.querySelectorAll('[data-turnstile]').forEach(function (el) { el.setAttribute('data-sitekey', tsKey); el.classList.add('cf-turnstile'); });
  }

  /* Forms: contact and demo. Both post to the lead Worker set in window.MADADH_LEAD_ENDPOINT. */
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^\d{10}$/;
  var MIN_FILL_MS = 3000;
  var LEAD_ENDPOINT = String(window.MADADH_LEAD_ENDPOINT || '');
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
        setStatus('error', 'Please fix the highlighted fields.');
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
      if (!form._madadhIdem) { form._madadhIdem = newIdemKey(); }
      body.set('idem_key', form._madadhIdem);
      body.set('source_page', window.location.pathname);
      body.set('utm', window.location.search ? window.location.search.slice(1, 300) : '');
      fetch(LEAD_ENDPOINT, { method: 'POST', body: body, headers: { 'Accept': 'application/json' } })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
        })
        .then(function (r) {
          if (r.status === 200 && r.data.ok) {
            form._madadhIdem = null;
            form.reset();
            if (field('form_started')) { field('form_started').value = String(Date.now()); }
            setStatus('ok', r.data.message || 'Thanks. Your request was sent.');
          } else if (r.status === 503) {
            setStatus('error', endpointStatusText);
          } else if (r.status === 429) {
            setStatus('error', 'Too many attempts from this connection. Please wait a few minutes, or use the contact form later.');
          } else {
            setStatus('error', (r.data && r.data.message) || 'Your request could not be sent. Please check the fields and try again.');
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
    ], 'Online sending is not connected on this site yet. Your request was not sent. Please try again later.');
  }

  var demoForm = doc.getElementById('demo-form');
  if (demoForm) {
    setupForm(demoForm, [
      notEmpty('name', 'Enter your name.'),
      notEmpty('business', 'Enter your business name.'),
      rule('email', 'Enter a work email address. The demo number is sent there, not shown on this page.', function (v) { return EMAIL_RE.test(v('email')); }),
      rule('consent', 'Tick the box so we can send the demo number to your email.', function (v, f) { return f('consent').checked; })
    ], 'The demo line is not connected on this site yet, so no number is available here. Ask for a setup call instead.');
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
