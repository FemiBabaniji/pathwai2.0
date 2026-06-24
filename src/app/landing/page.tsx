import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CoAray — Executive Ops System",
  description:
    "CoAray turns fractional executive operations into repeatable workflow modules your team can keep.",
};

export default function LandingPage() {
  const superAdminHref = "/admin/accelerator/solutions?tenantSlug=bfn-uoft";

  return (
    <>
      <link rel="stylesheet" href="/coarray-design-system.css?v=demo-23" />
      <div className="site-shell">
        <nav className="nav" aria-label="Primary navigation">
          <div className="nav-inner">
            <a className="brand" href="/landing">
              CoAray
            </a>
            <div className="nav-links" aria-label="Sections">
              <a href="#system">System</a>
              <a href="#proof">Proof</a>
              <a href="#paths">Paths</a>
              <a href="#pricing">Pricing</a>
            </div>
            <div className="nav-actions">
              <a href={superAdminHref}>Sign in</a>
              <a className="button" href="#audit">
                Book audit
              </a>
            </div>
          </div>
        </nav>

        <main>
          <section className="section hero" id="audit">
            <div className="hero-copy">
              
              <h1 className="hero-title">
                <span>Rent a 90-day assistant.</span> <span>Own a system that keeps working.</span>
              </h1>
              <p className="lede">
                An assistant that works inside your tools and leaves behind a cleaner way to operate.
              </p>
              <form className="audit-form">
                <input
                  className="audit-field"
                  type="text"
                  aria-label="Workflow to audit"
                  placeholder="What workflow is stealing your week?"
                />
                <button className="button" type="button">
                  Start audit
                </button>
              </form>
              <p className="form-note">90-day engagement · keep the modules after</p>
            </div>

            <div className="product-stage" aria-label="CoAray workflow module preview">
              <div className="product-window demo-window">
                <svg
                  className="demo-cursor"
                  viewBox="0 0 24 24"
                  width="20"
                  height="24"
                  aria-hidden="true"
                >
                  <path
                    d="M4 2 L4 18 L8.5 14 L11.5 21 L13.5 20 L10.5 13 L17 13 Z"
                    fill="#111111"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="demo-bar" aria-hidden="true">
                  <div className="demo-bar-dots">
                    <span className="dot" />
                    <span className="dot" />
                    <span className="dot" />
                  </div>
                  <span className="demo-bar-crumb">
                    Super admin <strong>/ Solutions</strong>
                  </span>
                  <span className="demo-bar-spacer" />
                  <span className="demo-bar-pill">
                    <span className="demo-pulse" />
                    Live
                  </span>
                </div>
                <div className="demo-body" aria-hidden="true">
                  <aside className="demo-side">
                    <div className="demo-side-brand">CoAray</div>
                    <div>
                      <div className="demo-side-label">Build</div>
                      <div className="demo-side-list">
                        <div className="demo-side-item" data-active-track="inbox">
                          <span>Inbox</span>
                          <span className="demo-side-count" data-ping="">04</span>
                        </div>
                        <div className="demo-side-item" data-active-track="solutions">
                          <span>Solutions</span>
                          <span className="demo-side-count">12</span>
                        </div>
                        <div className="demo-side-item">
                          <span>Releases</span>
                          <span className="demo-side-count">42</span>
                        </div>
                        <div className="demo-side-item" data-active-track="runs">
                          <span>Runs</span>
                          <span className="demo-side-count">03</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="demo-side-label">Resources</div>
                      <div className="demo-side-list">
                        <div className="demo-side-item"><span>Tenants</span></div>
                        <div className="demo-side-item"><span>Connectors</span></div>
                        <div className="demo-side-item" data-active-track="primitives">
                          <span>Primitives</span>
                        </div>
                        <div className="demo-side-item"><span>Runbooks</span></div>
                      </div>
                    </div>
                    <div>
                      <div className="demo-side-label">Observe</div>
                      <div className="demo-side-list">
                        <div className="demo-side-item"><span>Temporal</span></div>
                        <div className="demo-side-item"><span>Metrics</span></div>
                        <div className="demo-side-item"><span>Lineage</span></div>
                      </div>
                    </div>
                    <div className="demo-side-foot">
                      <span className="demo-pulse" />
                      <span>18 workers online</span>
                    </div>
                  </aside>
                  <section className="demo-main">
                    <div className="demo-scene" data-scene="inbox-detail">
                      <header className="demo-main-head">
                        <div className="demo-main-title">Prepare Q3 board brief for CEO</div>
                        <div className="demo-main-actions">
                          <span className="demo-bar-pill">
                            <span className="demo-pulse" />
                            Auto-routed
                          </span>
                        </div>
                      </header>
                      <div className="demo-request">
                        <div className="demo-request-meta">
                          <span>From</span>
                          <strong>Maya · COO</strong>
                          <span aria-hidden="true">·</span>
                          <span>just now</span>
                        </div>
                        <blockquote className="demo-request-quote">
                          “Need to prep CEO for Thursday's board. Want a 2-page brief covering Q3
                          actuals vs plan, churn by segment, and top three asks. Pull from latest
                          BI dashboards. Drop it in his inbox by Wednesday EOD.”
                        </blockquote>
                        <div className="demo-request-routing">
                          <div className="demo-request-routing-row">
                            <span className="demo-request-routing-label">Routed to</span>
                            <span className="demo-request-routing-value">
                              <strong>Investor Brief Generator</strong>
                              <span className="demo-badges">
                                <span className="demo-badge demo-badge-claude">C</span>
                                <span className="demo-badge demo-badge-gpt">G</span>
                                <span className="demo-badge demo-badge-manus">M</span>
                              </span>
                            </span>
                          </div>
                          <div className="demo-request-routing-row">
                            <span className="demo-request-routing-label">Status</span>
                            <span className="demo-status" data-state="running">Running · 3 of 12 paragraphs drafted</span>
                          </div>
                          <div className="demo-request-routing-row">
                            <span className="demo-request-routing-label">ETA</span>
                            <span className="demo-request-routing-value">2 min · delivered to CEO inbox</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="demo-scene" data-scene="inbox">
                      <header className="demo-main-head">
                        <div className="demo-main-title">Inbox</div>
                        <div className="demo-main-actions">
                          <span className="demo-bar-pill">All · 04</span>
                          <span className="demo-bar-pill">Unrouted · 00</span>
                        </div>
                      </header>
                      <div className="demo-table">
                        <div className="demo-row demo-row-head">
                          <span>Request</span>
                          <span>From</span>
                          <span>Routed to</span>
                          <span>Arrived</span>
                        </div>
                        <div className="demo-row demo-row-fresh">
                          <span>
                            <span className="demo-fresh-pip" />
                            Prepare Q3 board brief for CEO
                          </span>
                          <span className="demo-row-owner">Maya · COO</span>
                          <span className="demo-status" data-state="running">Investor Brief Generator</span>
                          <span className="demo-row-time">just now</span>
                        </div>
                        <div className="demo-row">
                          <span>Reschedule investor call to Friday</span>
                          <span className="demo-row-owner">Atlas CFO</span>
                          <span className="demo-status" data-state="ready">Calendar Sync</span>
                          <span className="demo-row-time">12m</span>
                        </div>
                        <div className="demo-row">
                          <span>Confirm Thursday dinner reservation</span>
                          <span className="demo-row-owner">Founder office</span>
                          <span className="demo-status" data-state="ready">Calendar Sync</span>
                          <span className="demo-row-time">28m</span>
                        </div>
                        <div className="demo-row">
                          <span>Draft thank-you to Acme term sheet</span>
                          <span className="demo-row-owner">Northstar</span>
                          <span className="demo-status" data-state="drafted">Document Builder</span>
                          <span className="demo-row-time">1h</span>
                        </div>
                      </div>
                    </div>

                    <div className="demo-scene" data-scene="solutions">
                      <header className="demo-main-head">
                        <div className="demo-main-title">Solutions</div>
                        <div className="demo-main-actions">
                          <span className="demo-bar-pill">All · 12</span>
                          <span className="demo-bar-pill">Published · 7</span>
                          <span className="demo-main-button">+ New solution</span>
                        </div>
                      </header>
                      <div className="demo-apps">
                        <div className="demo-app-card">
                          <div className="demo-app-icon" data-tone="lime">M</div>
                          <div>
                            <div className="demo-app-name">Member intake portal</div>
                            <div className="demo-app-tenant">Atlas CFO</div>
                          </div>
                          <div className="demo-app-foot">
                            <span className="demo-status" data-state="running">Running</span>
                            <span>v1.4</span>
                          </div>
                        </div>
                        <div className="demo-app-card">
                          <div className="demo-app-icon" data-tone="green">I</div>
                          <div>
                            <div className="demo-app-name">Investor brief</div>
                            <div className="demo-app-tenant">Northstar</div>
                          </div>
                          <div className="demo-app-foot">
                            <span className="demo-status" data-state="ready">Published</span>
                            <span>v2.1</span>
                          </div>
                        </div>
                        <div className="demo-app-card">
                          <div className="demo-app-icon" data-tone="sage">T</div>
                          <div>
                            <div className="demo-app-name">Turnover loop</div>
                            <div className="demo-app-tenant">Sierra Desk</div>
                          </div>
                          <div className="demo-app-foot">
                            <span className="demo-status" data-state="drafted">Draft</span>
                            <span>—</span>
                          </div>
                        </div>
                        <div className="demo-app-card">
                          <div className="demo-app-icon" data-tone="dark">C</div>
                          <div>
                            <div className="demo-app-name">Compliance digest</div>
                            <div className="demo-app-tenant">Beacon</div>
                          </div>
                          <div className="demo-app-foot">
                            <span className="demo-status" data-state="running">Running</span>
                            <span>v1.0</span>
                          </div>
                        </div>
                        <div className="demo-app-card">
                          <div className="demo-app-icon" data-tone="peach">F</div>
                          <div>
                            <div className="demo-app-name">Founder onboarding</div>
                            <div className="demo-app-tenant">Mercury Ops</div>
                          </div>
                          <div className="demo-app-foot">
                            <span className="demo-status" data-state="review">In review</span>
                            <span>v0.3</span>
                          </div>
                        </div>
                        <div className="demo-app-card demo-app-card-new">
                          <div className="demo-app-icon-new" aria-hidden="true">+</div>
                          <span>New solution</span>
                        </div>
                      </div>
                    </div>

                    <div className="demo-scene" data-scene="modules">
                      <header className="demo-main-head">
                        <div className="demo-main-title">Modules</div>
                        <div className="demo-main-actions">
                          <span className="demo-bar-pill">Online · 04</span>
                          <span className="demo-bar-pill">Queued · 01</span>
                        </div>
                      </header>
                      <div className="demo-table">
                        <div className="demo-row demo-row-head demo-row-modules">
                          <span>Module server</span>
                          <span>Integrations</span>
                          <span>Last run</span>
                          <span>State</span>
                        </div>
                        <div className="demo-row demo-row-modules">
                          <span>Investor Brief Generator</span>
                          <span className="demo-badges">
                            <span className="demo-badge demo-badge-claude">C</span>
                            <span className="demo-badge demo-badge-gpt">G</span>
                            <span className="demo-badge demo-badge-manus">M</span>
                          </span>
                          <span className="demo-row-time">v1.4 · 2m</span>
                          <span className="demo-status" data-state="running">Running</span>
                        </div>
                        <div className="demo-row demo-row-modules">
                          <span>Calendar Sync</span>
                          <span className="demo-badges">
                            <span className="demo-badge demo-badge-claude">C</span>
                          </span>
                          <span className="demo-row-time">v3.0 · live</span>
                          <span className="demo-status" data-state="running">Live</span>
                        </div>
                        <div className="demo-row demo-row-modules">
                          <span>CRM Refresh</span>
                          <span className="demo-badges">
                            <span className="demo-badge demo-badge-gpt">G</span>
                          </span>
                          <span className="demo-row-time">v0.9 · 14m</span>
                          <span className="demo-status" data-state="ready">Idle</span>
                        </div>
                        <div className="demo-row demo-row-modules">
                          <span>Compliance Digest</span>
                          <span className="demo-badges">
                            <span className="demo-badge demo-badge-claude">C</span>
                            <span className="demo-badge demo-badge-manus">M</span>
                          </span>
                          <span className="demo-row-time">v1.0 · 3m</span>
                          <span className="demo-status" data-state="running">Running</span>
                        </div>
                        <div className="demo-row demo-row-modules">
                          <span>Document Builder</span>
                          <span className="demo-badges">
                            <span className="demo-badge demo-badge-claude">C</span>
                            <span className="demo-badge demo-badge-gpt">G</span>
                          </span>
                          <span className="demo-row-time">v2.1 · queued</span>
                          <span className="demo-status" data-state="drafted">Queued</span>
                        </div>
                      </div>
                    </div>

                    <div className="demo-scene" data-scene="detail">
                      <header className="demo-main-head">
                        <div className="demo-main-title">Investor Brief Generator</div>
                        <div className="demo-main-actions">
                          <span className="demo-bar-pill">
                            <span className="demo-pulse" />
                            Live · v1.4
                          </span>
                        </div>
                      </header>
                      <div className="demo-detail-grid">
                        <div className="demo-detail-stack">
                          <div className="demo-detail-card">
                            <div className="demo-detail-head">
                              <span className="demo-badge demo-badge-claude">C</span>
                              <span className="demo-detail-name">Claude</span>
                              <span className="demo-detail-state">
                                <span className="demo-stream">
                                  <span /><span /><span />
                                </span>
                                drafting
                              </span>
                            </div>
                            <div className="demo-detail-task">Drafting investor letter · summarizing Q3 KPIs</div>
                            <div className="demo-progress">
                              <span className="demo-progress-bar" data-track="claude" />
                            </div>
                          </div>
                          <div className="demo-detail-card">
                            <div className="demo-detail-head">
                              <span className="demo-badge demo-badge-gpt">G</span>
                              <span className="demo-detail-name">ChatGPT</span>
                              <span className="demo-detail-state">
                                <span className="demo-stream">
                                  <span /><span /><span />
                                </span>
                                synthesis
                              </span>
                            </div>
                            <div className="demo-detail-task">Cross-checking figures · drafting talking points</div>
                            <div className="demo-progress">
                              <span className="demo-progress-bar" data-track="gpt" />
                            </div>
                          </div>
                          <div className="demo-detail-card">
                            <div className="demo-detail-head">
                              <span className="demo-badge demo-badge-manus">M</span>
                              <span className="demo-detail-name">Manus</span>
                              <span className="demo-detail-state">
                                <span className="demo-stream">
                                  <span /><span /><span />
                                </span>
                                research
                              </span>
                            </div>
                            <div className="demo-detail-task">Pulling comps · scanning filings · gathering quotes</div>
                            <div className="demo-progress">
                              <span className="demo-progress-bar" data-track="manus" />
                            </div>
                          </div>
                        </div>
                        <div className="demo-output">
                          <div className="demo-output-head">
                            <span className="demo-output-title">Q3 Investor Brief</span>
                            <span className="demo-output-tag">v1.4</span>
                          </div>
                          <ul className="demo-output-list">
                            <li className="demo-output-line" data-step="1">12 paragraphs drafted</li>
                            <li className="demo-output-line" data-step="2">4 charts referenced</li>
                            <li className="demo-output-line" data-step="3">Delivered to CEO inbox</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              </div>
            </div>
          </section>

          <div className="metric-strip">
            <span>
              Agents at work today:<strong>18</strong>
            </span>
            <span>
              Tasks mapped:<strong>247</strong>
            </span>
            <span>
              Modules running:<strong>63</strong>
            </span>
            <span>
              Hours recovered:<strong>1,284</strong>
            </span>
            <span>
              Handoff docs shipped:<strong>39</strong>
            </span>
          </div>

          <section className="section" id="proof">
            <div className="proof-wall">
              <div className="proof-intro">
                <h2>An assistant inside your stack with the power to bring you workflows to life.</h2>
                <p>Plug into the tools your team already runs. No walled garden, no rebuild.</p>
                <a className="proof-intro-link" href="#system">
                  See the stack
                  <span aria-hidden="true">→</span>
                </a>
              </div>
              <div className="logo-tile" data-mark="bold" data-add="true">Gmail</div>
              <div className="logo-tile" data-mark="light">Google Calendar</div>
              <div className="logo-tile" data-mark="bold">Slack</div>
              <div className="logo-tile" data-mark="serif">Notion</div>
              <div className="logo-tile" data-mark="upper" data-add="true">Linear</div>
              <div className="logo-tile" data-mark="bold">HubSpot</div>
              <div className="logo-tile" data-mark="serif">Salesforce</div>
              <div className="logo-tile" data-mark="bold" data-add="true">Stripe</div>
              <div className="logo-tile" data-mark="light">Drive</div>
              <div className="logo-tile" data-mark="bold">QuickBooks</div>
              <div className="logo-tile" data-mark="bold">Zapier</div>
              <div className="logo-tile" data-mark="light">Asana</div>
            </div>
          </section>

          <section className="section thesis" id="system">
            <h2>One operating layer for the executive back office.</h2>
            <p>
              Your assistant ships custom modules for the work your team does over and over —
              calendar loops, meeting prep, board packs, CRM refreshes, decision logs.
            </p>
            <div className="thesis-canvas" aria-hidden="true">
              <div className="thesis-assistant">
                <header className="thesis-assistant-head">
                  <span className="demo-badge demo-badge-claude">C</span>
                  <span className="thesis-assistant-name">Assistant</span>
                  <span className="demo-bar-pill">
                    <span className="demo-pulse" />
                    Live
                  </span>
                </header>
                <div className="thesis-msg-window">
                  <div className="thesis-msg-track">
                    <div className="thesis-msg">
                      <span className="thesis-msg-tag">draft</span>
                      Composing <strong>Investor Brief</strong>
                    </div>
                    <div className="thesis-msg">
                      <span className="thesis-msg-tag">wire</span>
                      Wiring <strong>Calendar Sync</strong>
                    </div>
                    <div className="thesis-msg">
                      <span className="thesis-msg-tag">build</span>
                      Generating <strong>Board Pack Builder</strong>
                    </div>
                    <div className="thesis-msg">
                      <span className="thesis-msg-tag">ship</span>
                      Publishing <strong>Decision Log</strong>
                    </div>
                    <div className="thesis-msg" aria-hidden="true">
                      <span className="thesis-msg-tag">draft</span>
                      Composing <strong>Investor Brief</strong>
                    </div>
                    <div className="thesis-msg" aria-hidden="true">
                      <span className="thesis-msg-tag">wire</span>
                      Wiring <strong>Calendar Sync</strong>
                    </div>
                    <div className="thesis-msg" aria-hidden="true">
                      <span className="thesis-msg-tag">build</span>
                      Generating <strong>Board Pack Builder</strong>
                    </div>
                    <div className="thesis-msg" aria-hidden="true">
                      <span className="thesis-msg-tag">ship</span>
                      Publishing <strong>Decision Log</strong>
                    </div>
                  </div>
                </div>
              </div>
              <div className="thesis-modules">
                <header className="thesis-modules-head">
                  <span className="thesis-modules-title">Modules</span>
                  <span className="demo-bar-pill">
                    <span className="demo-pulse" />
                    Live
                  </span>
                </header>
                <div className="thesis-modules-window">
                  <div className="thesis-modules-track">
                    <div className="thesis-module" data-tone="lime">
                      <div className="thesis-module-icon">I</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Investor Brief</div>
                        <div className="thesis-module-sub">v1.4 · running</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                    <div className="thesis-module" data-tone="sage">
                      <div className="thesis-module-icon">C</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Calendar Sync</div>
                        <div className="thesis-module-sub">v3.0 · live</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                    <div className="thesis-module" data-tone="dark">
                      <div className="thesis-module-icon">B</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Board Pack Builder</div>
                        <div className="thesis-module-sub">v0.1 · building</div>
                      </div>
                      <span className="thesis-module-state" data-state="review" />
                    </div>
                    <div className="thesis-module" data-tone="peach">
                      <div className="thesis-module-icon">D</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Decision Log</div>
                        <div className="thesis-module-sub">v1.2 · live</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                    <div className="thesis-module" data-tone="lime" aria-hidden="true">
                      <div className="thesis-module-icon">I</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Investor Brief</div>
                        <div className="thesis-module-sub">v1.4 · running</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                    <div className="thesis-module" data-tone="sage" aria-hidden="true">
                      <div className="thesis-module-icon">C</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Calendar Sync</div>
                        <div className="thesis-module-sub">v3.0 · live</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                    <div className="thesis-module" data-tone="dark" aria-hidden="true">
                      <div className="thesis-module-icon">B</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Board Pack Builder</div>
                        <div className="thesis-module-sub">v0.1 · building</div>
                      </div>
                      <span className="thesis-module-state" data-state="review" />
                    </div>
                    <div className="thesis-module" data-tone="peach" aria-hidden="true">
                      <div className="thesis-module-icon">D</div>
                      <div className="thesis-module-meta">
                        <div className="thesis-module-name">Decision Log</div>
                        <div className="thesis-module-sub">v1.2 · live</div>
                      </div>
                      <span className="thesis-module-state" data-state="running" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="section" id="paths">
            <div className="quote-grid">
              <article className="quote-card media">
                <div className="timeline" aria-hidden="true">
                  <div className="timeline-rail">
                    <div className="timeline-rail-fill" />
                  </div>
                  <ol className="timeline-steps">
                    <li className="timeline-step" data-step="1">
                      <span className="timeline-dot" />
                      <div className="timeline-step-body">
                        <div className="timeline-step-label">Manual loop</div>
                        <div className="timeline-step-sub">Assistant drafts, schedules, follows up by hand</div>
                      </div>
                    </li>
                    <li className="timeline-step" data-step="2">
                      <span className="timeline-dot" />
                      <div className="timeline-step-body">
                        <div className="timeline-step-label">Codified into a module</div>
                        <div className="timeline-step-sub">Same work, captured as a runnable system</div>
                      </div>
                    </li>
                    <li className="timeline-step" data-step="3">
                      <span className="timeline-dot" />
                      <div className="timeline-step-body">
                        <div className="timeline-step-label">Module operates · ships results</div>
                        <div className="timeline-step-sub">Team reviews exceptions, not the work</div>
                      </div>
                    </li>
                  </ol>
                </div>
                <div className="quote-copy">From manual loop to managed system.</div>
                <p>What was a person's burden becomes a module the team can keep.</p>
              </article>
              <article className="quote-card">
                <div className="quote-copy">
                  Keep the team focused on leverage. Let the system handle the loops.
                </div>
                <p>
                  CoAray removes repeated executive admin while keeping sensitive judgment and
                  relationship work human.
                </p>
              </article>
            </div>
          </section>

          <section className="section paths" id="pricing">
            <div className="path-head">
              <h2>After 90 days, choose who runs it.</h2>
              <p>
                The system is documented, automated, and operating. From there, you can keep
                CoAray involved or bring the rhythm inside your team.
              </p>
            </div>
            <div className="path-grid">
              <article className="path-card">
                <h3>Managed by us</h3>
                <p>
                  We keep running the operating layer, improve modules, and handle exceptions as
                  the company changes.
                </p>
                <div className="price">From $3,500 / month</div>
              </article>
              <article className="path-card">
                <h3>Trained on CoAray</h3>
                <p>
                  Your team takes over the module library with training, support, and a lower
                  platform fee.
                </p>
                <div className="price">From $800 / month</div>
              </article>
              <article className="path-card">
                <h3>Hybrid</h3>
                <p>
                  Your team owns daily rhythm. We stay close for high-touch workflows and
                  judgment-heavy exceptions.
                </p>
                <div className="price">From $1,800 / month</div>
              </article>
            </div>
          </section>

          <section className="section final-cta">
            <h2>Your 90 days start with an ops audit.</h2>
            <p>
              We map the recurring work, identify the first modules, and build the operating layer for growth.
            </p>
            <div className="final-actions">
              <a className="button" href="#audit">
                Book audit
              </a>
              <a className="button secondary" href="#system">
                See system
              </a>
            </div>
          </section>
        </main>

        <footer>
          <div className="footer-inner">
            <strong>CoAray</strong>
            <span>Fractional executive ops, converted into a system your team can keep.</span>
          </div>
        </footer>
      </div>
    </>
  );
}
