/* ============================================================
   Wasted Record page
   - Right list : products fetched from the database
   - Left list  : products chosen for the wasted record
   ============================================================ */

// The API address and the store database come from common.js (POS.api / POS.db).
// ----------------------------------------------------------------------------
const DRAFT_KEY = 'wasted_draft_' + POS.db();   // the unsaved list survives a refresh / accidental close

let products = [];   // all products from DB (normalized)
let wasted = [];     // rows in the left list
const selected = new Set(); // ids ticked in the right list

const $ = (id) => document.getElementById(id);
const money = (n) => '$' + Number(n || 0).toFixed(2);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Map whatever column names the API returns to one shape */
function normalize(p, i) {
    return {
        id: p.product_id ?? p.id ?? i,
        name: p.product_name ?? p.name ?? '',
        size: p.size ?? p.product_size ?? '',
        price: Number(p.product_price ?? p.price ?? 0),
        stock: Number(p.product_amount ?? p.quantity ?? p.stock ?? 0),
        category: p.category_name ?? p.category ?? 'Uncategorized'
    };
}

/* ------------------------------ DATA ------------------------------ */
async function loadProducts() {
    const note = $('apiNote');
    note.style.display = 'none';
    try {
        const data = await POS.api('/api/products');
        const rows = Array.isArray(data) ? data : (data.products || data.data || []);
        products = rows.map(normalize);
    } catch (err) {
        console.error('Load products failed:', err);
        products = [];
        note.textContent = 'Could not load products: ' + err.message;
        note.style.display = 'block';
    }
    renderProducts();
}

/* ------------------------- RIGHT LIST (DB) ------------------------- */
function renderProducts() {
    const q = $('productSearch').value.trim().toLowerCase();
    const addedIds = new Set(wasted.map((w) => w.id));
    const list = products.filter((p) =>
        !q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q));

    $('productCount').textContent = products.length;

    $('productListBody').innerHTML = list.length ? list.map((p) => {
        const added = addedIds.has(p.id);
        return `<tr class="${added ? 'is-added' : ''}">
            <td><input type="checkbox" data-id="${esc(p.id)}"
                ${selected.has(p.id) ? 'checked' : ''} ${added ? 'disabled' : ''}></td>
            <td>${esc(p.name)}</td>
            <td>${esc(p.size)}</td>
            <td class="num">${money(p.price)}</td>
            <td class="num">${p.stock}</td>
            <td>${esc(p.category)}</td>
        </tr>`;
    }).join('') : `<tr class="empty-row"><td colspan="6">No products found</td></tr>`;

    updateFooter();
}

function selectableVisible() {
    const addedIds = new Set(wasted.map((w) => w.id));
    const q = $('productSearch').value.trim().toLowerCase();
    return products.filter((p) => !addedIds.has(p.id) &&
        (!q || p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)));
}

function updateFooter() {
    const vis = selectableVisible();
    const n = [...selected].filter((id) => products.some((p) => p.id === id)).length;
    $('btnAdd').disabled = n === 0;
    $('selectedInfo').textContent = n ? `(${n} selected)` : '';
    $('selectAll').checked = vis.length > 0 && vis.every((p) => selected.has(p.id));
    $('selectAll').indeterminate = n > 0 && !$('selectAll').checked;
}

$('productListBody').addEventListener('change', (e) => {
    if (e.target.type !== 'checkbox') return;
    const p = products.find((x) => String(x.id) === e.target.dataset.id);
    if (!p) return;
    e.target.checked ? selected.add(p.id) : selected.delete(p.id);
    updateFooter();
});

$('selectAll').addEventListener('change', (e) => {
    selectableVisible().forEach((p) => e.target.checked ? selected.add(p.id) : selected.delete(p.id));
    renderProducts();
});

$('productSearch').addEventListener('input', renderProducts);

$('btnAdd').addEventListener('click', () => {
    products.filter((p) => selected.has(p.id) && !wasted.some((w) => w.id === p.id))
        .forEach((p) => wasted.push({ ...p, qty: 1, reason: '' }));
    selected.clear();
    renderProducts();
    renderWasted();
});

/* ------------------------- DRAFT (kept in this browser) ------------------------- */
function saveDraft() {
    try {
        if (wasted.length) localStorage.setItem(DRAFT_KEY, JSON.stringify(wasted));
        else localStorage.removeItem(DRAFT_KEY);
    } catch (e) { /* storage full / blocked: the page still works, just without the draft */ }
}

function loadDraft() {
    try {
        const rows = JSON.parse(localStorage.getItem(DRAFT_KEY) || '[]');
        if (!Array.isArray(rows)) return;
        rows.forEach((r) => {
            if (r && r.name !== undefined) {
                wasted.push({
                    id: r.id, name: String(r.name), size: String(r.size || ''),
                    price: Number(r.price) || 0, stock: Number(r.stock) || 0,
                    category: String(r.category || 'Uncategorized'),
                    qty: Math.max(1, parseInt(r.qty, 10) || 1), reason: String(r.reason || '')
                });
            }
        });
    } catch (e) { /* damaged draft: start empty */ }
}

