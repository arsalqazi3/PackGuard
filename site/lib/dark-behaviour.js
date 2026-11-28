// Behaviour for the dark page: reveals, live log, layer board, demo switch, clock.
export function initDark() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  // Section entrances: stagger the parts of each block once it comes into view.
  ['.problem-text', '.grow', '.setup', '.rtiles', '.foot-cols', '.demo-top'].forEach((sel) => {
    document.querySelectorAll(sel).forEach((group) => {
      [...group.children].forEach((el, i) => {
        if (!el.classList.contains('reveal')) el.classList.add('rv');
        el.style.setProperty('--d', `${Math.min(i, 6) * 75}ms`);
      });
    });
  });
  document.querySelectorAll('.board > .tl').forEach((el, i) => {
    el.classList.add('rv');
    el.style.setProperty('--d', `${Math.min(i, 6) * 60}ms`);
  });
  document.querySelectorAll('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${i * 80}ms`));

  const show = (el) => el.classList.add('is-in');
  const targets = document.querySelectorAll('.reveal, .rv');
  if (hasIO && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach((el) => io.observe(el));
  } else {
    targets.forEach(show);
  }

  // Hero: the gateway log takes a new example request every few seconds.
  const feed = document.getElementById('feed');
  const incoming = [
    ['pydantic', '0.03', 'allow'],
    ['torch-gpu-helper', '0.86', 'block'],
    ['httpx', '0.02', 'allow'],
    ['django-auth-simplify', '0.64', 'warn'],
    ['scikit-learn', '0.03', 'allow'],
    ['fastapi-secure-jwt-auth', '0.91', 'block'],
    ['flask', '0.02', 'allow']
  ];
  let next = 0;
  let feedTimer = null;
  const addRow = () => {
    const [pkg, num, dec] = incoming[next % incoming.length];
    next += 1;
    const li = document.createElement('li');
    li.className = 'is-new';
    li.innerHTML = '<code translate="no" class="pkg"></code><span class="num"></span><span class="tag"></span>';
    li.children[0].textContent = pkg;
    li.children[1].textContent = num;
    li.children[2].textContent = dec;
    li.children[2].classList.add(`tag-${dec}`);
    feed.insertBefore(li, feed.firstChild);
    while (feed.children.length > 6) feed.lastElementChild.remove();
  };
  if (feed && !reduce && hasIO) {
    const pauseBtn = document.getElementById('feed-pause');
    let paused = false;
    const start = () => { if (!feedTimer && !paused) feedTimer = setInterval(addRow, 2800); };
    const stop = () => { clearInterval(feedTimer); feedTimer = null; };
    pauseBtn.addEventListener('click', () => {
      paused = !paused;
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.textContent = paused ? 'Play' : 'Pause';
      if (paused) stop(); else start();
    });
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(document.querySelector('.hero'));
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  // Layers: the request runs through the board, one layer after another.
  const board = document.getElementById('board');
  const steps = board ? [...board.querySelectorAll('[data-step]')] : [];
  let runToken = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const finishStep = (tl) => {
    const st = tl.querySelector('.state');
    if (!st) return;
    st.textContent = st.dataset.result;
    tl.classList.remove('is-on');
    tl.classList.add(tl.classList.contains('tl-run') ? 'is-skip' : 'is-hit');
  };
  const resetBoard = () => {
    board.classList.remove('is-done');
    steps.forEach((tl) => {
      tl.classList.remove('is-on', 'is-hit', 'is-skip');
      const st = tl.querySelector('.state');
      if (st) st.textContent = 'waiting';
    });
  };
  const runBoard = async () => {
    const id = ++runToken;
    resetBoard();
    if (reduce) {
      steps.forEach(finishStep);
      board.classList.add('is-done');
      return;
    }
    for (const tl of steps) {
      if (tl.classList.contains('tl-out')) break;
      await wait(250);
      if (id !== runToken) return;
      tl.classList.add('is-on');
      const st = tl.querySelector('.state');
      if (st) st.textContent = 'checking…';
      await wait(650);
      if (id !== runToken) return;
      finishStep(tl);
    }
    await wait(350);
    if (id === runToken) board.classList.add('is-done');
  };
  if (board) {
    document.getElementById('replay').addEventListener('click', runBoard);
    if (hasIO) {
      const bio = new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { bio.disconnect(); runBoard(); }
      }, { threshold: 0.3 });
      bio.observe(board);
    } else {
      runBoard();
    }
  }

  // Demo: the big two-way switch replays a blocked install or an allowed one.
  const demo = document.getElementById('demo');
  const term = document.getElementById('term');
  const word = document.getElementById('demo-word');
  const GW = 'https://&lt;your-gateway&gt;/simple';
  const runs = {
    fake: {
      cmd: 'pip install flask-jwt-easyauth',
      word: 'blocked.',
      lines: [
        `Looking in indexes: ${GW}`,
        '<span class="t-w">WARNING: 403 Client Error: Forbidden for url:</span>',
        `<span class="t-w">  ${GW}/flask-jwt-easyauth/</span>`,
        '<span class="t-e">ERROR: No matching distribution found for flask-jwt-easyauth</span>',
        '',
        '<span class="t-d">[packguard] package=flask-jwt-easyauth decision=block score=0.93</span>'
      ]
    },
    real: {
      cmd: 'pip install requests',
      word: 'allowed.',
      lines: [
        `Looking in indexes: ${GW}`,
        'Collecting requests',
        '  Downloading requests-2.32.3-py3-none-any.whl (64 kB)',
        'Installing collected packages: urllib3, idna, charset-normalizer, certifi, requests',
        '<span class="t-ok">Successfully installed certifi-2024.8.30 charset-normalizer-3.4.0 idna-3.10 requests-2.32.3 urllib3-2.2.3</span>',
        '<span class="t-d">[packguard] package=requests decision=allow score=0.02</span>'
      ]
    }
  };
  const segs = [...document.querySelectorAll('[data-run]')];
  let demoToken = 0;
  let dio = null;
  const play = async (key) => {
    const id = ++demoToken;
    const r = runs[key];
    demo.dataset.mode = key;
    word.textContent = r.word;
    segs.forEach((b) => {
      const on = b.dataset.run === key;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    const code = term.querySelector('code');
    const head = '<span class="t-p">$</span> ';
    if (reduce) {
      code.innerHTML = head + r.cmd + '\n' + r.lines.join('\n');
      return;
    }
    term.setAttribute('aria-busy', 'true');
    let typed = '';
    for (const ch of r.cmd) {
      if (id !== demoToken) return;
      typed += ch;
      code.innerHTML = head + typed + '<span class="t-cursor"></span>';
      await wait(28);
    }
    let body = head + r.cmd;
    for (let i = 0; i < r.lines.length; i++) {
      await wait(i === 0 ? 260 : 180);
      if (id !== demoToken) return;
      body += '\n' + r.lines[i];
      code.innerHTML = body;
    }
    term.setAttribute('aria-busy', 'false');
  };
  const choose = (key) => {
    if (dio) { dio.disconnect(); dio = null; }
    play(key);
  };
  segs.forEach((b, i) => {
    b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1;
    b.addEventListener('click', () => choose(b.dataset.run));
    b.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      const n = segs[(i + 1) % segs.length];
      n.focus();
      choose(n.dataset.run);
    });
  });
  if (demo && hasIO && !reduce) {
    dio = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { dio.disconnect(); dio = null; play('fake'); }
    }, { threshold: 0.35 });
    dio.observe(demo);
  }

  // Footer: local time in Karachi.
  const clock = document.getElementById('clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
    const tick = () => { clock.textContent = `Karachi, ${fmt.format(new Date())} PKT, UTC+5`; };
    tick();
    setInterval(tick, 30000);
  }
}
