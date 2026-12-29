'use client';
/* The <aside class="settings-sidebar"> that was copied into every settings .html file
   (product, category, Wasted, inventory, Inventory_Report). Same markup and classes - one copy.
   To add a menu entry, add one line to ITEMS.
   Buttons use window.location.href (full page load) on purpose: the original scripts run once per page load. */

const ITEMS = [
    { key: 'product',          href: '/setting/product',          icon: 'inventory_2',  label: 'Products' },
    { key: 'banners',          href: '/setting/banners',          icon: 'image',        label: 'Banner' },
    { key: 'category',         href: '/setting/category',         icon: 'folder',       label: 'Categories' },
    { key: 'wasted',           href: '/setting/wasted',           icon: 'delete_sweep', label: 'Wasted Record' },
    { key: 'inventory',        href: '/setting/inventory',        icon: 'inventory_2',  label: 'Inventory' },
    { key: 'inventory-report', href: '/setting/inventory-report', icon: 'assessment',   label: 'Inventory Report' },
];

export default function SettingsSidebar({ active }: { active: string }) {
    return (
        <aside className="settings-sidebar" id="settingsSidebar">
            <div className="sidebar-brand">
                <h2>
                    <span className="logo-icon">
                        <span className="material-symbols-outlined">settings</span>
                    </span>
                    {" "}Settings
                </h2>
                <p>Manage your POS system</p>
            </div>

            <div className="nav-section">
                <div className="nav-label">Menu</div>

                {ITEMS.map((it) => (
                    <button
                        key={it.key}
                        className={'nav-item' + (it.key === active ? ' active' : '')}
                        onClick={() => { window.location.href = it.href; }}
                    >
                        <span className="icon material-symbols-outlined">{it.icon}</span>{" "}
                        <span className="nav-text">{it.label}</span>
                    </button>
                ))}
            </div>

            <div className="sidebar-footer">
                <button className="btn-back" onClick={() => { window.location.href = '/dine-in'; }}>
                    <span className="material-symbols-outlined">arrow_back</span>
                    {" "}Back
                </button>
            </div>
        </aside>
    );
}
