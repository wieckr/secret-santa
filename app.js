(() => {
  'use strict';

  const { KIDS, FIRST_YEAR, areSiblings, drawForYear, santasForYear } = window.Santa;

  const COLORS = {
    Lexi: '#e63946',
    Aiden: '#1f9e8f',
    Rylee: '#ef8a3a',
    Henry: '#3f7cc4',
    Ethan: '#8e5fd0',
    Penn: '#e2609a',
    Murphy: '#3a9d47',
    Perry: '#d39a1a',
    Graham: '#27a4d3',
  };

  const CHALLENGES = [
    'Open it wearing oven mitts (or socks on your hands)!',
    'Open it with one hand behind your back.',
    'Shake it and guess what is inside before you open it.',
    'Open it with your eyes closed.',
    'Give us your best "Ho ho ho!" first.',
    'Sing one line of Jingle Bells before you open it.',
    'Open it in super slow motion.',
    'Open it as fast as you can. Everybody count down from 5!',
    'Do a happy dance before you open it.',
    'Open it standing on one foot.',
    'Talk like an elf until your turn is over.',
    'Everybody drumroll on your knees while it gets opened!',
    'Strike a pose with your present for a photo first. 📸',
    'Open it using only your elbows for the first 10 seconds.',
    'Say thank you in your silliest voice.',
    'Tell everyone your favorite thing about Christmas first.',
    // Add new ones at the end so a game already in progress keeps its challenges.
    'Open it like a T. rex, with tiny arms tucked in.',
    'Walk to your present like a penguin.',
    'Crab-walk to your present.',
    'Make your best reindeer noise first.',
    'Open it like a robot. Beep boop!',
    'Open it like a cat: paws only, no thumbs!',
    'Open it in your best pirate voice. Arrr!',
    'Whisper everything until the paper is off.',
    'Open it without making a single sound. If you giggle, everybody cheers!',
    'Balance the present on your head for 5 seconds first.',
    'Spin around three times, then open it.',
    'Do five jumping jacks, then open it.',
    'Freeze like a snowman for 5 seconds, then go!',
    'Pretend it is super heavy when you pick it up.',
    'Pass the present around the whole circle before you open it.',
    'High-five everyone in the room before you open it.',
    'Give your present a hug and say "I love you already."',
    'Sniff it like a detective and guess what is inside.',
    'Give a 10-second speech about what you hope is inside.',
    'Name three reindeer before you rip the paper.',
    'Tell a joke first. Bonus points if it is about a snowman.',
    'Everybody hums a Christmas song until the paper is off.',
    'Everybody chants your name while you open it.',
    'Everybody claps a beat and you unwrap to the rhythm.',
    'Let the person on your left tear the first piece of paper.',
    'A grown-up is your hands: you point, they rip!',
    'Open it with your feet for the first 10 seconds.',
    'Unwrap it as neatly as you possibly can. No rips!',
    'The youngest person here counts out loud while you open it. How high can they get?',
    'Wear a piece of the wrapping paper as a hat when you are done.',
    'Take a big bow when the paper is off.',
  ];

  const MIN_YEAR = Math.min(FIRST_YEAR, new Date().getFullYear());
  const MAX_YEAR = 2099;

  const stage = document.getElementById('stage');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- small helpers ----------

  function h(tag, props, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props || {})) {
      if (value == null || value === false) continue;
      if (key === 'class') node.className = value;
      else if (key === 'style') node.style.cssText = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) {
      if (child != null && child !== false) node.append(child);
    }
    return node;
  }

  const store = {
    get(key) {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* private mode: just don't remember */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) { /* same */ }
    },
  };

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const mod = (n, m) => ((n % m) + m) % m;

  function randomInt(n) {
    if (window.crypto && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] % n;
    }
    return Math.floor(Math.random() * n);
  }

  // Every screen change bumps this, so an animation left running on the old
  // screen knows to stop.
  let screenId = 0;
  let onScreen = '';

  function show(name, ...nodes) {
    screenId++;
    onScreen = name;
    stage.replaceChildren(h('section', { class: 'view' }, ...nodes));
    window.scrollTo(0, 0);
    return screenId;
  }

  function nameTag(name) {
    return h('span', { class: 'name-tag', style: `--c:${COLORS[name]}` }, name);
  }

  // ---------- sound ----------

  const Sound = (() => {
    let ctx = null;
    let muted = store.get('ss-muted') === '1';

    function audio() {
      if (!ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function tone(freq, dur, opts) {
      if (muted) return;
      const c = audio();
      if (!c) return;
      const { type = 'triangle', gain = 0.08, delay = 0 } = opts || {};
      const t = c.currentTime + delay;
      const osc = c.createOscillator();
      const vol = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      vol.gain.setValueAtTime(gain, t);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(vol).connect(c.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    return {
      tick: () => tone(880, 0.05, { gain: 0.05 }),
      shake: () => {
        tone(196, 0.09, { type: 'square', gain: 0.035 });
        tone(247, 0.09, { type: 'square', gain: 0.035, delay: 0.1 });
        tone(196, 0.09, { type: 'square', gain: 0.035, delay: 0.2 });
      },
      pop: () => tone(330, 0.25, { type: 'sine', gain: 0.1 }),
      tada: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.4, { gain: 0.09, delay: i * 0.11 })),
      oops: () => {
        tone(392, 0.2, { gain: 0.07 });
        tone(330, 0.3, { gain: 0.07, delay: 0.18 });
      },
      get muted() { return muted; },
      toggle() {
        muted = !muted;
        store.set('ss-muted', muted ? '1' : '0');
        if (!muted) tone(880, 0.15);
      },
    };
  })();

  // ---------- snow and confetti ----------

  const FX = (() => {
    const canvas = document.getElementById('fx');
    const g = canvas.getContext('2d');
    const palette = ['#e63946', '#f6c453', '#1f8a4c', '#3f7cc4', '#ffffff', '#e2609a'];
    let W = 0;
    let H = 0;
    let flakes = [];
    let confetti = [];
    let last = 0;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = reduceMotion ? 0 : Math.round(Math.min(70, (W * H) / 14000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1 + Math.random() * 2.4,
        speed: 14 + Math.random() * 30,
        drift: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.5,
      }));
    }

    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      g.clearRect(0, 0, W, H);

      g.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.speed * dt;
        f.drift += dt;
        f.x += Math.sin(f.drift) * 12 * dt;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        g.globalAlpha = f.alpha;
        g.beginPath();
        g.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        g.fill();
      }

      for (const p of confetti) {
        p.vy += 900 * dt;
        p.vx *= 1 - 1.2 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.spin += p.spinSpeed * dt;
        p.life -= dt;
        g.globalAlpha = Math.max(0, Math.min(1, p.life));
        g.fillStyle = p.color;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.spin);
        g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.spin * 1.7)) + 1);
        g.restore();
      }
      confetti = confetti.filter((p) => p.life > 0 && p.y < H + 40);
      g.globalAlpha = 1;

      requestAnimationFrame(frame);
    }

    function piece(x, y, vx, vy) {
      return {
        x, y, vx, vy,
        w: 6 + Math.random() * 7,
        h: 8 + Math.random() * 8,
        spin: Math.random() * 6,
        spinSpeed: (Math.random() - 0.5) * 14,
        life: 2 + Math.random() * 1.4,
        color: palette[randomInt(palette.length)],
      };
    }

    // A pop of confetti out of one spot (an element, or the middle of the screen).
    function burst(target, count = 130) {
      if (reduceMotion) return;
      let x = W / 2;
      let y = H / 3;
      if (target) {
        const box = target.getBoundingClientRect();
        x = box.left + box.width / 2;
        y = box.top + box.height / 2;
      }
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const power = 200 + Math.random() * 520;
        confetti.push(piece(x, y, Math.cos(angle) * power, Math.sin(angle) * power - 320));
      }
    }

    // Confetti falling from the top, for the big finish.
    function shower(count = 220) {
      if (reduceMotion) return;
      for (let i = 0; i < count; i++) {
        const p = piece(Math.random() * W, -20 - Math.random() * H * 0.9, (Math.random() - 0.5) * 120, Math.random() * 120);
        p.life = 4 + Math.random() * 2;
        confetti.push(p);
      }
    }

    window.addEventListener('resize', resize);
    resize();
    requestAnimationFrame(frame);
    return { burst, shower };
  })();

  // Flick through names like a slot machine, slowing down, then land on one.
  async function rollNames(node, pool, finalName, id) {
    if (!reduceMotion && pool.length > 1) {
      let delay = 55;
      let previous = '';
      while (delay < 330) {
        if (id !== screenId) return false;
        let next = pool[randomInt(pool.length)];
        if (next === previous) next = pool[(pool.indexOf(next) + 1) % pool.length];
        previous = next;
        node.textContent = next;
        Sound.tick();
        await wait(delay);
        delay *= 1.13;
      }
    }
    if (id !== screenId) return false;
    node.textContent = finalName;
    node.classList.add('landed');
    return true;
  }

  // ---------- which Christmas ----------

  const today = new Date();
  const thisYear = today.getFullYear();

  function clampYear(y) {
    return Math.max(MIN_YEAR, Math.min(MAX_YEAR, y));
  }

  let year = (() => {
    const asked = parseInt(new URLSearchParams(location.search).get('year'), 10);
    return clampYear(Number.isFinite(asked) ? asked : thisYear);
  })();

  function daysUntilChristmas() {
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const christmas = new Date(year, 11, 25);
    return Math.round((christmas - start) / 86400000);
  }

  function renderYear() {
    const days = daysUntilChristmas();
    let extra = '';
    if (days === 0) extra = ' · Merry Christmas! 🎄';
    else if (days === 1) extra = ' · 1 sleep to go!';
    else if (days > 1) extra = ` · ${days} sleeps to go`;
    document.getElementById('subtitle').textContent = `Christmas ${year}${extra}`;
    document.getElementById('year-label').textContent = `Christmas ${year}`;
    document.getElementById('year-prev').disabled = year <= MIN_YEAR;
    document.getElementById('year-next').disabled = year >= MAX_YEAR;
  }

  function setYear(next) {
    next = clampYear(next);
    if (next === year) return;
    year = next;
    const url = new URL(location.href);
    if (year === thisYear) url.searchParams.delete('year');
    else url.searchParams.set('year', String(year));
    history.replaceState(null, '', url);
    renderYear();
    if (tab === 'exchange') viewExchange();
    else viewPick();
  }

  // ---------- tabs ----------

  let tab = 'pick';

  function setTab(next) {
    tab = next;
    document.getElementById('tab-pick').setAttribute('aria-pressed', String(tab === 'pick'));
    document.getElementById('tab-exchange').setAttribute('aria-pressed', String(tab === 'exchange'));
  }

  // ---------- My Pick ----------

  function viewPick() {
    setTab('pick');
    show(
      'pick',
      h('h2', {}, 'Who are you?'),
      h('p', { class: 'hint' }, 'Tap your name to find out who you are giving a present to.'),
      h(
        'div',
        { class: 'baubles' },
        KIDS.map((name, i) =>
          h('button', { class: 'bauble', type: 'button', style: `--c:${COLORS[name]};--i:${i}`, onclick: () => viewConfirm(name) }, name)
        )
      ),
      h('p', { class: 'hint small' }, '🤫 Only tap your own name. No peeking!')
    );
  }

  function viewConfirm(name) {
    show(
      'confirm',
      h('div', { class: 'emoji-big' }, '👀'),
      h('h2', {}, 'Are you really ', nameTag(name), '?'),
      h('p', { class: 'hint' }, 'Make sure nobody is looking over your shoulder!'),
      h(
        'div',
        { class: 'actions' },
        h('button', { class: 'btn green', type: 'button', onclick: () => viewGift(name) }, `Yes, I'm ${name}!`),
        h('button', { class: 'btn quiet', type: 'button', onclick: viewPick }, 'Oops, go back')
      )
    );
  }

  function viewGift(name) {
    const receiver = drawForYear(year)[name];
    let taps = 0;

    const label = h('p', { class: 'reveal-label' }, `${name}'s secret present`);
    const bigName = h('p', { class: 'big-name' }, '?');
    const message = h('p', { class: 'gift-msg' }, 'Tap the present to open it!');
    const hide = h('button', { class: 'btn', type: 'button', hidden: true, onclick: viewPick }, '🙈 Hide it!');

    const gift = h(
      'button',
      { class: 'gift wobble', type: 'button', 'aria-label': 'Open your present' },
      h('div', { class: 'gift-lid' }, h('div', { class: 'bow' }), h('div', { class: 'knot' })),
      h('div', { class: 'gift-box' })
    );

    const id = show(
      'gift',
      h('div', { class: 'reveal' }, label, bigName),
      gift,
      message,
      h('div', { class: 'actions' }, hide)
    );

    async function open() {
      gift.disabled = true;
      gift.className = 'gift open';
      message.textContent = '✨ ✨ ✨';
      Sound.pop();
      await wait(reduceMotion ? 0 : 550);
      if (id !== screenId) return;
      label.textContent = `${name}, you are the Secret Santa for…`;
      const landed = await rollNames(bigName, KIDS.filter((kid) => kid !== name), receiver, id);
      if (!landed) return;
      Sound.tada();
      FX.burst(bigName);
      message.textContent = 'Shhh… keep it a secret! 🤫';
      hide.hidden = false;
    }

    gift.addEventListener('click', () => {
      taps++;
      if (taps >= 3) {
        open();
        return;
      }
      gift.className = 'gift';
      void gift.offsetWidth; // lets the shake start over from the beginning
      gift.className = taps === 2 ? 'gift shake hard' : 'gift shake';
      message.textContent = taps === 1 ? 'Ooh, it rattles! Tap again!' : 'Almost… one more tap!';
      Sound.shake();
    });
  }

  // Put the answer away if the phone is locked or the page is left open in the background.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && onScreen === 'gift') viewPick();
  });

  // ---------- Exchange Day ----------

  const exchangeKey = () => `ss-exchange-${year}`;

  function loadExchange() {
    try {
      const s = JSON.parse(store.get(exchangeKey()));
      if (!s || typeof s !== 'object') return null;
      if (s.first != null && !KIDS.includes(s.first)) return null;
      if (!Number.isInteger(s.turn) || s.turn < 0) return null;
      s.guesses = s.guesses && typeof s.guesses === 'object' ? s.guesses : {};
      s.challenges = s.challenges && typeof s.challenges === 'object' ? s.challenges : {};
      return s;
    } catch (e) {
      return null;
    }
  }

  function saveExchange(s) {
    store.set(exchangeKey(), JSON.stringify(s));
  }

  // The turn order: whoever the wheel picked opens first, then the person who
  // gave that present opens theirs, and so on round the whole circle.
  function turnOrder(first) {
    const santaOf = santasForYear(year);
    const order = [first];
    while (order.length < KIDS.length) order.push(santaOf[order[order.length - 1]]);
    return { order, santaOf };
  }

  function startOverLink() {
    return h(
      'button',
      {
        class: 'link',
        type: 'button',
        onclick: () => {
          if (!window.confirm('Start Exchange Day over from the beginning?')) return;
          store.remove(exchangeKey());
          viewExchange();
        },
      },
      'Start over'
    );
  }

  function viewExchange() {
    setTab('exchange');
    const s = loadExchange();
    if (!s) return viewGate();
    if (!s.first) return viewWheel(s);
    if (s.turn >= KIDS.length) return viewFinale(s);
    return viewTurn(s);
  }

  function viewGate() {
    show(
      'gate',
      h('div', { class: 'emoji-big' }, '🎄'),
      h('h2', {}, 'Exchange Day!'),
      h('p', { class: 'hint' }, 'This is for the day everybody swaps presents. It tells everyone who their Secret Santa was, so wait until the whole crew is together.'),
      h(
        'div',
        { class: 'actions' },
        h(
          'button',
          {
            class: 'btn green',
            type: 'button',
            onclick: () => {
              saveExchange({ first: null, turn: 0, revealed: false, guesses: {}, challenges: {} });
              viewExchange();
            },
          },
          "🎉 We're all here. Let's go!"
        )
      )
    );
  }

  function buildWheel() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-104 -104 208 208');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Spinning wheel with everyone\'s names');
    const spinner = document.createElementNS(NS, 'g');
    const slice = 360 / KIDS.length;
    const R = 100;
    const point = (deg, r) => {
      const a = (deg * Math.PI) / 180;
      return `${(r * Math.sin(a)).toFixed(3)},${(-r * Math.cos(a)).toFixed(3)}`;
    };

    KIDS.forEach((name, i) => {
      const wedge = document.createElementNS(NS, 'path');
      wedge.setAttribute('d', `M0,0 L${point(i * slice, R)} A${R},${R} 0 0 1 ${point((i + 1) * slice, R)} Z`);
      wedge.setAttribute('fill', COLORS[name]);
      wedge.setAttribute('stroke', '#fff8ec');
      wedge.setAttribute('stroke-width', '1.5');
      spinner.append(wedge);

      const text = document.createElementNS(NS, 'text');
      text.textContent = name;
      text.setAttribute('transform', `rotate(${i * slice + slice / 2 - 90})`);
      text.setAttribute('x', '60');
      text.setAttribute('y', '0');
      text.setAttribute('text-anchor', 'middle');
      text.setAttribute('dominant-baseline', 'central');
      text.setAttribute('font-size', '13.5');
      text.setAttribute('font-weight', '900');
      text.setAttribute('fill', '#fff');
      text.setAttribute('paint-order', 'stroke');
      text.setAttribute('stroke', 'rgba(0,0,0,.35)');
      text.setAttribute('stroke-width', '2.5');
      spinner.append(text);
    });

    const rim = document.createElementNS(NS, 'circle');
    rim.setAttribute('r', String(R));
    rim.setAttribute('fill', 'none');
    rim.setAttribute('stroke', '#f6c453');
    rim.setAttribute('stroke-width', '5');
    const hub = document.createElementNS(NS, 'circle');
    hub.setAttribute('r', '15');
    hub.setAttribute('fill', '#fff8ec');
    hub.setAttribute('stroke', '#f6c453');
    hub.setAttribute('stroke-width', '4');
    const star = document.createElementNS(NS, 'text');
    star.textContent = '⭐';
    star.setAttribute('text-anchor', 'middle');
    star.setAttribute('dominant-baseline', 'central');
    star.setAttribute('font-size', '15');

    svg.append(spinner, rim, hub, star);
    return { svg, spinner, slice };
  }

  function viewWheel(s) {
    const { svg, spinner, slice } = buildWheel();
    const pointer = h('div', { class: 'wheel-pointer' });
    const result = h('p', { class: 'wheel-result hint' }, 'Give the wheel a big spin to see who opens their present first.');
    const spinButton = h('button', { class: 'btn', type: 'button' }, '🎡 SPIN!');
    const goButton = h('button', { class: 'btn green', type: 'button', hidden: true });
    let rotation = 0;
    let spinning = false;

    const id = show(
      'wheel',
      h('h2', {}, 'Who goes first?'),
      h('div', { class: 'wheel-wrap' }, pointer, svg),
      result,
      h('div', { class: 'actions' }, goButton, spinButton),
      startOverLink()
    );

    goButton.addEventListener('click', () => viewExchange());

    function landed() {
      spinning = false;
      // Read the winner off where the wheel actually stopped.
      const winner = KIDS[Math.floor(mod(-rotation, 360) / slice)];
      s.first = winner;
      s.turn = 0;
      s.revealed = false;
      s.guesses = {};
      s.challenges = {};
      saveExchange(s);
      result.replaceChildren(h('strong', {}, '🎉 ', nameTag(winner), ' goes first!'));
      result.classList.remove('hint');
      Sound.tada();
      FX.burst(svg, 160);
      goButton.textContent = `Start with ${winner} →`;
      goButton.hidden = false;
      spinButton.textContent = '↻ Spin again';
      spinButton.className = 'btn quiet';
      spinButton.disabled = false;
    }

    spinButton.addEventListener('click', () => {
      if (spinning) return;
      spinning = true;
      spinButton.disabled = true;
      goButton.hidden = true;
      result.textContent = 'Round and round it goes…';
      result.classList.add('hint');

      const winner = randomInt(KIDS.length);
      const centre = winner * slice + slice / 2;
      const wiggle = (Math.random() - 0.5) * slice * 0.7;
      const from = rotation;
      const travel = 360 * 5 + mod(-centre + wiggle - from, 360);
      const duration = reduceMotion ? 600 : 5200;
      let lastSlice = Math.floor(from / slice);
      let startTime = null;

      function step(now) {
        if (id !== screenId) return;
        if (startTime === null) startTime = now;
        const t = Math.min(1, (now - startTime) / duration);
        rotation = from + travel * (1 - Math.pow(1 - t, 4));
        spinner.setAttribute('transform', `rotate(${rotation.toFixed(2)})`);
        const nowSlice = Math.floor(rotation / slice);
        if (nowSlice !== lastSlice) {
          lastSlice = nowSlice;
          Sound.tick();
          pointer.classList.remove('tick');
          void pointer.offsetWidth;
          pointer.classList.add('tick');
        }
        if (t < 1) requestAnimationFrame(step);
        else landed();
      }
      requestAnimationFrame(step);
    });
  }

  function viewTurn(s) {
    const { order, santaOf } = turnOrder(s.first);
    const i = s.turn;
    const kid = order[i];
    const santa = santaOf[kid];
    const isLast = i === KIDS.length - 1;

    // Everyone who could still be this kid's Santa: not themselves, not a
    // sibling, and not a Santa who has already been found out.
    const foundOut = order.slice(1, i + 1);
    const suspects = KIDS.filter((other) => other !== kid && !areSiblings(other, kid) && !foundOut.includes(other));

    if (!Number.isInteger(s.challenges[i])) {
      s.challenges[i] = randomInt(CHALLENGES.length);
      saveExchange(s);
    }
    const challengeText = h('p', { class: 'challenge-text' }, CHALLENGES[s.challenges[i]]);
    const guessArea = h('div', {});

    const id = show(
      'turn',
      h('div', { class: 'dots', 'aria-hidden': 'true' }, KIDS.map((_, n) => h('i', { class: n < i ? 'done' : n === i ? 'now' : '' }))),
      h('p', { class: 'turn-count' }, `Present ${i + 1} of ${KIDS.length}`),
      h('h2', {}, nameTag(kid), " you're up!"),
      h('p', { class: 'hint' }, 'Find the present with your name on it. 🎁'),
      h(
        'div',
        { class: 'challenge' },
        h('p', { class: 'challenge-label' }, '🎲 Silly challenge'),
        challengeText,
        h(
          'button',
          {
            class: 'link',
            type: 'button',
            onclick: () => {
              s.challenges[i] = (s.challenges[i] + 1 + randomInt(CHALLENGES.length - 1)) % CHALLENGES.length;
              saveExchange(s);
              challengeText.textContent = CHALLENGES[s.challenges[i]];
            },
          },
          'Give me a different one'
        )
      ),
      guessArea,
      startOverLink()
    );

    function nextButton() {
      return h(
        'button',
        {
          class: 'btn green',
          type: 'button',
          onclick: () => {
            s.turn = i + 1;
            s.revealed = false;
            saveExchange(s);
            viewExchange();
          },
        },
        isLast ? 'The big finish! 🎉' : `${santa}'s turn next →`
      );
    }

    function verdictFor(guess) {
      if (!guess) return '🎅 Surprise!';
      if (guess === santa) return `🕵️ Nailed it! ${kid} guessed right!`;
      return `😄 Sneaky Santa! ${kid} guessed ${guess}.`;
    }

    async function reveal(guess, animate) {
      const bigName = h('p', { class: 'big-name' }, '?');
      const verdict = h('p', { class: 'verdict' });
      const actions = h('div', { class: 'actions' });
      guessArea.replaceChildren(h('p', { class: 'reveal-label' }, `${kid}'s Secret Santa was…`), bigName, verdict, actions);

      if (animate) {
        s.guesses[kid] = guess;
        s.revealed = true;
        saveExchange(s);
        const landed = await rollNames(bigName, suspects, santa, id);
        if (!landed) return;
        if (guess && guess !== santa) Sound.oops();
        else Sound.tada();
        FX.burst(bigName, guess === santa ? 200 : 110);
      } else {
        bigName.textContent = santa;
        bigName.classList.add('landed');
      }
      verdict.textContent = verdictFor(guess);
      actions.append(nextButton());
    }

    if (s.revealed) {
      reveal(s.guesses[kid] || '', false);
    } else if (suspects.length === 1) {
      guessArea.replaceChildren(
        h('p', { class: 'reveal-label' }, 'Only one Secret Santa left. Can everybody figure out who?'),
        h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => reveal('', true) }, 'Show us!'))
      );
    } else {
      guessArea.replaceChildren(
        h('p', { class: 'reveal-label' }, `After you open it… who do you think your Secret Santa is, ${kid}?`),
        h(
          'div',
          { class: 'chips' },
          suspects.map((name) => h('button', { class: 'chip', type: 'button', style: `--c:${COLORS[name]}`, onclick: () => reveal(name, true) }, name))
        ),
        h('button', { class: 'link', type: 'button', onclick: () => reveal('', true) }, 'No guess, just show me!')
      );
    }
  }

  function viewFinale(s) {
    const { order, santaOf } = turnOrder(s.first);
    const sleuths = order.filter((kid) => s.guesses[kid] && s.guesses[kid] === santaOf[kid]);

    let awards;
    if (sleuths.length === 0) awards = 'Nobody guessed their Santa. Those were some very sneaky elves! 🧝';
    else if (sleuths.length === 1) awards = `🕵️ Super Sleuth award: ${sleuths[0]} guessed their Santa!`;
    else awards = `🕵️ Super Sleuth awards: ${sleuths.slice(0, -1).join(', ')} and ${sleuths[sleuths.length - 1]} guessed their Santas!`;

    show(
      'finale',
      h('div', { class: 'emoji-big' }, '🎄🎁🎄'),
      h('h2', {}, `Merry Christmas ${year}!`),
      h('p', { class: 'hint' }, 'Here is who everybody had:'),
      h(
        'ul',
        { class: 'pairs' },
        order.map((kid, n) =>
          h(
            'li',
            { style: `--i:${n}` },
            h('span', {}, `🎅 ${santaOf[kid]}`),
            h('span', { class: 'arrow' }, 'gave to'),
            h('span', { class: 'to' }, `${kid} 🎁`)
          )
        )
      ),
      h('p', { class: 'awards' }, awards),
      h('p', { class: 'hint' }, 'Now everybody say THANK YOU! 💛'),
      h('div', { class: 'actions' }, h('button', { class: 'btn quiet', type: 'button', onclick: () => FX.shower() }, '🎊 More confetti!')),
      startOverLink()
    );
    Sound.tada();
    FX.shower();
  }

  // ---------- wire up the page ----------

  document.getElementById('tab-pick').addEventListener('click', viewPick);
  document.getElementById('tab-exchange').addEventListener('click', viewExchange);
  document.getElementById('year-prev').addEventListener('click', () => setYear(year - 1));
  document.getElementById('year-next').addEventListener('click', () => setYear(year + 1));

  const soundToggle = document.getElementById('sound-toggle');
  const renderSound = () => (soundToggle.textContent = Sound.muted ? '🔕 Sound is off' : '🔔 Sound is on');
  soundToggle.addEventListener('click', () => {
    Sound.toggle();
    renderSound();
  });

  renderSound();
  renderYear();
  viewPick();
})();