/* ---------------------------- LEFT LIST ---------------------------- */
function renderWasted() {
    $('wastedCount').textContent = wasted.length;
    $('wastedTableBody').innerHTML = wasted.length ? wasted.map((w, i) => `
        <tr>
            <td>${esc(w.name)}</td>
            <td>${esc(w.size)}</td>
            <td class="num">${money(w.price)}</td>
            <td class="num"><input type="number" class="cell-input qty-input" min="1" step="1"
                data-i="${i}" data-f="qty" value="${w.qty}"></td>
            <td>${esc(w.category)}</td>
            <td><input type="text" class="cell-input" placeholder="Enter reason"
                data-i="${i}" data-f="reason" value="${esc(w.reason)}"></td>
            <td><button class="btn-delete" data-del="${i}" title="Remove">
                <span class="material-symbols-outlined">delete</span></button></td>
        </tr>`).join('')
        : `<tr class="empty-row"><td colspan="7">Select products on the right and press Add</td></tr>`;
    renderSummary();
}

$('wastedTableBody').addEventListener('input', (e) => {
    const i = e.target.dataset.i;
    if (i === undefined) return;
    if (e.target.dataset.f === 'qty') {
        wasted[i].qty = Math.max(1, parseInt(e.target.value, 10) || 1);
        renderSummary(); // don't re-render rows so the input keeps focus
    } else {
        wasted[i].reason = e.target.value;
        saveDraft();
    }
});

$('wastedTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    wasted.splice(Number(btn.dataset.del), 1);
    renderWasted();
    renderProducts(); // re-enable the row in the right list
});

/* ------------------------- FOOTER SUMMARY ------------------------- */
function summarize() {
    const map = {};
    wasted.forEach((w) => {
        const c = (map[w.category] ||= { products: 0, qty: 0, total: 0 });
        c.products += 1;
        c.qty += w.qty;
        c.total += w.qty * w.price;
    });
    return map;
}

function renderSummary() {
    const map = summarize();
    const cats = Object.keys(map).sort();
    $('summaryBody').innerHTML = cats.map((c) => `
        <tr><td>${esc(c)}</td><td class="num">${map[c].products}</td>
        <td class="num">${map[c].qty}</td><td class="num">${money(map[c].total)}</td></tr>`).join('');
    const t = cats.reduce((a, c) => ({
        products: a.products + map[c].products,
        qty: a.qty + map[c].qty,
        total: a.total + map[c].total
    }), { products: 0, qty: 0, total: 0 });
    $('summaryFoot').innerHTML = `<tr><td>Total</td><td class="num">${t.products}</td>
        <td class="num">${t.qty}</td><td class="num">${money(t.total)}</td></tr>`;
    $('btnExport').disabled = wasted.length === 0;
    const clr = $('btnClear'); if (clr) clr.disabled = wasted.length === 0;
    saveDraft();
}

/* ---------------------------- EXPORT ---------------------------- */
$('btnExport').addEventListener('click', () => {
    if (!wasted.length) return;
    if (typeof XLSX === 'undefined') { alert('Excel library failed to load (check internet connection).'); return; }

    const today = new Date().toISOString().slice(0, 10);

    const detail = wasted.map((w) => ({
        Date: today,
        Name: w.name,
        Size: w.size,
        Price: w.price,
        Quantity: w.qty,
        'Total Price': +(w.price * w.qty).toFixed(2),
        Category: w.category,
        Reason: w.reason
    }));

    const map = summarize();
    const summary = Object.keys(map).sort().map((c) => ({
        Category: c,
        Products: map[c].products,
        Quantity: map[c].qty,
        'Total Price': +map[c].total.toFixed(2)
    }));
    summary.push({
        Category: 'TOTAL',
        Products: summary.reduce((a, r) => a + r.Products, 0),
        Quantity: summary.reduce((a, r) => a + r.Quantity, 0),
        'Total Price': +summary.reduce((a, r) => a + r['Total Price'], 0).toFixed(2)
    });

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(detail);
    ws1['!cols'] = [{ wch: 12 }, { wch: 26 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 12 }, { wch: 18 }, { wch: 32 }];
    const ws2 = XLSX.utils.json_to_sheet(summary);
    ws2['!cols'] = [{ wch: 20 }, { wch: 10 }, { wch: 10 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'Wasted Record');
    XLSX.utils.book_append_sheet(wb, ws2, 'Summary by Category');
    XLSX.writeFile(wb, `wasted_record_${today}.xlsx`);
});

/* ---------------------------- CLEAR LIST ---------------------------- */
// two taps instead of a pop-up: first tap arms the button, second tap (within 3 s) clears
let clearTimer = null;
$('btnClear')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    if (!btn.dataset.armed) {
        btn.dataset.armed = '1';
        btn.dataset.label = btn.textContent.trim();
        btn.textContent = 'Tap again to clear';
        clearTimer = setTimeout(disarmClear, 3000);
        return;
    }
    disarmClear();
    wasted.length = 0;
    selected.clear();
    renderWasted();
    renderProducts();
});
function disarmClear() {
    clearTimeout(clearTimer);
    const btn = $('btnClear');
    if (!btn || !btn.dataset.armed) return;
    delete btn.dataset.armed;
    btn.textContent = btn.dataset.label || 'Clear list';
}

/* ----------------------------- INIT ----------------------------- */
$('btnRefresh').addEventListener('click', loadProducts);
loadDraft();
renderWasted();
if (POS.requireStore()) loadProducts();
