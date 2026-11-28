import type React from "react";

export default function DarkPage() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>

      <header className="bar">
        <a className="mark" href="#top" translate="no" aria-label="PackGuard, back to top">
          <svg width="22" height="24" viewBox="0 0 22 24" aria-hidden="true"><path d="M5 0h12l5 5v9l-11 10L0 14V5z" fill="currentColor" /><path d="M6.5 11.5l3 3 6-6.5" fill="none" stroke="var(--bg)" strokeWidth="2.4" strokeLinecap="square" /></svg>
          PackGuard
        </a>
        <nav aria-label="Sections">
          <a href="#problem">Problem</a>
          <a href="#how">How it works</a>
          <a href="#layers">Layers</a>
          <a href="#demo">Demo</a>
          <a href="#research">Research</a>
        </nav>
      </header>

      <main id="main">

      {/* Hero: headline on the ground, the gateway on a cut stage */}
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title" className="lines">
            <span className="line"><span data-line style={{ "--i": "0" } as React.CSSProperties}>AI invents it.</span></span>
            <span className="line"><span data-line style={{ "--i": "1" } as React.CSSProperties}>We block it.</span></span>
          </h1>
          <p className="hero-sub reveal">PackGuard is a security gateway between pip and PyPI. It stops the fake package names that AI coding tools invent, before anything is downloaded.</p>
          <div className="hero-actions reveal">
            <a className="btn cut" href="https://github.com/arsalqazi3/PackGuard">View on GitHub</a>
            <a className="link" href="#demo">Watch It Block One</a>
          </div>
          <p className="hero-note reveal">Final Year Project, FAST-NUCES Karachi. In active development.</p>
        </div>

        <div className="stage">
          <figure className="feed" data-ui aria-label="Example PackGuard gateway log">
            <div className="feed-head">
              <span>PackGuard gateway</span>
              <span className="feed-live"><i aria-hidden="true"></i>example log<button type="button" className="feed-pause" id="feed-pause" aria-pressed="false">Pause</button></span>
            </div>
            <div className="feed-cols" aria-hidden="true"><span>Package</span><span>Score</span><span>Decision</span></div>
            <ol className="feed-rows" id="feed">
              <li><code translate="no" className="pkg">requests</code><span className="num">0.02</span><span className="tag tag-allow">allow</span></li>
              <li className="is-sel"><code translate="no" className="pkg">flask-jwt-easyauth</code><span className="num">0.93</span><span className="tag tag-block">block</span>
                <span className="why">Not on PyPI. Several models suggest this name.</span></li>
              <li><code translate="no" className="pkg">numpy</code><span className="num">0.03</span><span className="tag tag-allow">allow</span></li>
              <li><code translate="no" className="pkg">pandas-ai-utils</code><span className="num">0.61</span><span className="tag tag-warn">warn</span></li>
              <li><code translate="no" className="pkg">fastapi</code><span className="num">0.04</span><span className="tag tag-allow">allow</span></li>
              <li><code translate="no" className="pkg">reqeusts</code><span className="num">0.88</span><span className="tag tag-block">block</span></li>
            </ol>
            <figcaption className="feed-foot">Example names and scores. Warn at 0.50, block at 0.80.</figcaption>
          </figure>
        </div>
      </section>

      {/* Problem: the attack in one sentence, then plain detail */}
      <section className="problem" id="problem" aria-labelledby="problem-title">
        <p className="statement reveal">An AI <span className="chip-in cut" aria-hidden="true">pip</span> suggests a package that does not exist. An attacker <span className="chip-in chip-bad cut" aria-hidden="true">PyPI</span> claims the name. You install it.</p>

        <div className="problem-grid">
          <div className="problem-text">
            <h2 id="problem-title" className="reveal">That is slopsquatting.</h2>
            <p className="reveal">AI coding tools sometimes invent package names that sound right. You copy the install command and move on.</p>
            <p className="reveal">Attackers watch for these names, register them on PyPI and hide malware inside. Models often repeat the same made up names, so the attacker knows which ones to claim.</p>
            <p className="reveal">pip cannot tell a real package from a planted one. It installs what you ask for.</p>
          </div>
          <figure className="chat reveal" data-ui aria-label="Example of an AI assistant suggesting a package that does not exist">
            <div className="chat-q">How do I add JWT login to my Flask app?</div>
            <div className="chat-a">
              <p>You can use <code translate="no">flask-jwt-easyauth</code>, which wraps token handling for you:</p>
      <pre><code translate="no">{"pip install flask-jwt-easyauth"}</code></pre>
              <p>Then import <code translate="no">EasyAuth</code> and pass it your app.</p>
            </div>
            <figcaption className="chat-flag"><b>Not a real package.</b> Nothing by this name is on PyPI at the time of writing. Anyone could register it.</figcaption>
          </figure>
        </div>
      </section>

      {/* How it works: tiles that grow along the request path */}
      <section className="how" id="how" aria-labelledby="how-title">
        <h2 id="how-title" className="how-h reveal">One hop between pip and PyPI.</h2>
        <ol className="grow">
          <li className="step s1">
            <div className="step-tile cut">
              <div className="req" data-ui>
                <span className="req-k">you run</span>
                <code translate="no" className="req-v">pip install flask-jwt-easyauth</code>
              </div>
            </div>
            <h3>You run pip</h3>
            <p>The same command as always. Nothing new to learn.</p>
          </li>
          <li className="step s2">
            <div className="step-tile cut">
              <div className="req" data-ui>
                <span className="req-k">pip asks</span>
                <code translate="no" className="req-v">GET /simple/flask-jwt-easyauth/</code>
                <span className="req-k">index</span>
                <code translate="no" className="req-v">your PackGuard gateway</code>
              </div>
            </div>
            <h3>pip asks PackGuard</h3>
            <p>Its index URL points at the gateway, not at PyPI.</p>
          </li>
          <li className="step s3">
            <div className="step-tile cut">
              <div className="req" data-ui>
                <span className="req-k">checks</span>
                <span className="req-chk"><i className="d-bad" aria-hidden="true"></i>Core Guard</span>
                <span className="req-chk"><i className="d-bad" aria-hidden="true"></i>AI Risk Prediction</span>
                <span className="req-chk"><i className="d-warn" aria-hidden="true"></i>Provenance</span>
                <span className="req-k">score</span>
                <code translate="no" className="req-v">0.93</code>
                <span className="req-s req-s-bad">block</span>
              </div>
            </div>
            <h3>PackGuard decides</h3>
            <p>Every layer adds evidence. The engine answers allow, warn or block.</p>
          </li>
          <li className="step s4">
            <div className="step-tile cut">
              <div className="req" data-ui>
                <span className="req-k">response</span>
                <code translate="no" className="req-v">403 Blocked by PackGuard</code>
                <span className="req-k">PyPI</span>
                <code translate="no" className="req-v">never contacted</code>
                <span className="req-s">closed</span>
              </div>
            </div>
            <h3>Only safe packages reach PyPI</h3>
            <p>Allowed requests pass through. Blocked ones stop here with reasons.</p>
          </li>
        </ol>
        <div className="setup">
          <p>Point pip at the gateway once:</p>
      <pre className="code" data-ui><code translate="no">{"pip config set global.index-url https://"}{"<"}{"your-gateway"}{">"}{"/simple"}</code></pre>
          <p className="soft"><code translate="no">packguard.json</code> holds project policy and config only, such as thresholds and allow lists. The checking happens because pip routes through the gateway.</p>
        </div>
      </section>

      {/* Layers: a board the request passes through, left to right, top to bottom */}
      <section className="layers" id="layers" aria-labelledby="layers-title">
        <div className="board" id="board">
          <div className="tl tl-head cut">
            <h2 id="layers-title">Five layers. One verdict.</h2>
            <p>The request for <code translate="no">flask-jwt-easyauth</code> runs through each layer in turn. Example values.</p>
            <button type="button" className="btn btn-ghost cut" id="replay">Run the Check Again</button>
          </div>

          <article className="tl tl-core cut" data-step="1">
            <div className="zoom" data-ui>
              <code translate="no" className="kv"><span className="k">exists_on_pypi</span> <span className="v v-bad">false</span></code>
              <code translate="no" className="kv"><span className="k">typosquat_of</span> <span className="v">flask-jwt-extended</span></code>
            </div>
            <div className="cap">
              <h3>Core Guard</h3>
              <p>Checks the request against PyPI and known bad signals: does it exist, how old, who keeps it, how close to a popular name.</p>
              <span className="state" data-result="flagged">waiting</span>
            </div>
          </article>

          <article className="tl tl-ai cut" data-step="2">
            <div className="zoom zoom-score" data-ui>
              <span className="score-k">hallucination risk</span>
              <span className="score-v">0.93</span>
            </div>
            <div className="cap">
              <h3>AI Risk Prediction</h3>
              <p>An XGBoost classifier trained on the Spracklen et al. dataset scores how likely the name is made up.</p>
              <span className="state" data-result="0.93 risk">waiting</span>
            </div>
          </article>

          <article className="tl tl-llm cut" data-step="3">
            <div className="zoom zoom-keys" data-ui>
              <span className="key"><span>Gemini</span><b>made up</b></span>
              <span className="key"><span>Groq</span><b>made up</b></span>
            </div>
            <div className="cap">
              <h3>Cross-model check</h3>
              <p>Several LLMs are asked if the name looks hallucinated. Agreement is a signal.</p>
              <span className="state" data-result="models agree">waiting</span>
            </div>
          </article>

          <article className="tl tl-run cut" data-step="4">
            <div className="zoom zoom-toggle" data-ui aria-hidden="true">
              <span className="tg"><i></i></span>
              <span className="tg-l">sandbox off</span>
            </div>
            <div className="cap">
              <h3>Runtime Behavior Guard</h3>
              <p>Only uncertain packages run in a sandbox. What it sees is evidence, not proof of malice.</p>
              <span className="state" data-result="skipped, nothing to run">waiting</span>
            </div>
          </article>

          <article className="tl tl-prov cut" data-step="5">
            <div className="zoom zoom-tree" data-ui>
              <span>source repo <b>none</b></span>
              <span>releases <b>0</b></span>
            </div>
            <div className="cap">
              <h3>Provenance</h3>
              <p>Shows where a package and its dependencies come from.</p>
              <span className="state" data-result="no history">waiting</span>
            </div>
          </article>

          <article className="tl tl-out cut" data-step="6" aria-live="polite">
            <div className="out-l">
              <h3>Unified Decision Engine</h3>
              <p>Combines every signal with your policy into one answer, with reasons you can read.</p>
            </div>
            <p className="verdict-word" id="verdict-word"><span className="vw-wait">waiting</span><span className="vw-done">block</span></p>
          </article>
        </div>
      </section>

      {/* Demo: one control, blown up */}
      <section className="demo" id="demo" data-mode="fake" aria-labelledby="demo-title">
        <div className="demo-top">
          <h2 id="demo-title">One install, <span id="demo-word" aria-live="polite">blocked.</span></h2>
          <p>Pick a package and watch pip go through the gateway. Simulated output.</p>
        </div>

        <div className="term" data-ui>
          <div className="term-bar"><span translate="no">~/my-app</span></div>
      <pre className="term-out" id="term"><code translate="no"><span className="t-p">{"$"}</span>{" pip install flask-jwt-easyauth\nLooking in indexes: https://"}{"<"}{"your-gateway"}{">"}{"/simple\n"}<span className="t-w">{"WARNING: 403 Client Error: Forbidden for url:"}</span>{"\n"}<span className="t-w">{"  https://"}{"<"}{"your-gateway"}{">"}{"/simple/flask-jwt-easyauth/"}</span>{"\n"}<span className="t-e">{"ERROR: No matching distribution found for flask-jwt-easyauth"}</span>{"\n\n"}<span className="t-d">{"[packguard] package=flask-jwt-easyauth decision=block score=0.93"}</span></code></pre>
        </div>

        <div className="seg" data-ui role="radiogroup" aria-label="Package to install">
          <button type="button" role="radio" className="seg-b" data-run="fake" aria-checked="true"><span className="seg-k">Fake Name</span><code className="seg-v" translate="no">flask-jwt-easyauth</code></button>
          <button type="button" role="radio" className="seg-b" data-run="real" aria-checked="false"><span className="seg-k">Real Package</span><code className="seg-v" translate="no">requests</code></button>
        </div>
      </section>

      {/* Research */}
      <section className="research" id="research" aria-labelledby="research-title">
        <div className="rtiles">
          <div className="rt rt-lead cut">
            <h2 id="research-title">Built on research.</h2>
            <p>From <cite>We Have a Package for You!</cite> by Spracklen, Wijewickrama, Sakib, Maiti, Viswanath and Jadliwala, USENIX Security 2025.</p>
          </div>
          <div className="rt cut"><p className="big">576,000</p><p>code samples generated in Python and JavaScript</p></div>
          <div className="rt cut"><p className="big">16</p><p>code generating LLMs tested</p></div>
          <div className="rt cut"><p className="big">205,474</p><p>unique package names the models made up</p></div>
          <div className="rt cut"><p className="big">5.2%</p><p>at least, average made up rate for commercial models</p></div>
          <div className="rt cut"><p className="big">21.7%</p><p>the same rate for open source models</p></div>
          <a className="rt rt-link cut" href="https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen">
            <span>Read the Paper at USENIX</span>
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M10 30L30 10M14 10h16v16" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="square" /></svg>
          </a>
          <div className="rt rt-claim cut">
            <p className="claim">We did not discover package hallucination. We turn that research, and the cross-model pattern it describes, into a security signal at install time.</p>
            <p className="soft small">Figures from the paper’s abstract, <a href="https://arxiv.org/abs/2406.10279">arXiv 2406.10279</a>.</p>
          </div>
        </div>
      </section>

      {/* Team: inset panel */}
      <section className="team" id="team" aria-labelledby="team-title">
        <div className="panel">
          <div className="panel-l">
            <h2 id="team-title">Built by three students.</h2>
            <div className="panel-shape cut" aria-hidden="true"></div>
          </div>
          <div className="panel-r">
            <div className="pblock reveal">
              <h3>Why we built it</h3>
              <p>We use AI coding tools every day and kept seeing them suggest packages that are not real. A name that does not exist today can be registered tomorrow. We wanted something in the install path that says no first.</p>
            </div>
            <div className="pblock reveal">
              <h3>Where it stands</h3>
              <p>PackGuard is our Final Year Project and it is still being built. The first phase covers the gateway, Core Guard and a first AI risk model. The other layers come next.</p>
            </div>
            <ul className="names reveal">
              <li><span>Arslan Asad Qazi</span><span className="soft">DevOps lead, gateway</span></li>
              <li><span>Ammar Hussain</span><span className="soft">AI risk model</span></li>
              <li><span>M Asad Ur Rehman Bin Usman</span><span className="soft">Core Guard checks</span></li>
            </ul>
            <a className="btn cut reveal" href="https://github.com/arsalqazi3/PackGuard">Read the Code</a>
          </div>
        </div>
      </section>

      </main>

      <footer className="foot">
        <div className="blocks" aria-hidden="true" translate="no">
          <span style={{ "--h": "100%" } as React.CSSProperties}>P</span><span style={{ "--h": "78%" } as React.CSSProperties}>a</span><span style={{ "--h": "66%" } as React.CSSProperties}>c</span><span style={{ "--h": "88%" } as React.CSSProperties}>k</span><span style={{ "--h": "100%" } as React.CSSProperties} className="b-acc">G</span><span style={{ "--h": "70%" } as React.CSSProperties}>u</span><span style={{ "--h": "62%" } as React.CSSProperties}>a</span><span style={{ "--h": "74%" } as React.CSSProperties}>r</span><span style={{ "--h": "92%" } as React.CSSProperties}>d</span>
        </div>
        <div className="foot-cols">
          <nav aria-label="Footer">
            <a href="#problem">Problem</a>
            <a href="#how">How it works</a>
            <a href="#layers">Layers</a>
            <a href="#demo">Demo</a>
            <a href="#research">Research</a>
          </nav>
          <div className="foot-contact">
            <p>BS Computer Science, FAST-NUCES Karachi, class of 2027.</p>
            <p><time id="clock">Karachi, PKT, UTC+5</time></p>
          </div>
        </div>
        <div className="foot-last">
          <p className="small soft">PackGuard is an FYP in active development. Not production software yet.</p>
          <a className="btn btn-small cut" href="https://github.com/arsalqazi3/PackGuard">View on GitHub</a>
        </div>
      </footer>
    </>
  );
}
