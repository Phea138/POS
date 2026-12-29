'use client';
import BodyData from '../../components/BodyData';
import LegacyScripts from '../../components/LegacyScripts';
import SettingsSidebar from '../../components/SettingsSidebar';

export default function WastedSettingPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,clear,delete,delete_sweep,download,folder,home,inventory_2,list_alt,settings,sync,warning,attach_money,image"} />
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <link rel="stylesheet" href="/setting/Wasted/wasted.css" />
            <BodyData page="wasted-record" />

            <iframe src="/promo-keyboard" id="promoFrame" style={{ display: 'none', border: 'none', borderRadius: '16px' }}></iframe>
            
            <div className="settings-wrapper">
                <main className="settings-content">
                    
                    {/* ===== 1. TOP STATS ROW ===== */}
                    <div className="stats-row">
                        <div className="stat-card stat-brown">
                            <div className="stat-icon"><span className="material-symbols-outlined">attach_money</span></div>
                            <div className="stat-value">$0</div>
                            <div className="stat-label">Stock Value</div>
                            <div className="stat-sub">all items</div>
                        </div>
                        <div className="stat-card stat-blue">
                            <div className="stat-icon"><span className="material-symbols-outlined">folder</span></div>
                            <div className="stat-value">0</div>
                            <div className="stat-label">Total Products</div>
                            <div className="stat-sub">active SKUs</div>
                        </div>
                        <div className="stat-card stat-yellow">
                            <div className="stat-icon"><span className="material-symbols-outlined">warning</span></div>
                            <div className="stat-value">0</div>
                            <div className="stat-label">Needs Attention</div>
                            <div className="stat-sub">low or out</div>
                        </div>
                        <div className="stat-card stat-teal">
                            <div className="stat-icon"><span className="material-symbols-outlined">list_alt</span></div>
                            <div className="stat-value">0</div>
                            <div className="stat-label">Open Orders</div>
                            <div className="stat-sub">pending & approved</div>
                        </div>
                    </div>

                    {/* ===== 2. SIDEBAR AS TABS ===== */}
                    <div className="nav-row">
                        <SettingsSidebar active="wasted" />
                    </div>

                    {/* ===== 3. KEYPAD MODAL ===== */}
                    <div className="keypad" id="keypad">
                        <div className="keypad-box">
                            <div className="display" id="display">0</div>
                            <div className="keys">
                                <div className="key">1</div><div className="key">2</div><div className="key">3</div>
                                <div className="key">4</div><div className="key">5</div><div className="key">6</div>
                                <div className="key">7</div><div className="key">8</div><div className="key">9</div>
                                <div className="key">.</div><div className="key">0</div><div className="key del">Del</div>
                            </div>
                            <div className="actions">
                                <button id="ok">OK</button>
                                <button id="cancel">Cancel</button>
                            </div>
                        </div>
                    </div>

                    {/* ===== 4. HEADER (Hidden Visually) ===== */}
                    <div className="settings-header">
                        <div className="header-left">
                            <div className="header-icon"><span className="material-symbols-outlined">delete_sweep</span></div>
                            <div><h1>Record Wasted <small>Daily record on product wasted</small></h1></div>
                        </div>
                        <div className="header-actions">
                            <button className="btn-icon" id="btnRefresh" onClick={() => { window.location.reload(); }}>
                                <span className="material-symbols-outlined">sync</span> Refresh
                            </button>
                            <button className="btn-icon" onClick={() => { window.location.href = '/'; }} title="Home">
                                <span className="material-symbols-outlined">home</span>
                            </button>
                        </div>
                    </div>

                    <div className="api-note" id="apiNote"></div>
                    
                    {/* ===== 5. WASTED RECORD GRID ===== */}
                    <div className="wasted-grid">
                        <section className="list-card">
                            <div className="list-card-header">
                                <h2>Wasted List <span className="count-badge" id="wastedCount">0</span></h2>
                            </div>
                            <div className="list-scroll">
                                <table className="list-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Size</th>
                                            <th className="num">Price</th>
                                            <th className="num">Quantity</th>
                                            <th>Category</th>
                                            <th>Reason</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody id="wastedTableBody"></tbody>
                                </table>
                            </div>
                            <div className="list-footer">
                                <div className="summary-wrap">
                                    <table className="summary-table">
                                        <thead>
                                            <tr>
                                                <th>Category</th>
                                                <th className="num">Products</th>
                                                <th className="num">Qty</th>
                                                <th className="num">Total price</th>
                                            </tr>
                                        </thead>
                                        <tbody id="summaryBody"></tbody>
                                        <tfoot id="summaryFoot"></tfoot>
                                    </table>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button className="btn-primary-sm" id="btnClear" disabled style={{ background: 'transparent', color: 'var(--text-muted)', border: '1px solid var(--border-color)' }}>
                                            <span className="material-symbols-outlined">delete_sweep</span> Clear list
                                        </button>
                                        <button className="btn-primary-sm btn-export" id="btnExport" disabled>
                                            <span className="material-symbols-outlined">download</span> Export Excel
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="list-card">
                            <div className="list-card-header">
                                <h2>Product List <span className="count-badge" id="productCount">0</span></h2>
                                <input type="search" className="list-search" id="productSearch" placeholder="Search product..." inputMode="none" autoComplete="off" />
                            </div>
                            <div className="list-scroll">
                                <table className="list-table">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '36px' }}></th>
                                            <th>Name</th>
                                            <th>Size</th>
                                            <th className="num">Price</th>
                                            <th className="num">Stock</th>
                                            <th>Category</th>
                                        </tr>
                                    </thead>
                                    <tbody id="productListBody"></tbody>
                                </table>
                            </div>
                            <div className="list-footer row">
                                <label className="check-label">
                                    <input type="checkbox" id="selectAll" /> Select all
                                    <span id="selectedInfo" style={{ fontWeight: '500', color: 'var(--text-muted)' }}></span>
                                </label>
                                <button className="btn-primary-sm" id="btnAdd" disabled>
                                    <span className="material-symbols-outlined">add</span> Add
                                </button>
                            </div>
                        </section>
                    </div>
                </main>
            </div>

            {/* ===== SAFE WRAPPER FOR LEGACY SCRIPTS ===== */}
            <div suppressHydrationWarning style={{ display: 'none' }}>
                <LegacyScripts scripts={[
                    '/setting/common.js',
                    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
                    '/setting/keypad.js',
                    '/setting/Wasted/wasted.js',
                ]} />
            </div>
        </>
    );
}