'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import BodyData from '../../components/BodyData';
import SettingsSidebar from '../../components/SettingsSidebar';

/* A banner saved on the server (src/app/banner-store). The customer screen shows the active ones. */
interface Banner { id: string; name: string; index: number; active: boolean }

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function BannersSettingPage() {
    const [db, setDb] = useState('');          /* the store of this login: every store has its own banners */
    const [banners, setBanners] = useState<Banner[]>([]);
    const [file, setFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [indexValue, setIndexValue] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Banner | null>(null);
    const [toast, setToast] = useState<{ msg: string; error: boolean } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    const showToast = (msg: string, error = false) => {
        setToast({ msg, error });
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 3000);
    };

    const q = '?db=' + encodeURIComponent(db);

    const load = useCallback(async (store: string) => {
        try {
            const r = await fetch('/banner-store?db=' + encodeURIComponent(store), { cache: 'no-store' });
            const d = await r.json();
            setBanners(Array.isArray(d.banners) ? d.banners : []);
        } catch {
            showToast('Cannot load banners. Is the POS server running?', true);
        }
    }, []);

    /* same manager-approval rule as the other settings pages (see public/setting/common.js) */
    useEffect(() => {
        try {
            const t = parseInt(sessionStorage.getItem('manager_ok_until') || '', 10);
            if (!(isFinite(t) && t > Date.now())) { window.location.replace('/dine-in'); return; }
            sessionStorage.setItem('manager_ok_until', String(Date.now() + 30 * 60000));
        } catch { /* storage blocked: let the page open */ }
        const store = localStorage.getItem('store_db') || '';
        if (!store) {
            showToast('No store selected - please log in first.', true);
            setTimeout(() => { window.location.href = '/login'; }, 1500);
            return;
        }
        setDb(store);
        load(store);
    }, [load]);

    const handleFile = (f: File | undefined) => {
        if (!f) return;
        if (!TYPES.includes(f.type)) { showToast('Only PNG, JPG, WEBP or GIF images are allowed.', true); return; }
        if (f.size > MAX_BYTES) { showToast('Image is too big (max 5 MB).', true); return; }
        setFile(f);
        const reader = new FileReader();
        reader.onloadend = () => setImagePreview(reader.result as string);
        reader.readAsDataURL(f);
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => handleFile(e.target.files?.[0]);

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f && fileInputRef.current) {
            const dt = new DataTransfer();
            dt.items.add(f);
            fileInputRef.current.files = dt.files;       /* so the form's "required" check sees it */
        }
        handleFile(f);
    };
    const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => { e.preventDefault(); setIsDragging(false); };

    const handleClear = () => {
        setFile(null);
        setImagePreview(null);
        setIndexValue('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file || saving || !db) return;
        setSaving(true);
        try {
            const fd = new FormData();
            fd.append('file', file);
            fd.append('index', indexValue);
            const r = await fetch('/banner-store' + q, { method: 'POST', body: fd });
            const d = await r.json().catch(() => null);
            if (!r.ok) throw new Error((d && d.error) || 'Upload failed (' + r.status + ')');
            showToast('Banner added for this store.');
            handleClear();
            await load(db);
        } catch (err) {
            showToast(err instanceof Error ? err.message : 'Upload failed.', true);
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (b: Banner) => {
        try {
            const r = await fetch('/banner-store/' + b.id + q, {
                method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ active: !b.active }),
            });
            if (!r.ok) throw new Error();
            showToast(b.active ? 'Banner hidden from the customer screen.' : 'Banner is shown on the customer screen.');
            await load(db);
        } catch { showToast('Could not update the banner.', true); }
    };

    const confirmDelete = async () => {
        const b = deleteTarget;
        if (!b) return;
        setDeleteTarget(null);
        try {
            const r = await fetch('/banner-store/' + b.id + q, { method: 'DELETE' });
            if (!r.ok) throw new Error();
            showToast('Banner deleted.');
            await load(db);
        } catch { showToast('Could not delete the banner.', true); }
    };

    const fileName = file?.name ?? null;

    return (
        <>
            <link
                rel="stylesheet"
                href={
                    'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=add,arrow_back,assessment,attach_money,clear,delete,delete_sweep,edit,folder,home,image,inventory_2,list_alt,search,settings,sync,upload,visibility,visibility_off,warning'
                }
            />
            {/* Load SettingStyle.css FIRST, then banners.css LAST so it wins */}
            <link rel="stylesheet" href="/setting/SettingStyle.css" />
            <link rel="stylesheet" href="/setting/banners/banners.css" />
            <BodyData page="banners" />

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
                    <SettingsSidebar active="banners" />

                    {/* ===== 3. FORM & LIST ===== */}
                    <div className="tab-content active" id="tab-banners">

                        {/* Add Banner Form — only Upload Image + Display Index */}
                        <div className="settings-card">
                            <div className="card-header">
                                <h2><span className="material-symbols-outlined">image</span> Add New Banner</h2>
                            </div>
                            <form id="addBannerForm" onSubmit={handleSubmit}>
                                <div className="form-row">
                                    {/* Upload Image (custom drop zone) */}
                                    <div className="form-group">
                                        <label>Upload Image <span className="required">*</span></label>
                                        <div className="file-upload-wrapper">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                id="bannerImage"
                                                accept="image/*"
                                                onChange={handleImageChange}
                                                required
                                            />
                                            <label
                                                htmlFor="bannerImage"
                                                className={`file-upload-zone ${fileName ? 'has-file' : ''} ${isDragging ? 'drag-over' : ''}`}
                                                onDrop={handleDrop}
                                                onDragOver={handleDragOver}
                                                onDragLeave={handleDragLeave}
                                            >
                                                {fileName ? (
                                                    <>
                                                        <div className="file-upload-icon">
                                                            <span className="material-symbols-outlined">image</span>
                                                        </div>
                                                        <div className="file-upload-info">
                                                            <span className="file-upload-filename">{fileName}</span>
                                                            <span className="file-upload-hint">Click to change • {imagePreview ? 'preview below' : ''}</span>
                                                        </div>
                                                        <span className="file-upload-change">Change</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <div className="file-upload-icon">
                                                            <span className="material-symbols-outlined">upload</span>
                                                        </div>
                                                        <div className="file-upload-button">
                                                            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
                                                            Choose Image
                                                        </div>
                                                        <span className="file-upload-hint">or drag &amp; drop here • PNG, JPG, WEBP, GIF up to 5MB</span>
                                                    </>
                                                )}
                                            </label>
                                        </div>
                                    </div>

                                    {/* Display Index (Order) */}
                                    <div className="form-group">
                                        <label>Display Index (Order) <span className="required">*</span></label>
                                        <input
                                            type="number"
                                            className="form-control"
                                            id="bannerIndex"
                                            placeholder="1"
                                            min="1"
                                            value={indexValue}
                                            onChange={(e) => setIndexValue(e.target.value)}
                                            required
                                        />
                                    </div>
                                </div>

                                {/* Image Preview (shown after a file is selected) */}
                                {imagePreview && (
                                    <div className="image-preview-container">
                                        <p>Preview:</p>
                                        <img src={imagePreview} alt="Banner Preview" className="image-preview" />
                                    </div>
                                )}

                                <div className="btn-group">
                                    <button type="submit" className="btn btn-primary" disabled={saving}>
                                        <span className="material-symbols-outlined">add</span> {saving ? 'Uploading…' : 'Add Banner'}
                                    </button>
                                    <button type="button" className="btn btn-outline" onClick={handleClear}>
                                        Clear
                                    </button>
                                </div>
                            </form>
                        </div>

                        {/* Banner List (no search box — just title + count badge) */}
                        <div className="settings-card list-card-transformed">
                            <div className="card-header">
                                <h2>Banner List <small style={{ opacity: .6, fontWeight: 400 }}>({db || '…'})</small> <span className="badge" id="bannerCount">{banners.length}</span></h2>
                            </div>
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>#</th>
                                            <th>Preview</th>
                                            <th>Name</th>
                                            <th>Index</th>
                                            <th>Status</th>
                                            <th style={{ textAlign: 'center' }}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody id="bannerTableBody">
                                        {banners.map((b, i) => (
                                            <tr key={b.id}>
                                                <td>{i + 1}</td>
                                                <td><img src={'/banner-store/' + b.id + q} alt={b.name} /></td>
                                                <td>{b.name}</td>
                                                <td>Index: {b.index}</td>
                                                <td style={b.active ? undefined : { background: 'rgba(148,163,184,.15)', color: '#94a3b8', borderColor: 'rgba(148,163,184,.35)' }}>
                                                    {b.active ? 'Active' : 'Hidden'}
                                                </td>
                                                <td>
                                                    <button type="button" onClick={() => toggleActive(b)}>
                                                        <span className="material-symbols-outlined">{b.active ? 'visibility_off' : 'visibility'}</span> {b.active ? 'Hide' : 'Show'}
                                                    </button>
                                                    <button type="button" onClick={() => setDeleteTarget(b)}>
                                                        <span className="material-symbols-outlined">delete</span> Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {banners.length === 0 && <p style={{ opacity: .6, padding: '8px 4px' }}>No banners yet. Upload one above - until then the customer screen shows a welcome page.</p>}
                            </div>
                        </div>
                    </div>
                </main>
            </div>

            {/* ===== DELETE CONFIRMATION MODAL ===== */}
            <div className="modal-overlay" id="deleteConfirmModal" style={{ display: deleteTarget ? 'flex' : 'none' }}>
                <div className="modal-box">
                    <h3><span className="material-symbols-outlined">delete</span> Delete Banner</h3>
                    <p id="deleteConfirmMessage">Are you sure you want to delete &quot;{deleteTarget?.name}&quot;?</p>
                    <div className="btn-group">
                        <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)}>Cancel</button>
                        <button type="button" className="btn-danger" onClick={confirmDelete}>
                            <span className="material-symbols-outlined">delete</span> Delete
                        </button>
                    </div>
                </div>
            </div>
            <div className={'toast' + (toast ? ' show' : '')} id="toast" style={toast?.error ? { borderLeftColor: '#d94b4b' } : undefined}>{toast?.msg}</div>
        </>
    );
}
