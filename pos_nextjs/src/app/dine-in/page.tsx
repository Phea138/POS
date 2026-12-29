'use client';
/* replaces Navbar/DineIn.html
   The markup below is generated from your file: same ids, same classes, same inline styles.
   - the <style> block is public/Navbar/DineIn.css  (moved out unchanged, linked below)
   - the <script> block is public/Navbar/DineIn.js  (moved out unchanged, loaded by LegacyScripts) */
import LegacyScripts from '../components/LegacyScripts';
import ManagerGate from '../components/ManagerGate';

/* functions that live in public/Navbar/DineIn.js */
declare function editOrder(...args: unknown[]): void;

export default function DineInPage() {
    return (
        <>
            {/* asks for the manager password before a /setting/... link opens */}
            <ManagerGate />
            <link rel="stylesheet" href="/Navbar/DineIn.css" />
            {/* ===== TOP BAR ===== */}
            <div className="topbar">
                <div className="brand">
                    <span className="logo-icon">PS</span>
                    MT<span>Center</span>
                </div>
                <div className="shop_name">
                    <span className="dot"></span>
                    <h2 id="shop_name"></h2>
                    <span className="separator"></span>
                    <h2 id="store_id"></h2>
                </div>
            </div>

            <div className="content">

                {/* ===== LEFT SIDEBAR NAV ===== */}
                <nav className="sidebar-nav">
                    <a href="/dine-in" className="active">
                        <img src="/img/restaurant_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg" alt="Dine In" />
                        Dine In
                    </a>
                    <a href="/takeaway">
                        <img src="/img/local_mall_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg" alt="Take Away" />
                        Take Away
                    </a>
                    <a href="/tracking-product">
                        <img src="/img/edit_square_24dp_E3E3E3_FILL0_wght400_GRAD0_opsz24.svg" alt="Tracking" />
                        Tracking Product
                    </a>
                </nav>

                {/* ===== MAIN CONTENT ===== */}
                <section>

                    <div className="box">
                        <div id="dineInList"></div>
                    </div>
                </section>

                {/* ===== RIGHT SIDEBAR ===== */}
                <aside className="right-sidebar">
                    <div className="sidebar-label">⚡ Quick Actions</div>
                    <div id="action-buttons">
                        <ul>
                            <li><a href="/new-order" onClick={() => { localStorage.removeItem('selectedTable'); localStorage.setItem('orderType','Dine In'); }}>
                                    <span className="icon">➕</span> New
                                </a></li>
                            <li><a href="#" onClick={() => editOrder()}>
                                    <span className="icon">✏️</span> Edit
                                </a></li>
                            <li><a href="/setting/product">
                                    <span className="icon">⚙️</span> Settings
                            </a></li>
                        </ul>
                    </div>

                    <div className="divider"></div>

                    <div className="sidebar-label">🔐 Account</div>
                    <div id="account-buttons">
                        <ul>
                            <li><a href="/">
                                    <span className="icon">🚪</span> Logout
                                </a></li>
                        </ul>
                    </div>
                </aside>
            </div>



            <LegacyScripts scripts={['/Navbar/DineIn.js']} />
        </>
    );
}
