import { Link } from "react-router-dom";

const features = [
  {
    number: "01",
    title: "Know what is on your shelves",
    description:
      "Keep product details, barcodes, locations, and stock levels together. Search by voice in Hindi or English and hear where an item is stored.",
  },
  {
    number: "02",
    title: "Record every delivery",
    description:
      "Receive stock with quantities, supplier details, and a history your team can refer back to.",
  },
  {
    number: "03",
    title: "Move through sales faster",
    description:
      "Find products by barcode or name, build a sale, and keep stock counts in sync with checkout.",
  },
  {
    number: "04",
    title: "Keep your team in sync",
    description:
      "Give Staff their own sign-in. Owners can review recorded activity and see what is happening in the shop.",
  },
  {
    number: "05",
    title: "Make clearer decisions",
    description:
      "Use shop dashboards and reports to understand sales, stock, and activity. Ask the Smart Assistant for a summary.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create your shop",
    description: "Set up an Owner account and get a private workspace for your business.",
  },
  {
    number: "02",
    title: "Add products and stock",
    description: "Build your catalog, organize locations, and record incoming stock.",
  },
  {
    number: "03",
    title: "Bring your team in",
    description: "Add Staff accounts, make sales, and keep an eye on activity and reports.",
  },
];

function DashboardPreview() {
  return (
    <div className="landing-preview-wrap" aria-label="Sample SmartStock dashboard preview">
      <div className="landing-preview-note">
        <span className="preview-note-icon" aria-hidden="true">✓</span>
        <span><strong>One view of your shop</strong><small>Inventory, sales, and more</small></span>
      </div>
      <div className="landing-dashboard-preview">
        <div className="preview-window-bar" aria-hidden="true">
          <span /><span /><span />
          <small>SMARTSTOCK · SAMPLE SHOP</small>
        </div>
        <div className="preview-dashboard">
          <aside className="preview-sidebar" aria-hidden="true">
            <div className="preview-sidebar-logo">SS</div>
            <span className="preview-sidebar-item active" />
            <span className="preview-sidebar-item" />
            <span className="preview-sidebar-item" />
            <span className="preview-sidebar-item" />
          </aside>
          <div className="preview-main">
            <div className="preview-title-row">
              <div><small>OVERVIEW</small><h2>Shop dashboard</h2></div>
              <span className="preview-sample-pill">SAMPLE DATA</span>
            </div>
            <div className="preview-metrics">
              <div><small>Products</small><strong>248</strong><span>In your catalog</span></div>
              <div><small>Sales this week</small><strong>₹24,680</strong><span className="preview-positive">Across 32 sales</span></div>
              <div><small>Needs attention</small><strong>08</strong><span className="preview-warning">Low stock items</span></div>
            </div>
            <div className="preview-panels">
              <section className="preview-chart">
                <div className="preview-panel-title"><strong>Sales overview</strong><small>This week</small></div>
                <div className="preview-chart-area" aria-hidden="true">
                  <div className="preview-chart-grid"><i /><i /><i /></div>
                  <div className="preview-bars">
                    {[38, 62, 47, 78, 55, 88, 68].map((height, index) => (
                      <span key={index} style={{ "--bar-height": `${height}%` }} />
                    ))}
                  </div>
                </div>
                <div className="preview-chart-days" aria-hidden="true">
                  <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
                </div>
              </section>
              <section className="preview-stock">
                <div className="preview-panel-title"><strong>Stock watch</strong><small>View all</small></div>
                <div className="preview-stock-row"><i className="stock-dot low" /><span><b>Ground coffee</b><small>3 left</small></span><em>Low</em></div>
                <div className="preview-stock-row"><i className="stock-dot soon" /><span><b>Fresh juice</b><small>Expires soon</small></span><em>Check</em></div>
                <div className="preview-stock-row"><i className="stock-dot good" /><span><b>Rice 5 kg</b><small>34 in stock</small></span><em>Good</em></div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="landing-container landing-header-inner">
          <Link className="landing-brand" to="/" aria-label="SmartStock home">
            <span className="landing-brand-mark" aria-hidden="true">SS</span>
            <span>SmartStock</span>
          </Link>
          <nav className="landing-nav" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#for-your-shop">For your shop</a>
          </nav>
          <div className="landing-header-actions">
            <Link className="landing-signin" to="/login">Sign in</Link>
            <Link className="landing-header-cta" to="/login?mode=register">Create your shop</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-container landing-hero-grid">
            <div className="landing-hero-copy">
              <p className="landing-kicker"><span />Inventory clarity for independent shops</p>
              <h1>Run your shop with <span>confidence.</span></h1>
              <p className="landing-hero-description">
                Keep products, stock, sales, and your team in one simple workspace.
                Know what needs attention and spend less time searching for answers.
              </p>
              <div className="landing-hero-actions">
                <Link className="landing-button primary" to="/login?mode=register">
                  Create your shop <span aria-hidden="true">→</span>
                </Link>
                <a className="landing-button secondary" href="#features">
                  Explore SmartStock
                </a>
              </div>
              <div className="landing-trust-row">
                <span><i aria-hidden="true">✓</i> Private shop workspace</span>
                <span><i aria-hidden="true">✓</i> Owner and Staff access</span>
              </div>
            </div>
            <DashboardPreview />
          </div>
          <div className="landing-hero-orb" aria-hidden="true" />
        </section>

        <section className="landing-value-strip" id="for-your-shop">
          <div className="landing-container landing-value-inner">
            <p>Made for the day-to-day work of a shop</p>
            <div><span>PRODUCTS</span><span>STOCK</span><span>SALES</span><span>TEAM</span><span>INSIGHTS</span></div>
          </div>
        </section>

        <section className="landing-section landing-features" id="features">
          <div className="landing-container">
            <div className="landing-section-heading">
              <p className="landing-section-kicker">One workspace, the essentials covered</p>
              <h2>From the storeroom to the sale.</h2>
              <p>SmartStock brings the important parts of running a shop into one clear view.</p>
            </div>
            <div className="landing-feature-grid">
              {features.map((feature) => (
                <article className="landing-feature-card" key={feature.number}>
                  <span className="landing-feature-number">{feature.number}</span>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-steps" id="how-it-works">
          <div className="landing-container landing-steps-grid">
            <div className="landing-section-heading">
              <p className="landing-section-kicker">A straightforward start</p>
              <h2>Set up once.<br />Stay in control.</h2>
              <p>Start with your own shop account, then bring your products and team into the same workspace.</p>
              <Link className="landing-text-link" to="/login?mode=register">
                Get started with your shop <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="landing-step-list">
              {steps.map((step) => (
                <article className="landing-step" key={step.number}>
                  <span>{step.number}</span>
                  <div><h3>{step.title}</h3><p>{step.description}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-bottom-cta">
          <div className="landing-container landing-bottom-inner">
            <div>
              <p className="landing-section-kicker">Your shop, a little more organized</p>
              <h2>Ready to see SmartStock in action?</h2>
              <p>Create a shop account to explore your private workspace.</p>
            </div>
            <Link className="landing-button light" to="/login?mode=register">
              Create your shop <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-container landing-footer-inner">
          <Link className="landing-brand" to="/" aria-label="SmartStock home">
            <span className="landing-brand-mark" aria-hidden="true">SS</span>
            <span>SmartStock</span>
          </Link>
          <p>Simple tools for a better-run shop.</p>
          <div><a href="#features">Features</a><Link to="/login">Sign in</Link></div>
        </div>
      </footer>
    </div>
  );
}
