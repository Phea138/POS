'use client';
import BodyData from '../../components/BodyData';
import LegacyScripts from '../../components/LegacyScripts';
import SettingsSidebar from '../../components/SettingsSidebar';

export default function InventorySettingPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,clear,delete,delete_sweep,folder,home,inventory_2,list_alt,settings,sync,warning,attach_money,image"} />
            <link rel="stylesheet" href="/setting/inventory/inventory.css" />
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <BodyData page="inventory" />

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
                        <SettingsSidebar active="inventory" />
                    </div>

                    {/* ===== 3. HEADER (Hidden Visually) ===== */}
                    <div className="settings-header">
                        <div className="header-left">
                            <div className="header-icon"><span className="material-symbols-outlined">inventory_2</span></div>
                            <div><h1>Inventory <small>Track your stock levels</small></h1></div>
                        </div>
                        <div className="header-actions">
                            <button className="btn-icon" onClick={() => { window.location.reload(); }}>
                                <span className="material-symbols-outlined">sync</span> Refresh
                            </button>
                            <button className="btn-icon" onClick={() => { window.location.href = '/'; }} title="Home">
                                <span className="material-symbols-outlined">home</span>
                            </button>
                        </div>
                    </div>

                    {/* ===== 4. INVENTORY CONTENT ===== */}
                    <div className="tab-content active" id="tab-inventory">
                        {/* ---- LIST 1: saved stock (read only) ---- */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">inventory_2</span> Current Stock</h2>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>
                                The saved stock. This list only changes after you press Save in the Update Stock list below.
                            </p>

                            <div className="form-row" style={{ marginBottom: '16px' }}>
                                <div className="form-group">
                                    <label htmlFor="stockFilter">Show</label>
                                    <select className="form-control" id="stockFilter" defaultValue="all">
                                        <option value="all">All items</option>
                                        <option value="expired">Expired</option>
                                        <option value="near">Nearly expire</option>
                                        <option value="low">Low stock</option>
                                        <option value="over">Over stock</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Search</label>
                                    <input type="text" className="form-control" id="inventorySearch" placeholder="Search items..." />
                                </div>
                            </div>

                            <div className="form-group" style={{ maxWidth: '260px', marginBottom: '12px' }}>
                                <label htmlFor="lowStockThreshold">Low stock when stock is at or below</label>
                                <input type="number" className="form-control" id="lowStockThreshold" min="0" step="1" inputMode="numeric" />
                            </div>

                            <div className="form-row" style={{ marginBottom: '12px' }}>
                                <div className="form-group">
                                    <label htmlFor="nearExpireDays">Nearly expire when it expires within (days)</label>
                                    <input type="number" className="form-control" id="nearExpireDays" min="0" step="1" inputMode="numeric" />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="overStockLevel">Over stock when stock is above</label>
                                    <input type="number" className="form-control" id="overStockLevel" min="0" step="any" inputMode="decimal" />
                                </div>
                            </div>

                            <p id="inventorySummary" style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 12px' }}></p>
                            <div id="inventoryList"></div>
                        </div>

                        {/* ---- LIST 2: editable list, saved with the Save button ---- */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">inventory_2</span> Update Stock</h2>
                                <button type="button" className="btn btn-primary" id="openAddStock">
                                    <span className="material-symbols-outlined">add</span> Add Stock Item
                                </button>
                            </div>
                            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px' }}>
                                Change the stock here (pencil button, or Add Stock Item). Nothing is saved until you press Save. Then the Current Stock list above is updated.
                            </p>

                            <div className="form-group" style={{ maxWidth: '320px', marginBottom: '12px' }}>
                                <label htmlFor="editSearch">Search</label>
                                <input type="text" className="form-control" id="editSearch" placeholder="Search item to edit..." />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', margin: '0 0 12px' }}>
                                <span id="pendingInfo" style={{ color: 'var(--text-muted)', fontSize: '13px', flex: 1, minWidth: '160px' }}>No unsaved changes</span>
                                <button type="button" className="btn btn-outline" id="discardChanges" disabled>Discard</button>
                                <button type="button" className="btn btn-primary" id="submitChanges" disabled>Save</button>
                            </div>

                            <div id="editList"></div>
                        </div>
                    </div>
                </main>
            </div>

            {/* ===== 5. STOCK UPDATE MODAL ===== */}
            <div className="modal-overlay" id="stockModal">
                <div className="modal-box">
                    <h3><span className="material-symbols-outlined">inventory_2</span> Update Stock</h3>
                    <p id="stockProductName" style={{ fontWeight: '600', marginBottom: '12px' }}></p>
                    
                    <div id="stockModeToggle" style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                        <button type="button" className="btn btn-primary" data-mode="add" style={{ flex: 1 }}>Add stock</button>
                        <button type="button" className="btn btn-outline" data-mode="set" style={{ flex: 1 }}>Set count</button>
                    </div>
                    
                    <div className="form-group">
                        <label id="stockAmountLabel">Amount to Add</label>
                        <input type="text" className="form-control" id="stockAmount" placeholder="0" readOnly />
                    </div>
                    
                    <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '6px 0 16px' }}>
                        Current amount: <span id="stockCurrent">0</span> → New amount: <span id="stockNewTotal">0</span>
                    </p>
                    
                    <div className="kb-row">
                        <div className="key key-num" data-key="1">1</div>
                        <div className="key key-num" data-key="2">2</div>
                        <div className="key key-num" data-key="3">3</div>
                        <div className="key key-num" data-key="4">4</div>
                        <div className="key key-num" data-key="5">5</div>
                        <div className="key key-num" data-key="6">6</div>
                        <div className="key key-num" data-key="7">7</div>
                        <div className="key key-num" data-key="8">8</div>
                        <div className="key key-num" data-key="9">9</div>
                        <div className="key key-num" data-key="0">0</div>
                        <div className="key key-num" data-key=".">.</div>
                        <div className="key key-backspace">⌫ Back</div>
                    </div>
                    
                    <div className="kb-row">
                        <div className="key key-cancel">✕ Cancel</div>
                        <div className="key key-ok">OK — Update Stock</div>
                    </div>
                </div>
            </div>
            
            {/* ===== 6. ADD STOCK ITEM MODAL ===== */}
            <div className="modal-overlay" id="addStockModal">
                <div className="modal-box">
                    <h3><span className="material-symbols-outlined">add</span> Add Stock Item</h3>

                    <div id="addModeToggle" style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                        <button type="button" className="btn btn-primary" data-addmode="new" style={{ flex: 1 }}>Add new item</button>
                        <button type="button" className="btn btn-outline" data-addmode="update" style={{ flex: 1 }}>Update existing</button>
                    </div>

                    <div className="form-group">
                        <label htmlFor="addName">Item name</label>
                        <input type="text" className="form-control" id="addName" list="addNameList" maxLength={250} placeholder="e.g. Coffee beans" autoComplete="off" />
                        <datalist id="addNameList"></datalist>
                    </div>
                    <div className="form-group">
                        <label htmlFor="addSize">Size</label>
                        <input type="text" className="form-control" id="addSize" list="addSizeList" maxLength={30} placeholder="e.g. 1kg" autoComplete="off" />
                        <datalist id="addSizeList"></datalist>
                    </div>
                    <div className="form-group">
                        <label htmlFor="addQty" id="addQtyLabel">Qty</label>
                        <input type="number" className="form-control" id="addQty" min="0" step="any" inputMode="decimal" placeholder="0" />
                    </div>
                    <div className="form-group">
                        <label htmlFor="addExp">Expire date</label>
                        <input type="date" className="form-control" id="addExp" />
                    </div>

                    <p id="addHint" style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '6px 0 16px', minHeight: '18px' }}></p>

                    <div className="kb-row">
                        <div className="key key-cancel" id="addCancel">✕ Cancel</div>
                        <div className="key key-ok" id="addSave">Save Item</div>
                    </div>
                </div>
            </div>

            <div className="toast" id="toast"></div>

            {/* ===== SAFE WRAPPER FOR LEGACY SCRIPTS ===== */}
            <div suppressHydrationWarning style={{ display: 'none' }}>
                <LegacyScripts scripts={[
                    '/setting/common.js',
                    '/setting/script.js',
                    '/setting/inventory/inventory.js',
                ]} />
            </div>
        </>
    );
}