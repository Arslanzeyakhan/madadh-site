(function () {
  'use strict';
  var canvas = document.getElementById('pl-canvas');
  if (!canvas) { return; }

  var doc = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (id) { return doc.getElementById(id); };
  var all = function (sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); };
  var make = function (tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) { n.className = cls; }
    if (text != null) { n.textContent = text; }
    return n;
  };

  /* ---------- Illustrative sample data (labelled on page) ---------- */
  var NAMES = [
    'The call comes in', 'AI answers and says so', 'The details are captured', 'The ticket is written',
    'Your team is notified', 'The slot is booked', 'The reminder goes out'
  ];
  var DUR = [3200, 3600, 6200, 4200, 3600, 4200, 4200];
  var VIEW = [
    ['What the caller hears: the phone rings at the front desk.', 'What your team sees: the call is in your queue, not lost on hold.'],
    ['What the caller hears: a greeting that says it is AI.', 'What your team sees: the call is answered and the AI notice is logged.'],
    ['What the caller hears: they talk in their own words.', 'What your team sees: each line becomes part of the transcript.'],
    ['What the caller hears: a read-back of what was written down.', 'What your team sees: one ticket with the fields staff need.'],
    ['What the caller hears: nothing changes for them.', 'What your team sees: the urgent item jumps to the top of the queue.'],
    ['What the caller hears: they pick a time that is open.', 'What your team sees: the slot is booked in the calendar.'],
    ['What the caller hears: a text or call comes before the visit.', 'What your team sees: the reminder goes out and fewer people forget.']
  ];
  var GREET = {
    en: 'Thanks for calling. This is the Maddadh AI assistant. This call may be recorded.',
    es: 'Gracias por llamar. Este es el asistente de IA de Maddadh. Esta llamada puede ser grabada.',
    ur: 'کال کرنے کا شکریہ۔ یہ Maddadh کا AI اسسٹنٹ ہے۔ اس کال کو ریکارڈ کیا جا سکتا ہے۔'
  };
  var DISC = {
    en: 'This is the Maddadh AI assistant. This call may be recorded.',
    es: 'Este es el asistente de IA de Maddadh. Esta llamada puede ser grabada.',
    ur: 'یہ Maddadh کا AI اسسٹنٹ ہے۔ اس کال کو ریکارڈ کیا جا سکتا ہے۔'
  };
  var SCEN = {
    plumbing: {
      greet: 'en', clock: '2:14 AM', missed: 12, urgent: 2,
      tx: [
        ['Caller', 'Hi, water is coming through my kitchen ceiling.'],
        ['Maddadh', 'I am sorry. Is water still coming in right now?'],
        ['Caller', 'Yes, a lot. I have a bucket under it. The address is 14 Ash Lane.'],
        ['Maddadh', 'Thanks. I have logged this as urgent and alerted the on-call team.']
      ],
      fields: [['Name', 'Sample caller'], ['Callback', '555-0142'], ['Address', '14 Ash Lane'], ['Issue', 'Active leak, kitchen ceiling'], ['Urgency', 'Emergency']],
      badge: ['Emergency', 'is-urgent'],
      review: 'Ticket ready. Your team is alerted before the caller hangs up.',
      queue: [['Routine', 'Quote request, bathroom', '9:02 AM'], ['Routine', 'Boiler service, next month', '9:10 AM'], ['Emergency', 'Active leak, 14 Ash Lane', '2:14 AM']],
      notify: 'On-call team alerted. Sample flow only.',
      slotDay: null, slotLabel: 'No booking needed. This emergency goes straight to on-call.',
      remind: 'No reminder needed for an emergency visit.', riskOn: 'Not applicable to this emergency.', riskOff: 'Not applicable to this emergency.'
    },
    dental: {
      greet: 'en', clock: '11:40 AM', missed: 18, urgent: -1,
      tx: [
        ['Caller', 'I need to move my cleaning, is Thursday free?'],
        ['Maddadh', 'Let me check the calendar. Thursday has an opening at 2:30 PM.'],
        ['Caller', 'Perfect, book that please. Can you text me a reminder?'],
        ['Maddadh', 'Booked. A text reminder will go out the day before.']
      ],
      fields: [['Name', 'Sample patient'], ['Callback', '555-0177'], ['Visit', 'Cleaning, moved'], ['Slot', 'Thursday 2:30 PM'], ['Reminder', 'Text, day before']],
      badge: ['Booked', 'is-ok'],
      review: 'The slot is booked and the reminder is set.',
      queue: [['Routine', 'Move cleaning, Thursday', '11:31 AM'], ['Routine', 'New patient enquiry', '11:36 AM'], ['Routine', 'Invoice question', '11:40 AM']],
      notify: 'The front desk sees the booking. Sample flow only.',
      slotDay: 3, slotLabel: 'Thursday 2:30 PM. Booked in the sample calendar.',
      remind: 'Text reminder set for Wednesday, the day before.', riskOn: 'Reminder set. Fewer people forget their visit with a reminder.', riskOff: 'No reminder set. More people forget their visit without one.'
    },
    spanish: {
      greet: 'es', clock: '6:50 PM', missed: 9, urgent: 1,
      tx: [
        ['Caller', 'Hola, necesito hablar con alguien sobre mi factura.'],
        ['Maddadh', 'Con gusto le ayudo. ¿Es sobre un cobro que no reconoce?'],
        ['Caller', 'Sí, hay un cargo doble. Mi número es el 555-0163.'],
        ['Maddadh', 'Gracias. Lo he registrado y lo paso al equipo de facturación.']
      ],
      fields: [['Nombre', 'Sample caller'], ['Teléfono', '555-0163'], ['Asunto', 'Cargo doble en factura'], ['Idioma', 'Español']],
      badge: ['Flagged', 'is-flag'],
      review: 'Ticket ready in Spanish. Billing sees the flag first.',
      queue: [['Routine', 'Hours question', '6:41 PM'], ['Flagged', 'Double charge, invoice', '6:48 PM'], ['Routine', 'Opening times', '6:50 PM']],
      notify: 'The billing team is alerted. Sample flow only.',
      slotDay: 1, slotLabel: 'Tuesday 10:00 AM. Booked in the sample calendar.',
      remind: 'Reminder in Spanish set for Monday.', riskOn: 'Reminder set in Spanish. Fewer people forget their visit with a reminder.', riskOff: 'No reminder set. More people forget their visit without one.'
    },
    overflow: {
      greet: 'en', clock: '9:30 PM', missed: 15, urgent: -1,
      tx: [
        ['Caller', 'Can I still book an appointment for this week?'],
        ['Maddadh', 'Yes. The calendar has openings on Friday morning.'],
        ['Caller', 'Friday at nine works.'],
        ['Maddadh', 'Done. You will get a confirmation message after this call.']
      ],
      fields: [['Name', 'Sample caller'], ['Callback', '555-0191'], ['Request', 'Appointment this week'], ['Slot', 'Friday 9:00 AM']],
      badge: ['Booked', 'is-ok'],
      review: 'Booked after hours. Nothing waited until morning.',
      queue: [['Routine', 'Appointment request', '9:12 PM'], ['Routine', 'Question about quote', '9:20 PM'], ['Routine', 'Reschedule, Friday', '9:30 PM']],
      notify: 'Staff see the booking in the morning. Sample flow only.',
      slotDay: 4, slotLabel: 'Friday 9:00 AM. Booked in the sample calendar.',
      remind: 'Confirmation message set for after the call.', riskOn: 'Confirmation set. Fewer people forget their visit with a reminder.', riskOff: 'No confirmation set. More people forget their visit without one.'
    }
  };

  var COST = {
    monthly: [
      { n: 'Answering service or seat', v: 0.8, t: 'You pay this every month, whether the phone rings or not. Shape only, not a price.' },
      { n: 'After-hours and overflow hours', v: 0.55, t: 'You pay this every month for extra hours that cover overflow and after-hours calls. Shape only.' },
      { n: 'Jobs lost to unanswered calls', v: 0.6, t: 'This is lost work, not a bill. Shape only. Put your own numbers in the calculator below.' },
      { n: 'Your own phone and AI usage', v: 0.25, t: 'You pay this every month on your own accounts, if you choose them. Shape only.' }
    ],
    onetime: [
      { n: 'Maddadh setup (scoped)', v: 0.45, t: 'Scoped after discovery. Covers design, build, setup, testing, and handover. Your quote is confirmed in writing before work starts.' },
      { n: 'Phone line (your account)', v: 0.2, t: 'Your own account, billed at cost. You own it after handover.' },
      { n: 'AI usage (your account)', v: 0.25, t: 'Your own account, billed at cost. You own it after handover.' },
      { n: 'Optional ongoing support', v: 0.15, t: 'Optional and scoped separately in writing if you want Maddadh to keep optimizing the system.' }
    ]
  };

  /* ---------- State and timers ---------- */
  var st = { stage: 0, scen: 'plumbing', lang: 'en', reminders: true, view: 'team', playing: false, playT: null, shape: 'monthly', tip: 0 };
  var timers = [];
  var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
  var clearLater = function () { while (timers.length) { clearTimeout(timers.pop()); } };
  var stageEl = function () { return doc.querySelector('.pl-stage-section'); };

  /* Counter tween: transform-free text update, eased, honours reduced motion */
  var tweens = {};
  var tween = function (id, to, fmt) {
    var node = $(id);
    if (!node) { return; }
    if (reduce || !window.requestAnimationFrame) { node.textContent = fmt(to); node.dataset.v = to; return; }
    var from = parseFloat(node.dataset.v) || 0;
    node.dataset.v = to;
    var t0 = null;
    cancelAnimationFrame(tweens[id]);
    var c1 = 1.70158, c3 = c1 + 1;
    var step = function (now) {
      if (t0 === null) { t0 = now; }
      var k = Math.min(1, (now - t0) / 380);
      var e = 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      node.textContent = fmt(from + (to - from) * e);
      if (k < 1) { tweens[id] = requestAnimationFrame(step); }
    };
    tweens[id] = requestAnimationFrame(step);
  };
  var fmtInt = function (n) { return String(Math.max(0, Math.round(n))); };
  var fmtMoney = function (n) { return '$' + Math.max(0, Math.round(n)).toLocaleString('en-US'); };

  /* ---------- Stage engine ---------- */
  var ENTER = [];

  ENTER[0] = function () {
    var node = $('pl-missed');
    var sc = SCEN[st.scen];
    $('pl-clock').textContent = sc.clock;
    node.textContent = '0';
    for (var k = 1; k <= sc.missed; k++) {
      (function (k) { later(function () { node.textContent = String(k); }, reduce ? 0 : k * 70); })(k);
    }
  };

  ENTER[1] = function () {};

  ENTER[2] = function () {
    var sc = SCEN[st.scen];
    var ol = $('pl-tx');
    ol.textContent = '';
    var t = 0;
    var perChar = 18;
    sc.tx.forEach(function (line) {
      var li = make('li', '');
      li.appendChild(make('b', '', line[0]));
      var sp = make('span', '', '');
      li.appendChild(sp);
      ol.appendChild(li);
      var start = t, text = line[1];
      if (reduce) { sp.textContent = text; li.classList.add('is-on'); }
      else {
        later(function () { li.classList.add('is-on'); }, start);
        for (var k = 1; k <= text.length; k++) {
          (function (k) { later(function () { sp.textContent = text.slice(0, k); }, start + k * perChar); })(k);
        }
      }
      t = start + text.length * perChar + 300;
    });
    var fl = $('pl-fields-fly');
    fl.textContent = '';
    sc.fields.forEach(function (f, i) {
      var li = make('li', 'pl-f');
      li.appendChild(make('b', '', f[0]));
      li.appendChild(doc.createTextNode(' ' + f[1]));
      fl.appendChild(li);
      if (reduce) { li.classList.add('is-on'); }
      else { later(function () { li.classList.add('is-on'); }, 400 + i * (t / sc.fields.length)); }
    });
  };

  ENTER[3] = function () {
    var sc = SCEN[st.scen];
    var dl = $('pl-ticket-fields');
    dl.textContent = '';
    var review = $('pl-review');
    review.textContent = '';
    var badge = $('pl-badge');
    badge.textContent = sc.badge[0];
    badge.className = 'pl-badge ' + sc.badge[1];
    sc.fields.forEach(function (f, i) {
      var row = make('div', 'pl-row');
      row.appendChild(make('dt', '', f[0]));
      row.appendChild(make('dd', '', f[1]));
      dl.appendChild(row);
      if (reduce) { row.classList.add('is-on'); }
      else { later(function () { row.classList.add('is-on'); }, 380 * i + 200); }
    });
    var after = reduce ? 0 : 380 * sc.fields.length + 200;
    later(function () { review.textContent = sc.review; }, after);
  };

  ENTER[4] = function () {
    var sc = SCEN[st.scen];
    var q = $('pl-queue');
    var items = sc.queue.map(function (it) { return { cls: it[0], text: it[1], time: it[2] }; });
    var draw = function (order) {
      q.textContent = '';
      order.forEach(function (it, i) {
        var urgent = it.cls === 'Emergency' || it.cls === 'Flagged';
        var li = make('li', 'pl-q' + (urgent ? ' is-urgent' : '') + (i === 0 && urgent ? ' is-moved' : ''));
        li.appendChild(make('b', '', it.cls));
        li.appendChild(doc.createTextNode(' ' + it.text + ' '));
        li.appendChild(make('span', '', it.time));
        q.appendChild(li);
      });
    };
    draw(items);
    if (sc.urgent >= 0) {
      var go = function () {
        var u = items.splice(sc.urgent, 1)[0];
        items.unshift(u);
        draw(items);
      };
      if (reduce) { go(); } else { later(go, 1100); }
    }
    var notify = $('pl-notify');
    notify.textContent = sc.notify;
    notify.classList.remove('is-on');
    later(function () { notify.classList.add('is-on'); }, reduce ? 0 : 1300);
  };

  ENTER[5] = function () {
    var sc = SCEN[st.scen];
    var slot = $('pl-slot');
    slot.classList.remove('is-on');
    if (sc.slotDay == null) {
      slot.hidden = true;
    } else {
      slot.hidden = false;
      slot.style.setProperty('--day', sc.slotDay);
      later(function () { slot.classList.add('is-on'); }, reduce ? 0 : 500);
    }
    $('pl-slot-label').textContent = sc.slotLabel;
    $('pl-remind-text').textContent = sc.remind;
    applyRemind();
  };

  ENTER[6] = function () {
    var bars = all('.pl-fbar i');
    var vals = [1, 0.66, 0.38, 0.2];
    bars.forEach(function (b) { b.style.transform = 'scaleX(0)'; });
    later(function () {
      bars.forEach(function (b, i) { b.style.transform = 'scaleX(' + vals[i] + ')'; });
    }, reduce ? 0 : 80);
    var stars = all('.pl-stars span');
    stars.forEach(function (s) { s.classList.remove('is-on'); });
    stars.forEach(function (s, i) {
      later(function () { s.classList.add('is-on'); }, reduce ? 0 : 200 + i * 140);
    });
  };

  var applyRemind = function () {
    var sc = SCEN[st.scen];
    var on = st.reminders;
    var b = $('pl-remind-toggle');
    b.textContent = on ? 'Reminders on' : 'Reminders off';
    b.setAttribute('aria-pressed', String(on));
    $('pl-remind').classList.toggle('is-off', !on);
    $('pl-risk').textContent = on ? sc.riskOn : sc.riskOff;
  };

  var render = function () {
    clearLater();
    var s = st.stage;
    canvas.setAttribute('data-world', String(s));
    if (stageEl()) { stageEl().setAttribute('data-world', String(s)); }
    all('.pl-cell').forEach(function (c, i) {
      if (i === s) { c.setAttribute('aria-current', 'step'); } else { c.removeAttribute('aria-current'); }
    });
    all('.pl-scene').forEach(function (sc) {
      sc.classList.toggle('is-on', Number(sc.getAttribute('data-scene')) === s);
    });
    $('pl-now').textContent = 'Step ' + (s + 1) + ' of 7: ' + NAMES[s];
    $('pl-scrub').setAttribute('aria-valuetext', 'Step ' + (s + 1) + ' of 7: ' + NAMES[s]);
    var vi = st.view === 'team' ? 1 : 0;
    $('pl-view-text').textContent = VIEW[s][vi];
    ENTER[s]();
  };

  var pause = function () {
    st.playing = false;
    clearTimeout(st.playT);
    var b = $('pl-play');
    b.textContent = 'Play all seven steps';
    b.setAttribute('aria-pressed', 'false');
  };

  var go = function (n, o) {
    o = o || {};
    n = Math.max(0, Math.min(6, n));
    if (!o.keep) { pause(); }
    st.stage = n;
    if (!o.fromScrub) { $('pl-scrub').value = String(n * 100); }
    render();
  };

  var schedule = function () {
    clearTimeout(st.playT);
    st.playT = setTimeout(function () {
      if (st.stage >= 6) { pause(); return; }
      go(st.stage + 1, { keep: true });
      schedule();
    }, DUR[st.stage]);
  };

  var play = function () {
    if (st.playing) { pause(); return; }
    if (st.stage >= 6) { go(0, { keep: true }); }
    st.playing = true;
    var b = $('pl-play');
    b.textContent = 'Pause';
    b.setAttribute('aria-pressed', 'true');
    schedule();
  };

  /* Scroll the detail canvas into view only when a cell tap leaves it off-screen */
  var ensureVisible = function () {
    var r = canvas.getBoundingClientRect();
    if (r.bottom < 90 || r.top > window.innerHeight * 0.7) {
      canvas.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }
  };

  /* ---------- Scrub and stage controls ---------- */
  $('pl-play').addEventListener('click', play);
  $('pl-loop').addEventListener('click', function () { go(0); });
  $('pl-scrub').addEventListener('input', function (e) {
    pause();
    var n = Math.min(6, Math.floor(Number(e.target.value) / 100));
    if (n !== st.stage) { go(n, { keep: true, fromScrub: true }); }
  });

  all('.pl-cell').forEach(function (cell, i) {
    cell.addEventListener('click', function () { go(i); ensureVisible(); });
    if (fine) {
      cell.addEventListener('mouseenter', function () { if (st.stage !== i) { go(i); } });
    }
    if (!reduce && fine) {
      cell.addEventListener('pointermove', function (e) {
        var r = cell.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        cell.style.transform = 'perspective(700px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 10).toFixed(2) + 'deg) translateY(-3px)';
      });
      cell.addEventListener('pointerleave', function () { cell.style.transform = ''; });
    }
  });

  var cells = $('pl-cells');
  if (cells) {
    cells.addEventListener('keydown', function (e) {
      var list = all('.pl-cell');
      var cur = list.indexOf(doc.activeElement);
      if (cur < 0) { return; }
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { next = Math.min(list.length - 1, cur + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { next = Math.max(0, cur - 1); }
      else if (e.key === 'Home') { next = 0; }
      else if (e.key === 'End') { next = list.length - 1; }
      if (next === null) { return; }
      e.preventDefault();
      list[next].focus();
      go(next);
      ensureVisible();
    });
  }

  /* Flow 'view' toggle */
  all('.pl-view-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      st.view = b.getAttribute('data-view');
      all('.pl-view-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('pl-view-text').textContent = VIEW[st.stage][st.view === 'team' ? 1 : 0];
    });
  });

  /* Scenario and language */
  var applyLang = function () {
    var lang = st.lang;
    all('.pl-lang').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
    var g = $('pl-greet'), d = $('pl-disclose');
    g.textContent = GREET[lang];
    d.textContent = DISC[lang];
    [g, d].forEach(function (n) {
      n.setAttribute('lang', lang);
      n.setAttribute('dir', lang === 'ur' ? 'rtl' : 'ltr');
    });
  };
  all('.pl-scen').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = b.getAttribute('data-scenario');
      st.scen = key;
      all('.pl-scen').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      st.lang = SCEN[key].greet;
      applyLang();
      render();
    });
  });
  all('.pl-lang').forEach(function (b) {
    b.addEventListener('click', function () {
      st.lang = b.getAttribute('data-lang');
      applyLang();
    });
  });

  /* Reminders toggle */
  $('pl-remind-toggle').addEventListener('click', function () {
    st.reminders = !st.reminders;
    applyRemind();
  });

  /* Accordions: guardrails, handover checklist, ticket detail */
  all('.pl-guard, .pl-hand-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var body = $(b.getAttribute('aria-controls'));
      var open = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(open));
      if (body) { body.hidden = !open; }
    });
  });
  var tk = $('pl-ticket-open');
  if (tk) {
    tk.addEventListener('click', function () {
      var det = $('pl-ticket-detail');
      var open = tk.getAttribute('aria-expanded') !== 'true';
      tk.setAttribute('aria-expanded', String(open));
      tk.textContent = open ? 'Close the ticket' : 'Open the ticket';
      if (det) { det.hidden = !open; }
    });
  }

  /* Race: replay + scrub, with a single rAF loop */
  var raceRaf = null;
  var setRace = function (p) {
    p = Math.max(0, Math.min(100, p));
    $('pl-fill-vm').style.transform = 'scaleX(' + (p / 100) + ')';
    $('pl-fill-ours').style.transform = 'scaleX(' + (p / 100) + ')';
    all('.pl-marks li').forEach(function (li) {
      li.classList.toggle('is-on', p >= Number(li.getAttribute('data-at')) * 100);
    });
    $('pl-race-scrub').value = String(Math.round(p));
    $('pl-race-scrub').setAttribute('aria-valuetext', Math.round(p) + '% of the illustrative timeline');
  };
  var replay = function () {
    cancelAnimationFrame(raceRaf);
    if (reduce) { setRace(100); return; }
    var t0 = null, dur = 6000;
    setRace(0);
    var step = function (ts) {
      if (t0 === null) { t0 = ts; }
      var p = Math.min(100, (ts - t0) / dur * 100);
      setRace(p);
      if (p < 100) { raceRaf = requestAnimationFrame(step); }
    };
    raceRaf = requestAnimationFrame(step);
  };
  $('pl-race-replay').addEventListener('click', replay);
  $('pl-race-scrub').addEventListener('input', function (e) {
    cancelAnimationFrame(raceRaf);
    setRace(Number(e.target.value));
  });

  /* Cost toggle with tips */
  var showTip = function (i) {
    var rows = COST[st.shape];
    st.tip = i;
    $('pl-tip').textContent = rows[i].n + ': ' + rows[i].t;
    all('.pl-col').forEach(function (c, j) { c.setAttribute('aria-pressed', String(j === i)); });
  };
  var drawCost = function (animate) {
    var rows = COST[st.shape];
    all('.pl-col').forEach(function (c, i) {
      var r = rows[i];
      c.querySelector('.pl-col-name').textContent = r.n;
      var bar = c.querySelector('.pl-bar');
      bar.style.setProperty('--v', animate === false ? '0' : String(r.v));
      if (animate === false) { bar.style.transition = 'none'; bar.offsetWidth; bar.style.transition = ''; }
    });
    showTip(0);
    if (reduce) {
      all('.pl-col .pl-bar').forEach(function (b, i) { b.style.setProperty('--v', String(rows[i].v)); });
    }
  };
  all('.pl-cost-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      st.shape = b.getAttribute('data-shape');
      all('.pl-cost-btn').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      drawCost(true);
    });
  });
  all('.pl-col').forEach(function (c, i) {
    c.addEventListener('pointerenter', function () { if (fine) { showTip(i); } });
    c.addEventListener('focus', function () { showTip(i); });
    c.addEventListener('click', function () { showTip(i); });
  });

  /* Calculator */
  var num = function (id) {
    var v = parseFloat($(id).value);
    return isFinite(v) && v > 0 ? v : 0;
  };
  var calc = function () {
    var calls = num('c-calls');
    var miss = Math.min(100, num('c-missed'));
    var rec = Math.min(100, num('c-recover'));
    var val = num('c-value');
    var ans = num('c-answer');
    var hrs = num('c-hours');
    var rate = num('c-rate');
    var missed = calls * (52 / 12) * miss / 100;
    var jobs = missed * rec / 100;
    var value = jobs * val;
    var cost = ans + hrs * rate * (52 / 12);
    tween('o-missed', missed, fmtInt);
    tween('o-jobs', jobs, fmtInt);
    tween('o-value', value, fmtMoney);
    tween('o-cost', cost, fmtMoney);
    var max = Math.max(value, cost, 1);
    $('cmp-a').style.transform = 'scaleX(' + (value / max).toFixed(3) + ')';
    $('cmp-b').style.transform = 'scaleX(' + (cost / max).toFixed(3) + ')';
  };
  var calcForm = $('pl-calc');
  if (calcForm) {
    calcForm.addEventListener('submit', function (e) { e.preventDefault(); calc(); });
    calcForm.addEventListener('input', calc);
  }

  /* Chips: depth parallax on scroll (transform only) */
  var chips = all('.pl-chip');
  var ticking = false;
  var placeChips = function () {
    ticking = false;
    var r = canvas.getBoundingClientRect();
    var p = r.top + r.height / 2 - window.innerHeight / 2;
    chips.forEach(function (c) {
      var d = parseFloat(c.style.getPropertyValue('--d')) || 0;
      c.style.transform = 'translate3d(0,' + (p * d / 100).toFixed(1) + 'px,0)';
    });
  };
  if (chips.length && !reduce) {
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(placeChips); }
    }, { passive: true });
    placeChips();
  }

  /* Fire once when the element is first seen */
  var onceVisible = function (node, fn) {
    if (!node) { return; }
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { io.disconnect(); fn(); }
    }, { threshold: 0.3 });
    io.observe(node);
  };

  /* ---------- Init ---------- */
  all('.pl-stars').forEach(function (s) {
    s.textContent = '';
    for (var i = 0; i < 5; i++) { s.appendChild(make('span', '', '★')); }
  });
  applyLang();
  drawCost(false);
  onceVisible(doc.querySelector('.pl-race-section'), replay);
  onceVisible(doc.querySelector('.pl-cost-section'), function () { drawCost(true); });
  if (reduce) { setRace(100); }
  calc();
  go(0);
})();
