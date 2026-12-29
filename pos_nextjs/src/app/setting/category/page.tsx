'use client';
import BodyData from '../../components/BodyData';
import LegacyScripts from '../../components/LegacyScripts';
import SettingsSidebar from '../../components/SettingsSidebar';

export default function CategoriesSettingPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,clear,delete,delete_sweep,folder,home,image,inventory_2,list_alt,settings,sync,warning,attach_money"} />
            <link rel="stylesheet" href="/setting/category/category.css" />
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <BodyData page="categories" />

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

                    {/* ===== 2. SIDEBAR (Moved inside to sit as tabs) ===== */}
                    <SettingsSidebar active="category" />

                    {/* ===== 3. ORIGINAL HEADER (Hidden) ===== */}
                    <div className="settings-header">
                        <div className="header-left">
                            <div className="header-icon"><span className="material-symbols-outlined">folder</span></div>
                            <div><h1>Category <small>Organize your products</small></h1></div>
                        </div>
                    </div>

                    {/* ===== 4. FORM & TABLE ===== */}
                    <div className="tab-content active" id="tab-categories">
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">add</span> Manage Categories</h2>
                            </div>
                            <form id="addCategoryForm">
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Category Name <span className="required">*</span></label>
                                        <input type="text" className="form-control" id="categoryName" placeholder="e.g., Cold Drink" required />
                                    </div>
                                </div>
                                <div className="btn-group">
                                    <button type="submit" className="btn btn-primary">
                                        <span className="material-symbols-outlined">add</span> Add Category
                                    </button>
                                </div>
                            </form>
                        </div>
                        
                        <div className="settings-card list-card-transformed">
                            <div className="card-header">
                                <h2>Category List <span className="badge" id="categoryCount">0</span></h2>
                                <div className="search-box">
                                    <input type="text" className="form-control" id="categorySearch" placeholder="Search categories..." style={{ width: '250px' }} />
                                </div>
                            </div>
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Icon</th>
                                            <th>Name</th>
                                            <th>Products</th>
                                            <th>Status</th>
                                            <th style={{ textAlign: 'center' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody id="categoryTableBody"></tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
            
            <div className="modal-overlay" id="deleteConfirmModal">
                <div className="modal-box">
                    <h3><span className="material-symbols-outlined">delete</span> Delete Category</h3>
                    <p id="deleteConfirmMessage">Are you sure you want to delete this category?</p>
                    <div className="btn-group">
                        <button type="button" className="btn btn-outline" onClick={() => { (window as any).cancelDeleteCategory(); }}>Cancel</button>
                        <button type="button" className="btn-danger" onClick={() => { (window as any).confirmDeleteCategory(); }}>
                            <span className="material-symbols-outlined">delete</span> Delete
                        </button>
                    </div>
                </div>
            </div>
            <div className="toast" id="toast"></div>

            <div suppressHydrationWarning style={{ display: 'none' }}>
                <LegacyScripts scripts={['/setting/common.js', '/setting/script.js']} />
            </div>
        </>
    );
}