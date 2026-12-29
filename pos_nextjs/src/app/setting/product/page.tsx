'use client';
import BodyData from '../../components/BodyData';
import LegacyScripts from '../../components/LegacyScripts';
import SettingsSidebar from '../../components/SettingsSidebar';

export default function ProductsSettingPage() {
    return (
        <>
            {/* Material Symbols icon font — includes 'image' for product images */}
            <link
                rel="stylesheet"
                href={
                    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,clear,delete,delete_sweep,edit,folder,home,image,inventory_2,list_alt,settings,sync,warning,attach_money'
                }
            />
            <link rel="stylesheet" href="/setting/product/product.css" />
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <BodyData page="products" />

            <div className="settings-wrapper">
                <main className="settings-content">

                    {/* ===== 1. STATS ROW ===== */}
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

                    {/* ===== 2. SIDEBAR (sits between stats and form) ===== */}
                    <SettingsSidebar active="product" />

                    {/* ===== 3. ORIGINAL HEADER (Hidden via CSS) ===== */}
                    <div className="settings-header">
                        <div className="header-left">
                            <div className="header-icon"><span className="material-symbols-outlined">inventory_2</span></div>
                            <div><h1>Products <small>Manage your menu items</small></h1></div>
                        </div>
                        <div className="header-actions">
                            <button className="btn-icon" onClick={() => { window.location.reload(); }}><span className="material-symbols-outlined">sync</span> Refresh</button>
                            <button className="btn-icon" onClick={() => { window.location.href = '/'; }} title="Home"><span className="material-symbols-outlined">home</span></button>
                        </div>
                    </div>

                    {/* ===== 4. FORM & TABLE ===== */}
                    <div className="tab-content active" id="tab-products">

                        {/* Add Product Form */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">add</span> Add New Product</h2>
                            </div>
                            <form id="addProductForm">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Product Name <span className="required">*</span></label>
                                        <input type="text" className="form-control" id="productName" placeholder="e.g., Cafe Latte" required />
                                    </div>
                                    <div className="form-group">
                                        <label>Category <span className="required">*</span></label>
                                        <select className="form-control" id="productCategory" required>
                                            <option value="">Select Category</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Size</label>
                                        <select className="form-control" id="productSize">
                                            <option value="Small">Small</option>
                                            <option value="Medium">Medium</option>
                                            <option value="Large">Large</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Price (USD) <span className="required">*</span></label>
                                        <input type="number" className="form-control" id="productPrice" placeholder="0.00" step="0.01" required />
                                    </div>
                                </div>
                                <div className="btn-group">
                                    <button type="submit" className="btn btn-primary"><span className="material-symbols-outlined">add</span> Add Product</button>
                                    <button type="reset" className="btn btn-outline">Clear</button>
                                </div>
                            </form>
                        </div>

                        {/* Product List (Table -> Cards via CSS) */}
                        <div className="settings-card list-card-transformed">
                            <div className="card-header">
                                <h2>Product List <span className="badge" id="productCount">0</span></h2>
                                <div className="search-box">
                                    <input type="text" className="form-control" id="productSearch" placeholder="Search products..." style={{ width: '250px' }} />
                                </div>
                            </div>
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Name</th>
                                            <th>Size</th>
                                            <th>Category</th>
                                            <th>Price</th>
                                            <th style={{ textAlign: 'center' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody id="productTableBody"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {/* ===== DELETE CONFIRMATION MODAL ===== */}
            <div className="modal-overlay" id="deleteConfirmModal">
                <div className="modal-box">
                    <h3><span className="material-symbols-outlined">delete</span> Delete Product</h3>
                    <p id="deleteConfirmMessage">Are you sure you want to delete this product?</p>
                    <div className="btn-group">
                        <button type="button" className="btn btn-outline" onClick={() => { (window as any).cancelDeleteProduct(); }}>Cancel</button>
                        <button type="button" className="btn-danger" onClick={() => { (window as any).confirmDeleteProduct(); }}><span className="material-symbols-outlined">delete</span> Delete</button>
                    </div>
                </div>
            </div>
            <div className="toast" id="toast"></div>

            {/* ===== SAFE WRAPPER FOR LEGACY SCRIPTS ===== */}
            <div suppressHydrationWarning style={{ display: 'none' }}>
                <LegacyScripts scripts={['/setting/common.js', '/setting/script.js', '/setting/keypad.js']} />
            </div>
        </>
    );
}