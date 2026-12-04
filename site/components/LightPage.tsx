import type React from "react";

export default function LightPage() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>

      <header className="bar">
        <a className="mark" translate="no" href="#top" aria-label="PackGuard, back to top">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l8 3v6.2c0 4.9-3.3 8.9-8 10.3-4.7-1.4-8-5.4-8-10.3V5.5z" fill="currentColor" /><path d="M8.4 12.2l2.5 2.5 4.7-5" fill="none" stroke="var(--bg)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          PackGuard
        </a>
        <nav aria-label="Sections">
          <a href="#problem">Problem</a>
          <a href="#how">How it works</a>
          <a href="#layers">Layers</a>
          <a href="#demo">Demo</a>
          <a href="#research">Research</a>
        </nav>
        <a className="btn btn-small" href="https://github.com/arsalqazi3/PackGuard">GitHub</a>
      </header>

      <main id="main">

      {/* Hero */}
      <section className="hero" id="top" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title" className="lines">
            <span className="line"><span data-line style={{ "--i": "0" } as React.CSSProperties}>AI made up the package.</span></span>
            <span className="line"><span data-line style={{ "--i": "1" } as React.CSSProperties}>We stop the install.</span></span>
          </h1>
          <p className="hero-sub reveal">PackGuard sits between pip and PyPI. It checks every package before it lands and blocks the fake names that AI coding tools invent.</p>
          <div className="hero-actions reveal">
            <a className="btn" href="https://github.com/arsalqazi3/PackGuard">View on GitHub</a>
            <a className="link" href="#demo">Watch It Block One</a>
          </div>
          <p className="hero-note reveal">A Final Year Project at FAST-NUCES Karachi, in active development.</p>
        </div>

        <figure className="feed" data-ui aria-label="Example PackGuard gateway log">
          <div className="feed-head">
            <span className="feed-title">PackGuard gateway</span>
            <span className="feed-live"><i aria-hidden="true"></i>example log<button type="button" className="feed-pause" id="feed-pause" aria-pressed="false">Pause</button></span>
          </div>
          <div className="feed-cols" aria-hidden="true"><span>Package</span><span>Score</span><span>Decision</span></div>
          <ol className="feed-rows" id="feed">
            <li><code translate="no" className="pkg">requests</code><span className="num">0.02</span><span className="tag tag-allow">allow</span></li>
            <li><code translate="no" className="pkg">numpy</code><span className="num">0.03</span><span className="tag tag-allow">allow</span></li>
            <li className="is-sel"><code translate="no" className="pkg">flask-jwt-easyauth</code><span className="num">0.93</span><span className="tag tag-block">block</span>
              <span className="why">No such package on PyPI. Several models suggest this name.</span></li>
            <li><code translate="no" className="pkg">pandas-ai-utils</code><span className="num">0.61</span><span className="tag tag-warn">warn</span></li>
            <li><code translate="no" className="pkg">fastapi</code><span className="num">0.04</span><span className="tag tag-allow">allow</span></li>
            <li><code translate="no" className="pkg">reqeusts</code><span className="num">0.88</span><span className="tag tag-block">block</span></li>
          </ol>
          <figcaption className="feed-foot">Example names and scores. Thresholds: warn at 0.50, block at 0.80.</figcaption>
        </figure>
      </section>

      {/* Problem */}
      <section className="problem" id="problem" aria-labelledby="problem-title">
        <div className="problem-text">
          <h2 id="problem-title" className="reveal">A fake name is one paste away.</h2>
          <p className="strong reveal">Ask an AI coding tool for help and it may tell you to install a package that does not exist. The name sounds right, so you copy the command.</p>
          <p className="reveal">Attackers watch for these names. They register them on PyPI and hide malware inside. The next person who gets the same advice installs it.</p>
          <p className="reveal">This is called slopsquatting. It works because models often suggest the same made up names again and again, so the attacker knows which ones to claim.</p>
          <p className="reveal">pip cannot tell a real package from a planted one. It installs what you ask for.</p>
        </div>

        <figure className="chat reveal" data-ui aria-label="Example of an AI assistant suggesting a package that does not exist">
          <div className="chat-q">How do I add JWT login to my Flask app?</div>
          <div className="chat-a">
            <p>You can use <code translate="no">flask-jwt-easyauth</code>, which wraps token handling for you:</p>
      <pre><code translate="no">{"pip install flask-jwt-easyauth"}</code></pre>
            <p>Then import <code translate="no">EasyAuth</code> and pass it your app.</p>
          </div>
          <figcaption className="chat-flag"><b>Not a real package.</b> At the time of writing, nothing by this name is on PyPI. Anyone could register it.</figcaption>
        </figure>
      </section>

      {/* How it works */}
      <section className="how" id="how" aria-labelledby="how-title">
        <ol className="how-strip">
          <li className="how-field f1">
            <h2 id="how-title">Configure once.</h2>
            <div className="req" data-ui>
              <span className="req-k">you run</span>
              <code translate="no" className="req-v">pip install flask-jwt-easyauth</code>
              <span className="req-s">sent</span>
            </div>
            <p className="how-line">First you run pip, the same as always.</p>
          </li>
          <li className="how-field f2">
            <div className="req" data-ui>
              <span className="req-k">pip asks</span>
              <code translate="no" className="req-v">GET /simple/flask-jwt-easyauth/</code>
              <span className="req-k">index</span>
              <code translate="no" className="req-v">your PackGuard gateway</code>
              <span className="req-s">received</span>
            </div>
            <p className="how-line">pip asks PackGuard, not PyPI.</p>
          </li>
          <li className="how-field f3">
            <div className="req" data-ui>
              <span className="req-k">checks</span>
              <span className="req-chk"><i className="d-bad" aria-hidden="true"></i>Core Guard</span>
              <span className="req-chk"><i className="d-bad" aria-hidden="true"></i>AI Risk Prediction</span>
              <span className="req-chk"><i className="d-warn" aria-hidden="true"></i>Provenance</span>
              <span className="req-k">score</span>
              <code translate="no" className="req-v">0.93</code>
              <span className="req-s req-s-bad">block</span>
            </div>
            <p className="how-line">PackGuard checks it and decides.</p>
          </li>
          <li className="how-field f4">
            <div className="req" data-ui>
              <span className="req-k">response</span>
              <code translate="no" className="req-v">403 Blocked by PackGuard</code>
              <span className="req-k">PyPI</span>
              <code translate="no" className="req-v">never contacted</code>
              <span className="req-s">closed</span>
            </div>
            <p className="how-line">Only safe packages reach PyPI.</p>
          </li>
        </ol>
        <div className="how-setup">
          <p>Point pip at the gateway once. Every install after that goes through it.</p>
      <pre className="code" data-ui><code translate="no">{"pip config set global.index-url https://"}{"<"}{"your-gateway"}{">"}{"/simple"}</code></pre>
          <p className="soft">The project’s <code translate="no">packguard.json</code> only holds policy and config, such as thresholds and allow lists. The checking happens because pip routes through the gateway.</p>
        </div>
      </section>

      {/* Layers */}
      <section className="layers" id="layers" aria-labelledby="layers-title">
        <div className="layers-stage">
          <figure className="report" data-ui aria-label="Example PackGuard decision report">
            <div className="report-head">
              <code translate="no" className="report-pkg">flask-jwt-easyauth</code>
              <span className="report-sub">install request, example</span>
            </div>
            <ol className="report-rows" id="report">
              <li data-layer="core"><span className="r-name">Core Guard</span><span className="r-val">Not on PyPI. Close to a popular name.</span><span className="r-score">0.72</span></li>
              <li data-layer="ai"><span className="r-name">AI Risk Prediction</span><span className="r-val">Model and LLM check both say hallucinated.</span><span className="r-score">0.93</span></li>
              <li data-layer="runtime"><span className="r-name">Runtime Behavior</span><span className="r-val">Not run. Nothing to fetch.</span><span className="r-score">n/a</span></li>
              <li data-layer="prov"><span className="r-name">Provenance</span><span className="r-val">No source repo, no release history.</span><span className="r-score">0.55</span></li>
            </ol>
            <div className="report-out" id="report-out">
              <span className="out-label">Decision</span>
              <span className="out-dec" id="out-dec" aria-live="polite">block</span>
              <span className="out-score"><span id="out-score">0.93</span> risk</span>
              <span className="out-why" id="out-why">Highest signal comes from AI Risk Prediction.</span>
            </div>
          </figure>
        </div>

        <div className="layers-read">
          <h2 id="layers-title">Five layers, one answer.</h2>
          <p className="layers-intro">Each layer adds evidence. Switch one off and watch the decision on the report change. One signal can be fooled. Several are much harder to fool.</p>
          <ol className="layer-list">
            <li className="layer" data-for="core">
              <h3>Core Guard checks the basics.</h3>
              <p>Every request is checked against PyPI and known bad signals: does the package exist, how old is it, who keeps it, and how close is the name to a popular one.</p>
              <label className="switch"><input type="checkbox" defaultChecked data-toggle="core" /><span className="switch-ui" aria-hidden="true"></span>Use Core Guard</label>
              <p className="now" aria-hidden="true">Decision now: <b className="now-v">block 0.93</b></p>
            </li>
            <li className="layer" data-for="ai">
              <h3>AI Risk Prediction reads the name.</h3>
              <p>An XGBoost classifier trained on the Spracklen et al. dataset scores the name. A cross-model check asks several LLMs, through Gemini and Groq, whether it looks made up.</p>
              <label className="switch"><input type="checkbox" defaultChecked data-toggle="ai" /><span className="switch-ui" aria-hidden="true"></span>Use AI Risk Prediction</label>
              <p className="now" aria-hidden="true">Decision now: <b className="now-v">block 0.93</b></p>
            </li>
            <li className="layer" data-for="runtime">
              <h3>Runtime Behavior Guard watches it run.</h3>
              <p>Only uncertain packages go to a sandbox. Network calls, file writes and odd install scripts are noted. This is evidence, not proof that a package is malicious.</p>
              <p className="soft">In this example the package does not exist, so there is nothing to run.</p>
            </li>
            <li className="layer" data-for="prov">
              <h3>Provenance shows where it came from.</h3>
              <p>PackGuard shows the source of a package and of its dependencies, so a safe looking package cannot quietly pull in a risky one.</p>
              <label className="switch"><input type="checkbox" defaultChecked data-toggle="prov" /><span className="switch-ui" aria-hidden="true"></span>Use Provenance</label>
              <p className="now" aria-hidden="true">Decision now: <b className="now-v">block 0.93</b></p>
            </li>
            <li className="layer" data-for="out">
              <h3>The Decision Engine gives one answer.</h3>
              <p>All signals and your project policy come together as allow, warn or block, with reasons you can read.</p>
            </li>
          </ol>
          <p className="soft small">Example values for illustration. Not output from a real scan.</p>
        </div>
      </section>

      {/* Demo */}
      <section className="demo" id="demo" aria-labelledby="demo-title">
        <div className="demo-in">
          <div className="demo-controls" role="group" aria-label="Choose a command to run">
            <button type="button" className="chip" data-run="fake" aria-pressed="true"><code translate="no">pip install flask-jwt-easyauth</code></button>
            <button type="button" className="chip" data-run="real" aria-pressed="false"><code translate="no">pip install requests</code></button>
          </div>
          <div className="term" data-ui>
      <pre className="term-out" id="term"><code translate="no"><span className="t-p">{"$"}</span>{" pip install flask-jwt-easyauth\nLooking in indexes: https://"}{"<"}{"your-gateway"}{">"}{"/simple\n"}<span className="t-w">{"WARNING: 403 Client Error: Forbidden for url:"}</span>{"\n"}<span className="t-w">{"  https://"}{"<"}{"your-gateway"}{">"}{"/simple/flask-jwt-easyauth/"}</span>{"\n"}<span className="t-e">{"ERROR: Could not find a version that satisfies the"}</span>{"\n"}<span className="t-e">{"requirement flask-jwt-easyauth (from versions: none)"}</span>{"\n"}<span className="t-e">{"ERROR: No matching distribution found for flask-jwt-easyauth"}</span></code></pre>
          </div>
          <h2 className="demo-h demo-h-a" id="demo-title">One install,</h2>
        </div>

        <div className="demo-out">
          <figure className="verdict" data-ui aria-label="PackGuard response for the selected command">
            <div className="verdict-head">
              <code translate="no">POST /evaluate</code>
              <span className="verdict-code" id="v-code">403</span>
            </div>
            <p className="verdict-dec" id="v-dec" data-d="block" aria-live="polite">block</p>
      <pre className="json" id="v-json"><code translate="no">{"{\n  \"decision\": \"block\",\n  \"score\": 0.93,\n  \"reasons\": [\n    \"not found on PyPI\",\n    \"name suggested by several LLMs\",\n    \"close to a popular package name\"\n  ]\n}"}</code></pre>
            <figcaption className="soft small">Simulated output. Response shape from the PackGuard <code translate="no">/evaluate</code> contract.</figcaption>
          </figure>
          <p className="demo-h demo-h-b" aria-hidden="true">two outcomes.</p>
        </div>
      </section>

      {/* Research */}
      <section className="research" id="research" aria-labelledby="research-title">
        <div className="tiles">
          <div className="tile tile-lead">
            <h2 id="research-title">Built on research.</h2>
            <p>PackGuard builds on <cite>We Have a Package for You!</cite> by Spracklen, Wijewickrama, Sakib, Maiti, Viswanath and Jadliwala, USENIX Security 2025.</p>
            <p><a className="link link-inv" href="https://www.usenix.org/conference/usenixsecurity25/presentation/spracklen">Read the Paper at USENIX</a></p>
          </div>
          <dl className="figures">
            <div><dt className="big-num">576,000</dt><dd>code samples generated in Python and JavaScript.</dd></div>
            <div><dt className="big-num">16</dt><dd>code generating LLMs tested.</dd></div>
            <div><dt className="big-num">205,474</dt><dd>unique package names that the models made up.</dd></div>
            <div><dt className="big-num">5.2% and 21.7%</dt><dd>average share of made up packages, at least, for commercial and open source models.</dd></div>
          </dl>
          <div className="tile tile-claim">
            <p className="claim">We did not discover package hallucination. We turn that research, and the cross-model pattern it describes, into a signal you can act on at install time.</p>
            <p className="soft small">All figures from the paper’s abstract, <a href="https://arxiv.org/abs/2406.10279">arXiv 2406.10279</a>.</p>
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="team" id="team" aria-labelledby="team-title">
        <article className="letter">
          <h2 id="team-title" className="visually-hidden">The team</h2>
          <p className="strong reveal">We are three computer science students at FAST-NUCES Karachi, class of 2027. We use AI coding tools every day, and we kept seeing them suggest packages that are not real.</p>
          <p className="reveal">Most of the time that just means a failed install. But a name that does not exist today can be registered tomorrow. We wanted something that sits in the install path and says no before pip fetches anything.</p>
          <p className="reveal">PackGuard is our Final Year Project and it is still being built. The first phase covers the gateway, Core Guard and a first AI risk model. The other layers come next.</p>
          <p className="reveal">The code is public. If you find a flaw in how we decide, we would like to hear it.</p>
          <ul className="sign reveal">
            <li><span className="sign-name">Arslan Asad Qazi</span><span className="sign-role">DevOps lead, gateway</span></li>
            <li><span className="sign-name">Ammar Hussain</span><span className="sign-role">AI risk model</span></li>
            <li><span className="sign-name">M Asad Ur Rehman Bin Usman</span><span className="sign-role">Core Guard checks</span></li>
          </ul>
        </article>
      </section>

      </main>

      <footer className="foot">
        <div className="foot-grid">
          <div className="ft ft-state">
            <p>An FYP in active development. Not production software yet.</p>
            <p className="small">BS Computer Science, FAST-NUCES Karachi, class of 2027.</p>
          </div>
          <nav className="ft ft-nav" aria-label="Footer">
            <a href="#problem">Problem</a>
            <a href="#how">How it works</a>
            <a href="#layers">Layers</a>
            <a href="#demo">Demo</a>
            <a href="#research">Research</a>
          </nav>
          <div className="ft ft-place">
            <p>Karachi, Pakistan</p>
            <p className="small"><time id="clock">PKT, UTC+5</time></p>
          </div>
          <div className="ft ft-repo">
            <p className="small">Source</p>
            <a href="https://github.com/arsalqazi3/PackGuard">github.com/arsalqazi3/PackGuard</a>
          </div>
          <div className="ft ft-word" aria-hidden="true" translate="no">PackGuard</div>
          <a className="ft ft-go" href="https://github.com/arsalqazi3/PackGuard">
            <span>Read the Code</span>
            <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true"><path d="M14 42L42 14M20 14h22v22" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="square" /></svg>
          </a>
        </div>
      </footer>
    </>
  );
}
