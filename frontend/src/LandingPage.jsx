import { Link } from "react-router-dom";
import { LanguageSwitcher, TranslateText } from "./LanguageContext.jsx";
import { ThemeToggle } from "./ThemeContext.jsx";

const features = [
  {
    number: "01",
    title: "Shop dashboard",
    description:
      "See today's sales, stock position, items needing attention, and recent shop activity at a glance.",
  },
  {
    number: "02",
    title: "Product catalogue & inventory",
    description:
      "Save product names, barcodes, categories, brands, prices, stock levels, minimum quantities, and expiry dates. Add details with a label photo or voice.",
  },
  {
    number: "03",
    title: "Receive stock",
    description:
      "Record delivered quantities, supplier and purchase details, update inventory, and refer back to receiving history.",
  },
  {
    number: "04",
    title: "Find products & locations",
    description:
      "Search by name, barcode, category, or brand. Set rack and shelf locations, then ask by voice in Hindi/Hinglish or English and hear the saved location.",
  },
  {
    number: "05",
    title: "Quick sale & sales history",
    description:
      "Find items by barcode or name, build a cart, record payment, and keep stock in sync. Review completed sales later.",
  },
  {
    number: "06",
    title: "Low-stock & expiry alerts",
    description:
      "See products below their minimum stock and items that are expired or expiring soon, with dates and quantities to help prioritize.",
  },
  {
    number: "07",
    title: "Stock audit",
    description:
      "Record physical counts and compare them with expected stock. Review matches, overages, and unaccounted quantities; an audit does not silently change inventory.",
  },
  {
    number: "08",
    title: "Payment reconciliation",
    description:
      "Compare recorded sales with actual collections by date range and payment method. Save differences for review without guessing their cause.",
  },
  {
    number: "09",
    title: "Staff accounts & activity",
    description:
      "Owners create shop-specific Staff logins and can review a chronological record of staff actions. Staff use their own sign-in.",
  },
  {
    number: "10",
    title: "Reports & analytics",
    description:
      "Review sales, product performance, inventory, receiving, and audit summaries over useful date ranges.",
  },
  {
    number: "11",
    title: "AI business assistant",
    description:
      "Owners can ask questions about current shop records, such as restocking, expiry, sales, and mismatches. Answers are read-only.",
  },
  {
    number: "12",
    title: "Private shop & profile",
    description:
      "Each shop has its own private workspace. Owners and Staff can maintain their profile details and picture.",
  },
];

const steps = [
  {
    number: "01",
    title: "Owner creates the shop",
    description: "Register the Owner account and start a private workspace for your business.",
  },
  {
    number: "02",
    title: "Add products and stock",
    description: "Build the catalogue, enter starting stock, and set rack and shelf locations.",
  },
  {
    number: "03",
    title: "Invite your Staff",
    description: "Create Staff logins so the team can receive stock, find products, and make sales.",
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
            <a href="#roles">Owner &amp; Staff</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="landing-header-actions">
            <LanguageSwitcher />
            <ThemeToggle />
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
                  Explore all features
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
              <p className="landing-section-kicker">Explore SmartStock before you sign up</p>
              <h2>Everything your shop can do, in one place.</h2>
              <p>Here is a complete tour of the tools available in your SmartStock workspace.</p>
            </div>
            <div className="landing-feature-grid">
              {features.map((feature) => (
                <article className="landing-feature-card" key={feature.number}>
                  <span className="landing-feature-number">{feature.number}</span>
                  <h3><TranslateText value={feature.title} /></h3>
                  <p><TranslateText value={feature.description} /></p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-roles" id="roles">
          <div className="landing-container">
            <div className="landing-section-heading">
              <p className="landing-section-kicker">Made for the whole shop</p>
              <h2>One Owner. A team with the right access.</h2>
              <p>The Owner creates the workspace and Staff sign in to help run day-to-day shop tasks.</p>
            </div>
            <div className="landing-role-grid">
              <article className="landing-role-card">
                <span className="landing-role-tag">OWNER</span>
                <h3>Manage and understand your shop</h3>
                <p>Create the shop account, invite Staff, and oversee the business from one private workspace.</p>
                <ul>
                  <li>Manage products, stock, and rack/shelf locations</li>
                  <li>Review alerts, audits, payments, reports, and staff activity</li>
                  <li>Ask the AI Assistant about current shop records</li>
                </ul>
              </article>
              <article className="landing-role-card">
                <span className="landing-role-tag">STAFF</span>
                <h3>Handle everyday shop work</h3>
                <p>Each Staff member signs in with an account created by the Owner.</p>
                <ul>
                  <li>Receive stock and record sales with their own sign-in</li>
                  <li>Find products and hear saved locations by voice</li>
                  <li>Owners can review recorded activity in the workspace</li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="landing-section landing-steps" id="how-it-works">
          <div className="landing-container landing-steps-grid">
            <div className="landing-section-heading">
              <p className="landing-section-kicker">Your first steps</p>
              <h2>See how your shop gets started.</h2>
              <p>
                <TranslateText value="Review the workflow before creating an account—there is no need to sign up just to explore this overview." />
              </p>
              <Link className="landing-text-link" to="/login?mode=register">
                Get started with your shop <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="landing-step-list">
              {steps.map((step) => (
                <article className="landing-step" key={step.number}>
                  <span>{step.number}</span>
                  <div>
                    <h3><TranslateText value={step.title} /></h3>
                    <p><TranslateText value={step.description} /></p>
                  </div>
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
        <div className="landing-container">
          <div className="landing-footer-main">
            <div className="landing-footer-brand">
              <Link className="landing-brand" to="/" aria-label="SmartStock home">
                <span className="landing-brand-mark" aria-hidden="true">SS</span>
                <span>SmartStock</span>
              </Link>
              <p>Simple tools for a better-run shop.</p>
            </div>
            <nav className="landing-footer-column" aria-label="Explore SmartStock">
              <h3>Explore</h3>
              <a href="#features">Features</a>
              <a href="#roles">Owner &amp; Staff</a>
              <a href="#how-it-works">How it works</a>
            </nav>
            <nav className="landing-footer-column" aria-label="Account links">
              <h3>Get started</h3>
              <Link to="/login?mode=register">Create your shop</Link>
              <Link to="/login">Sign in</Link>
            </nav>
            <div className="landing-footer-column landing-footer-preferences">
              <h3>Preferences</h3>
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
          <div className="landing-footer-bottom">
            <p>© {new Date().getFullYear()} SmartStock. All rights reserved.</p>
            <p>Made for shop owners and teams.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
