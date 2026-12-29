/* replaces index.php + header.php
   - header.php <head>  -> metadata + the font links below
   - style.css          -> public/style.css (unchanged, linked below)
   - the markup below is generated from index.php: same classes, same text
   Links to other pages are plain <a href> (full page load) on purpose: every old page had its
   own CSS, and a full load keeps them apart exactly like the old .php/.html pages did. */
import type { Metadata } from 'next';
import NavBar from './components/NavBar';

export const metadata: Metadata = {
    title: 'MT Center \u2014 Point of Sale, Simplified',
    description: 'MT Center is the point-of-sale system built for retail and hospitality: inventory, sales tracking, and customer management in one register.',
};

export default function HomePage() {
    return (
        <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800;900&family=Inter:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap" />
            <link rel="stylesheet" href="/style.css" />

            <NavBar />

            <main>

                {/* ============ HERO ============ */}
                <section className="hero" id="home">
                    <div className="hero-inner">
                        <div className="hero-copy">
                            <p className="eyebrow">POS&nbsp;01 · RETAIL &amp; HOSPITALITY</p>
                            <h1>Every sale,<br />tracked to the cent.</h1>
                            <p className="hero-sub">
                                MT Center is the register that runs your whole floor — inventory, checkout, staff
                                and customers, kept in sync from the first scan to the last receipt.
                            </p>
                            <div className="hero-actions">
                                <a href="#plans" className="btn btn-primary">Start free trial</a>
                                <a href="#features" className="btn btn-ghost">See it in action</a>
                            </div>
                            <dl className="hero-stats">
                                <div>
                                    <dt>38%</dt>
                                    <dd>faster checkout</dd>
                                </div>
                                <div>
                                    <dt>12,400+</dt>
                                    <dd>merchants on MT Center</dd>
                                </div>
                                <div>
                                    <dt>99.98%</dt>
                                    <dd>uptime last 12 months</dd>
                                </div>
                            </dl>
                        </div>

                        <div className="hero-visual" aria-hidden="true">
                            <div className="receipt">
                                <div className="receipt-head">
                                    <span className="receipt-logo">MT CENTER</span>
                                    <span className="receipt-sub">TERMINAL 04 &middot; FRONT OF HOUSE</span>
                                </div>
                                <div className="receipt-rule"></div>
                                <ul className="receipt-lines">
                                    <li><span>1&times; Inventory sync</span><span className="status">ON</span></li>
                                    <li><span>1&times; Sales &amp; reporting</span><span className="status">ON</span></li>
                                    <li><span>1&times; Staff permissions</span><span className="status">ON</span></li>
                                    <li><span>1&times; Customer profiles</span><span className="status">ON</span></li>
                                    <li><span>1&times; Offline mode</span><span className="status">ON</span></li>
                                </ul>
                                <div className="receipt-rule"></div>
                                <div className="receipt-total">
                                    <span>TOTAL</span>
                                    <span>EVERYTHING&nbsp;YOU&nbsp;NEED</span>
                                </div>
                                <div className="receipt-barcode" aria-hidden="true"></div>
                                <p className="receipt-thanks">THANK YOU FOR RUNNING ON MT CENTER</p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* ============ LOGO / TRUST STRIP ============ */}
                <section className="trust-strip">
                    <p>Trusted by teams at</p>
                    <ul>
                        <li>Harbor &amp; Vine</li>
                        <li>Quickstop Markets</li>
                        <li>Foundry Coffee Co.</li>
                        <li>Basil &amp; Bone</li>
                        <li>Northside Hardware</li>
                    </ul>
                </section>

                {/* ============ FEATURES ============ */}
                <section className="features" id="features">
                    <div className="section-head">
                        <p className="eyebrow">WHAT'S INCLUDED</p>
                        <h2>One register. Every part of the business.</h2>
                        <p className="section-sub">
                            No bolt-on modules or hidden add-ons — the tools your floor and back office
                            actually use come standard.
                        </p>
                    </div>

                    <div className="feature-grid">
                        <article className="feature-card">
                            <span className="feature-code">SKU-101</span>
                            <h3>Inventory management</h3>
                            <p>Track stock across every location in real time, with low-stock alerts before shelves go empty.</p>
                        </article>
                        <article className="feature-card">
                            <span className="feature-code">SKU-102</span>
                            <h3>Sales tracking</h3>
                            <p>Itemized reporting by hour, staff member, or SKU — know what's moving without pulling a spreadsheet.</p>
                        </article>
                        <article className="feature-card">
                            <span className="feature-code">SKU-103</span>
                            <h3>Customer profiles</h3>
                            <p>Purchase history, loyalty points, and preferences attached to every transaction automatically.</p>
                        </article>
                        <article className="feature-card">
                            <span className="feature-code">SKU-104</span>
                            <h3>Staff permissions</h3>
                            <p>Give cashiers, managers, and owners exactly the access each role needs — nothing more.</p>
                        </article>
                        <article className="feature-card">
                            <span className="feature-code">SKU-105</span>
                            <h3>Multi-location sync</h3>
                            <p>Inventory and sales data update across every register the moment a sale closes, anywhere.</p>
                        </article>
                        <article className="feature-card">
                            <span className="feature-code">SKU-106</span>
                            <h3>Offline mode</h3>
                            <p>Keep ringing up sales when the internet drops. Everything reconciles the moment you're back online.</p>
                        </article>
                    </div>
                </section>

                {/* ============ PLANS ============ */}
                <section className="plans" id="plans">
                    <div className="section-head">
                        <p className="eyebrow">PLANS</p>
                        <h2>Pick the counter that fits your floor.</h2>
                        <p className="section-sub">Every plan includes core checkout and inventory. Upgrade as your locations grow.</p>
                    </div>

                    <div className="plan-grid">
                        <article className="plan-card">
                            <h3>Starter</h3>
                            <p className="plan-desc">For a single counter finding its footing.</p>
                            <p className="plan-price">$29<span>/month</span></p>
                            <ul className="plan-features">
                                <li>1 register</li>
                                <li>Inventory &amp; sales tracking</li>
                                <li>Email support</li>
                            </ul>
                            <a href="#" className="btn btn-ghost btn-full">Choose Starter</a>
                        </article>

                        <article className="plan-card plan-featured">
                            <p className="plan-tag">Most popular</p>
                            <h3>Growth</h3>
                            <p className="plan-desc">For teams running more than one till.</p>
                            <p className="plan-price">$79<span>/month</span></p>
                            <ul className="plan-features">
                                <li>Up to 5 registers</li>
                                <li>Multi-location sync</li>
                                <li>Staff permissions</li>
                                <li>Priority support</li>
                            </ul>
                            <a href="#" className="btn btn-primary btn-full">Choose Growth</a>
                        </article>

                        <article className="plan-card">
                            <h3>Enterprise</h3>
                            <p className="plan-desc">For chains and franchises at scale.</p>
                            <p className="plan-price">Custom</p>
                            <ul className="plan-features">
                                <li>Unlimited registers</li>
                                <li>Dedicated account manager</li>
                                <li>Custom integrations</li>
                            </ul>
                            <a href="#" className="btn btn-ghost btn-full">Talk to sales</a>
                        </article>
                    </div>
                </section>

                {/* ============ TESTIMONIAL ============ */}
                <section className="testimonial" id="about">
                    <blockquote>
                        &ldquo;We switched three stores over to MT Center in an afternoon. Stock counts finally
                        match what's on the shelf, and closing out at night takes minutes instead of an hour.&rdquo;
                    </blockquote>
                    <p className="testimonial-attr">— Dana Ruiz, Owner, Foundry Coffee Co.</p>
                </section>

                {/* ============ CTA BAND ============ */}
                <section className="cta-band">
                    <h2>Ready to run a tighter floor?</h2>
                    <p>Set up your first register in under ten minutes. No card required to start.</p>
                    <a href="#" className="btn btn-primary">Start free trial</a>
                </section>

            </main>

            <footer className="site-footer">
                <div className="footer-inner">
                    <div className="footer-brand">
                        <span className="logo-mark">MT</span>
                        <span className="logo-text">Center</span>
                        <p>Point of sale, built for the floor.</p>
                    </div>
                    <div className="footer-col">
                        <h4>Product</h4>
                        <a href="#features">Features</a>
                        <a href="#plans">Plans</a>
                        <a href="#">Updates</a>
                    </div>
                    <div className="footer-col">
                        <h4>Company</h4>
                        <a href="#about">About</a>
                        <a href="#">Careers</a>
                        <a href="#">Contact</a>
                    </div>
                    <div className="footer-col">
                        <h4>Account</h4>
                        <a href="#">Sign in</a>
                        <a href="#">Sign up</a>
                    </div>
                </div>
                <div className="footer-rule"></div>
                <p className="footer-legal">© {new Date().getFullYear()} MT Center. All rights reserved.</p>
            </footer>
        </>
    );
}
