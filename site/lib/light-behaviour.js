// Behaviour for the light page: reveals, live log, layer switches, demo, clock.
export function initLight() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Section entrances: stagger the parts of each block once it comes into view.
  const groups = [
    '.problem-text', '.how-setup', '.layers-read', '.demo-in', '.demo-out', '.tiles', '.letter', '.foot-grid'
  ];
  groups.forEach((sel) => {
    document.querySelectorAll(sel).forEach((group) => {
      [...group.children].forEach((el, i) => {
        if (!el.classList.contains('reveal')) el.classList.add('rv');
        el.style.setProperty('--d', `${Math.min(i, 6) * 75}ms`);
      });
    });
  });
  document.querySelectorAll('.how-field').forEach((el, i) => {
    el.classList.add('rv');
    el.style.setProperty('--d', `${i * 90}ms`);
  });
  document.querySelectorAll('.hero .reveal').forEach((el, i) => el.style.setProperty('--d', `${i * 80}ms`));

  const show = (el) => el.classList.add('is-in');
  const targets = document.querySelectorAll('.reveal, .rv');
  if ('IntersectionObserver' in window && !reduce) {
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
    // new rows enter at the top, the oldest leaves at the bottom
    feed.insertBefore(li, feed.firstChild);
    while (feed.children.length > 6) feed.lastElementChild.remove();
  };
  if (feed && !reduce) {
    const hero = document.querySelector('.hero');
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
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(hero);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  }

  // Layers: switch layers on and off, and highlight the row being read.
  const report = document.querySelector('.report');
  const rows = report ? report.querySelectorAll('[data-layer]') : [];
  const out = document.getElementById('report-out');
  const outDec = document.getElementById('out-dec');
  const outScore = document.getElementById('out-score');
  const outWhy = document.getElementById('out-why');
  const scores = { core: 0.72, ai: 0.93, prov: 0.55 };
  const names = { core: 'Core Guard', ai: 'AI Risk Prediction', prov: 'Provenance' };
  const on = { core: true, ai: true, prov: true };

  const decide = () => {
    let top = 0;
    let from = null;
    Object.keys(scores).forEach((k) => {
      if (on[k] && scores[k] > top) { top = scores[k]; from = k; }
    });
    const d = top >= 0.8 ? 'block' : top >= 0.5 ? 'warn' : 'allow';
    report.dataset.d = d;
    outDec.textContent = d;
    outScore.textContent = top.toFixed(2);
    outWhy.textContent = from
      ? `Highest signal comes from ${names[from]}.`
      : 'Every layer is off, so nothing stops the install.';
    document.querySelectorAll('.now-v').forEach((el) => {
      el.textContent = `${d} ${top.toFixed(2)}`;
      el.dataset.d = d;
    });
  };
  document.querySelectorAll('[data-toggle]').forEach((input) => {
    input.addEventListener('change', () => {
      const k = input.dataset.toggle;
      on[k] = input.checked;
      report.querySelector(`[data-layer="${k}"]`).classList.toggle('is-off', !input.checked);
      decide();
    });
  });
  if (report) decide();

  if (report && 'IntersectionObserver' in window) {
    const mark = (key) => {
      rows.forEach((r) => r.classList.toggle('is-on', r.dataset.layer === key));
      out.classList.toggle('is-on', key === 'out');
    };
    const lio = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) mark(e.target.dataset.for); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    document.querySelectorAll('.layer').forEach((el) => lio.observe(el));
  }

  // Demo: replay a blocked install and an allowed one.
  const term = document.getElementById('term');
  const vDec = document.getElementById('v-dec');
  const vCode = document.getElementById('v-code');
  const vJson = document.getElementById('v-json');
  const verdict = document.querySelector('.verdict');
  const GW = 'https://&lt;your-gateway&gt;/simple';
  const runs = {
    fake: {
      cmd: 'pip install flask-jwt-easyauth',
      lines: [
        `Looking in indexes: ${GW}`,
        '<span class="t-w">WARNING: 403 Client Error: Forbidden for url:</span>',
        `<span class="t-w">  ${GW}/flask-jwt-easyauth/</span>`,
        '<span class="t-e">ERROR: Could not find a version that satisfies the</span>',
        '<span class="t-e">requirement flask-jwt-easyauth (from versions: none)</span>',
        '<span class="t-e">ERROR: No matching distribution found for flask-jwt-easyauth</span>'
      ],
      code: '403',
      dec: 'block',
      json: '{\n  "decision": "block",\n  "score": 0.93,\n  "reasons": [\n    "not found on PyPI",\n    "name suggested by several LLMs",\n    "close to a popular package name"\n  ]\n}'
    },
    real: {
      cmd: 'pip install requests',
      lines: [
        `Looking in indexes: ${GW}`,
        'Collecting requests',
        '  Downloading requests-2.32.3-py3-none-any.whl (64 kB)',
        'Collecting charset-normalizer&lt;4,&gt;=2',
        'Collecting idna&lt;4,&gt;=2.5',
        'Collecting urllib3&lt;3,&gt;=1.21.1',
        'Collecting certifi&gt;=2017.4.17',
        'Installing collected packages: urllib3, idna, charset-normalizer, certifi, requests',
        '<span class="t-ok">Successfully installed certifi-2024.8.30 charset-normalizer-3.4.0 idna-3.10 requests-2.32.3 urllib3-2.2.3</span>'
      ],
      code: '200',
      dec: 'allow',
      json: '{\n  "decision": "allow",\n  "score": 0.02,\n  "reasons": []\n}'
    }
  };
  let runId = 0;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const play = async (key) => {
    const id = ++runId;
    const r = runs[key];
    document.querySelectorAll('[data-run]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.run === key)));
    const code = term.querySelector('code');
    const set = (html) => { code.innerHTML = html; };
    const head = '<span class="t-p">$</span> ';
    const showVerdict = () => {
      vDec.textContent = r.dec;
      vDec.dataset.d = r.dec;
      vCode.textContent = r.code;
      vCode.classList.toggle('ok', r.code === '200');
      vJson.querySelector('code').textContent = r.json;
      verdict.classList.remove('is-swap');
      void verdict.offsetWidth;
      verdict.classList.add('is-swap');
    };
    if (reduce) {
      set(head + r.cmd + '\n' + r.lines.join('\n'));
      showVerdict();
      return;
    }
    term.setAttribute('aria-busy', 'true');
    let typed = '';
    for (const ch of r.cmd) {
      if (id !== runId) return;
      typed += ch;
      set(head + typed + '<span class="t-cursor"></span>');
      await wait(28);
    }
    let body = head + r.cmd;
    for (let i = 0; i < r.lines.length; i++) {
      await wait(i === 0 ? 260 : 170);
      if (id !== runId) return;
      body += '\n' + r.lines[i];
      set(body);
      if (i === 0) showVerdict();
    }
    term.setAttribute('aria-busy', 'false');
  };
  // Play the blocked install once when the demo first comes into view,
  // unless the visitor has already picked a command.
  let dio = null;
  document.querySelectorAll('[data-run]').forEach((btn) => btn.addEventListener('click', () => {
    if (dio) { dio.disconnect(); dio = null; }
    play(btn.dataset.run);
  }));
  const demo = document.getElementById('demo');
  if (demo && 'IntersectionObserver' in window && !reduce) {
    dio = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { dio.disconnect(); dio = null; play('fake'); }
    }, { threshold: 0.35 });
    dio.observe(demo);
  }

  // Footer: local time in Karachi.
  const clock = document.getElementById('clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' });
    const tick = () => { clock.textContent = `${fmt.format(new Date())} PKT, UTC+5`; };
    tick();
    setInterval(tick, 30000);
  }
}
