'use client';
import BodyData from '../../components/BodyData';
import LegacyScripts from '../../components/LegacyScripts';
import SettingsSidebar from '../../components/SettingsSidebar';

export default function InventoryReportSettingPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,calendar_month,delete,delete_sweep,download,folder,home,inventory_2,print,receipt_long,settings,sync,warning,attach_money,send,list_alt,image"} />
            <link rel="stylesheet" href="/setting/Inventory_Report/inventory_report.css" />
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <BodyData page="inventory-report" />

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
                        <SettingsSidebar active="inventory-report" />
                    </div>

                    {/* ===== 3. HEADER (Hidden Visually) ===== */}
                    <div className="settings-header">
                        <div className="header-left">
                            <div className="header-icon"><span className="material-symbols-outlined">assessment</span></div>
                            <div><h1>Inventory Report <small>Stock orders by date and order stock invoice</small></h1></div>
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

                    {/* ===== 4. TABS ===== */}
                    <div className="tab-bar">
                        <button className="tab-btn active" data-tab="tab-daily">
                            <span className="material-symbols-outlined">calendar_month</span> Stock Orders
                        </button>
                    </div>

                    {/* ===== 5. STOCK ORDERS TAB: the saved order stock invoices of one date ===== */}
                    <div className="tab-content active" id="tab-daily">
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">calendar_month</span> Select Date</h2>
                            </div>
                            <div className="color-picker-custom">
                                <label htmlFor="reportDate">Order Date:</label>
                                <button type="button" className="btn btn-outline btn-sm" id="btnPrevDay" title="Previous day">&lsaquo;</button>
                                <input type="date" className="form-control" id="reportDate" />
                                <button type="button" className="btn btn-outline btn-sm" id="btnNextDay" title="Next day">&rsaquo;</button>
                                <button type="button" className="btn btn-outline btn-sm" id="btnToday">Today</button>
                                <button type="button" className="btn btn-primary btn-sm" id="btnGenerateReport">
                                    <span className="material-symbols-outlined">sync</span> Show Orders
                                </button>
                                <button type="button" className="btn btn-outline btn-sm" id="btnPrintReport">
                                    <span className="material-symbols-outlined">print</span> Print
                                </button>
                                <button type="button" className="btn btn-outline btn-sm" id="btnExportReport">
                                    <span className="material-symbols-outlined">download</span> CSV
                                </button>
                            </div>
                        </div>
                        <div className="settings-card print-area" id="reportArea">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">receipt_long</span> <span id="reportTitle">Stock Orders</span></h2>
                            </div>
                            <p className="orders-summary" id="ordersSummary"></p>
                            <div id="ordersList"></div>
                        </div>
                    </div>

                    {/* ===== 6. INVOICE TAB ===== */}
                    <div className="tab-content" id="tab-invoice">
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">receipt_long</span> New Order Invoice</h2>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="supplierName">Supplier</label>
                                    <input type="text" className="form-control" id="supplierName" placeholder="Supplier name" />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="supplierContact">Phone / Address (optional)</label>
                                    <input type="text" className="form-control" id="supplierContact" placeholder="Contact details" />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label htmlFor="invoiceDate">Invoice Date</label>
                                    <input type="date" className="form-control" id="invoiceDate" />
                                </div>
                                <div className="form-group">
                                    <label htmlFor="invoiceNote">Note (optional)</label>
                                    <input type="text" className="form-control" id="invoiceNote" placeholder="Delivery instructions..." />
                                </div>
                            </div>
                            <div className="table-wrap">
                                <table className="report-table">
                                    <thead>
                                        <tr>
                                            <th>Product</th>
                                            <th className="num">In Stock</th>
                                            <th className="num">Order Qty</th>
                                            <th className="num">Unit Cost</th>
                                            <th className="num">Total</th>
                                            <th></th>
                                        </tr>
                                    </thead>
                                    <tbody id="orderBody"></tbody>
                                    <tfoot>
                                        <tr>
                                            <td colSpan={4} className="num"><strong>Grand Total</strong></td>
                                            <td className="num"><strong id="orderTotal">$0.00</strong></td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                            <div className="btn-group">
                                <button className="btn btn-outline" id="btnAddRow">
                                    <span className="material-symbols-outlined">add</span> Add Item
                                </button>
                                <button className="btn btn-outline" id="btnAddLow">
                                    <span className="material-symbols-outlined">warning</span> Add Low Stock Items
                                </button>
                                <button className="btn btn-primary" id="btnMakeInvoice">
                                    <span className="material-symbols-outlined">receipt_long</span> Generate Invoice
                                </button>
                            </div>
                        </div>
                        <div className="settings-card print-area" id="invoiceArea" style={{ display: 'none' }}>
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">receipt_long</span> Invoice Preview</h2>
                                <div className="header-actions">
                                    <button className="btn btn-outline btn-sm" id="btnExportInvoice">
                                        <span className="material-symbols-outlined">download</span> CSV
                                    </button>
                                    <button className="btn btn-outline btn-sm" id="btnTelegramInvoice">
                                        <span className="material-symbols-outlined">send</span> Telegram
                                    </button>
                                    <button className="btn btn-primary btn-sm" id="btnPrintInvoice">
                                        <span className="material-symbols-outlined">print</span> Print
                                    </button>
                                </div>
                            </div>
                            <div className="invoice-sheet" id="invoiceSheet"></div>
                        </div>
                    </div>
                </main>
            </div>
            
            <div className="toast" id="toast"></div>

            {/* ===== SAFE WRAPPER FOR LEGACY SCRIPTS ===== */}
            <div suppressHydrationWarning style={{ display: 'none' }}>
                <LegacyScripts scripts={[
                    '/setting/common.js',
                    '/setting/Inventory_Report/inventory_report.js',
                ]} />
            </div>
        </>
    );
}