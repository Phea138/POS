/* ============================================================
   Inventory page
   - Stock list (table `stock`: name, size, qty, exp_date) with search
   - Two lists:
       1. "Current Stock" (#inventoryList)  - the SAVED stock from the database, read only
       2. "Update Stock"  (#editList)       - the list the user edits (pencil button / Add Stock Item)
     Edits are NOT saved one by one. They stay pending in the second list and are saved together when the
     user presses "Save" (one request, one database transaction: everything is saved or nothing is).
     After a successful save the data is reloaded, so the first list shows the new stock.
   - "Update Stock" modal with the on-screen keypad:
       Add stock  -> adds the typed amount to the current stock (done in ONE SQL statement on the
                     server, so two tablets adding at the same time never overwrite each other)
       Set count  -> replaces the stock with the typed number (stock-take / correction)
   - Low-stock threshold is set here and shared with the Inventory Report page
   Needs common.js (POS.*) and script.js (showToast) loaded before it.
   ============================================================ */

let allInventory = [];        // rows as they are in the database
let viewRows = [];            // allInventory + the pending (not yet saved) changes = the Update Stock list
let pendingOps = [];          // [{type:"add",id,amount} | {type:"set",id,qty} | {type:"new",tempId,name,size,qty,exp_date}]
let tempCounter = 0;
let submitting = false;
let stockTargetId = null;
let stockAmountValue = "";
let stockMode = "add";        // "add" | "set"
let stockSaving = false;      // blocks a double tap on OK

const MAX_KEYPAD_CHARS = 8;

function getStock(p) {
    const v = p.qty;
    return v === undefined || v === null ? 0 : Number(v);
}

/* qty is decimal(10,3): show 2 not 2.000, and 1.5 not 1.500 */
function formatStockDisplay(stock) {
    return stock > 0 ? String(parseFloat(stock.toFixed(3))) : "None";
}

function round3(n) {
    return Math.round(n * 1000) / 1000;
}

/* whole days from today until the expire date (negative = already expired); null if no date */
function daysLeft(dateStr) {
    if (!dateStr) return null;
    const [y, m, d] = String(dateStr).split("-").map(Number);
    if (!y || !m || !d) return null;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}

function isExpired(dateStr) {
    const d = daysLeft(dateStr);
    return d !== null && d < 0;
}

/* "nearly expire" = not expired yet, but expires within the chosen number of days */
function isNearExpiry(dateStr) {
    const d = daysLeft(dateStr);
    return d !== null && d >= 0 && d <= nearDays();
}

/* over-stock level and nearly-expire days are saved per store in this browser */
function settingKey(name) {
    let db = "";
    try { db = localStorage.getItem("store_db") || ""; } catch (e) {}
    return `inv_${name}_${db}`;
}
function readSetting(name, fallback) {
    try {
        const v = parseFloat(localStorage.getItem(settingKey(name)));
        return isFinite(v) && v >= 0 ? v : fallback;
    } catch (e) { return fallback; }
}
function saveSetting(name, value) {
    try { localStorage.setItem(settingKey(name), String(value)); } catch (e) {}
}
function overLimit() { return readSetting("over", 100); }
function nearDays()  { return readSetting("near", 7); }

/* out of stock / low stock / in stock, from the threshold saved for this store */
function stockStatus(stock) {
    if (stock <= 0) return { key: "out", label: "Out of Stock", color: "#ef4444", bg: "rgba(239,68,68,0.14)" };
    if (stock <= POS.lowStock()) return { key: "low", label: "Low Stock", color: "#f59e0b", bg: "rgba(245,158,11,0.14)" };
    if (stock > overLimit()) return { key: "over", label: "Over Stock", color: "#60a5fa", bg: "rgba(96,165,250,0.14)" };
    return { key: "ok", label: "In Stock", color: "#16a34a", bg: "" };
}

/* ------------------------- pending (unsaved) changes ------------------------- */
function compareRows(a, b) {
    const t = (x, y) => String(x || "").localeCompare(String(y || ""), undefined, { sensitivity: "base" });
    return t(a.name, b.name) || t(a.size, b.size) ||
        ((a.exp_date ? 0 : 1) - (b.exp_date ? 0 : 1)) || t(a.exp_date, b.exp_date);
}

/* the list the user sees = database rows with every pending change applied */
function rebuildView() {
    const rows = allInventory.map(p => ({ ...p, _changed: false }));
    const byId = new Map(rows.map(r => [String(r.id), r]));

    pendingOps.forEach(op => {
        if (op.type === "new") {
            const r = { id: op.tempId, name: op.name, size: op.size, qty: op.qty, exp_date: op.exp_date, _changed: true, _isNew: true };
            rows.push(r);
            byId.set(String(op.tempId), r);
            return;
        }
        const r = byId.get(String(op.id));
        if (!r) return;
        r._changed = true;
        r.qty = op.type === "add" ? round3(Math.max(getStock(r) + op.amount, 0)) : op.qty;
    });

    rows.sort(compareRows);
    viewRows = rows;
    refreshSubmitBar();
    renderEditList();
}

function refreshSubmitBar() {
    const count = viewRows.filter(r => r._changed).length;
    const submit = document.getElementById("submitChanges");
    const discard = document.getElementById("discardChanges");
    const info = document.getElementById("pendingInfo");
    if (submit) {
        submit.disabled = count === 0 || submitting;
        submit.style.opacity = submit.disabled ? "0.5" : "1";
        submit.textContent = submitting ? "Saving..." : count ? `Save (${count})` : "Save";
    }
    if (discard) {
        discard.disabled = count === 0 || submitting;
        discard.style.opacity = discard.disabled ? "0.5" : "1";
    }
    if (info) info.textContent = count ? `${count} item${count === 1 ? "" : "s"} changed - not saved yet` : "No unsaved changes";
}

/* put one change in the queue. Edits of an item that is still only pending are folded into its "new" entry. */
function stageChange(id, mode, amount) {
    const pendingNew = pendingOps.find(o => o.type === "new" && String(o.tempId) === String(id));
    if (pendingNew) {
        pendingNew.qty = mode === "add" ? round3(pendingNew.qty + amount) : amount;
    } else {
        pendingOps.push(mode === "add" ? { type: "add", id, amount } : { type: "set", id, qty: amount });
    }
    rebuildView();
}

function undoRow(id) {
    pendingOps = pendingOps.filter(o => String(o.type === "new" ? o.tempId : o.id) !== String(id));
    rebuildView();
}

function discardAllChanges() {
    if (!pendingOps.length || submitting) return;
    if (!confirm("Discard all unsaved changes?")) return;
    pendingOps = [];
    rebuildView();
    showToast("Changes discarded.", "success");
}

async function submitChanges() {
    if (!pendingOps.length || submitting) return;

    const changes = pendingOps.map(o =>
        o.type === "new" ? { type: "new", name: o.name, size: o.size, qty: o.qty, exp_date: o.exp_date || null } : o);

    submitting = true;
    refreshSubmitBar();
    try {
        const result = await POS.api("/api/stock/submit", POS.json("POST", { changes }));
        pendingOps = [];
        showToast(`Saved ${result.saved} change${result.saved === 1 ? "" : "s"}. Current Stock updated.`, "success");
        await loadInventory();
    } catch (err) {
        // nothing was saved (the server rolls everything back), so the pending changes stay on screen
        console.error("Error submitting stock changes:", err);
        showToast(err.message || "Could not save the changes.", "error");
    } finally {
        submitting = false;
        refreshSubmitBar();
    }
}

document.getElementById("submitChanges")?.addEventListener("click", submitChanges);
document.getElementById("discardChanges")?.addEventListener("click", discardAllChanges);
window.addEventListener("beforeunload", (e) => {
    if (pendingOps.length) { e.preventDefault(); e.returnValue = ""; }
});

/* ---------------------------- load + render ---------------------------- */
async function loadInventory() {
    const list = document.getElementById("inventoryList");
    if (!list) return;

    list.innerHTML = `<p style="color:var(--gray-500);">Loading...</p>`;

    try {
        const items = await POS.api("/api/stock");
        allInventory = Array.isArray(items) ? items : [];
        rebuildView();
        applyFilters();
    } catch (err) {
        console.error("Error loading inventory:", err);
        list.innerHTML = `<p style="color:var(--gray-500);">Error loading inventory: ${POS.escapeHtml(err.message)}</p>`;
    }
}

function renderSummary(products) {
    const el = document.getElementById("inventorySummary");
    if (!el) return;
    let low = 0, out = 0, over = 0, expired = 0, near = 0;
    products.forEach(p => {
        const stock = getStock(p);
        const s = stockStatus(stock).key;
        if (s === "low") low++;
        else if (s === "out") out++;
        else if (s === "over") over++;
        if (stock > 0 && isExpired(p.exp_date)) expired++;
        else if (stock > 0 && isNearExpiry(p.exp_date)) near++;
    });
    el.innerHTML =
        `${products.length} item${products.length === 1 ? "" : "s"}` +
        ` &middot; <span style="color:#f59e0b;font-weight:600;">${low} low</span>` +
        ` &middot; <span style="color:#ef4444;font-weight:600;">${out} out of stock</span>` +
        ` &middot; <span style="color:#60a5fa;font-weight:600;">${over} over stock</span>` +
        ` &middot; <span style="color:#ef4444;font-weight:600;">${expired} expired</span>` +
        ` &middot; <span style="color:#f59e0b;font-weight:600;">${near} expiring soon</span>`;
}

/* table layout for both lists (width + spacing only; row backgrounds and text colours are left as they were) */
(function addTableStyle() {
    if (document.getElementById("inventoryTableStyle")) return;
    const style = document.createElement("style");
    style.id = "inventoryTableStyle";
    style.textContent = `
        #inventoryList table, #editList table { width: 100%; border-collapse: collapse; }
        #inventoryList th, #inventoryList td, #editList th, #editList td { padding: 10px 14px; text-align: left; vertical-align: middle; }
    `;
    document.head.appendChild(style);
})();

/* one table for both lists. editable = true adds the pencil / undo buttons (Update Stock list). */
function tableHtml(rows, editable) {
    return `
        <table>
            <thead>
                <tr>
                    <th>Name</th>
                    <th>Size</th>
                    <th>Stock</th>
                    <th>Expiry</th>
                    <th>Status</th>
                    ${editable ? "<th></th>" : ""}
                </tr>
            </thead>
            <tbody>
                ${rows.map(p => {
                    const stock = getStock(p);
                    const st = stockStatus(stock);
                    const saved = p._changed && !p._isNew ? allInventory.find(r => String(r.id) === String(p.id)) : null;
                    const stockCell = saved
                        ? `<span style="color:var(--gray-500);">${formatStockDisplay(getStock(saved))}</span> &rarr; <b>${formatStockDisplay(stock)}</b>`
                        : formatStockDisplay(stock);
                    return `
                        <tr style="${st.bg ? `background:${st.bg};` : ""}${p._changed ? "box-shadow:inset 4px 0 0 #f59e0b;" : ""}">
                            <td>${POS.escapeHtml(p.name)}${p._changed ? ` <small style="color:#f59e0b;font-weight:600;">${p._isNew ? "new, " : ""}unsaved</small>` : ""}</td>
                            <td>${POS.escapeHtml(p.size || "N/A")}</td>
                            <td>${stockCell}</td>
                            <td${isExpired(p.exp_date) ? ' class="exp-warn" style="color:#ef4444;font-weight:600;"' : isNearExpiry(p.exp_date) ? ' class="exp-warn" style="color:#f59e0b;font-weight:600;"' : ""}>${p.exp_date ? POS.escapeHtml(p.exp_date) + (isExpired(p.exp_date) ? " (expired)" : isNearExpiry(p.exp_date) ? ` (${daysLeft(p.exp_date)}d left)` : "") : "-"}</td>
                            <td class="st-cell" style="color:${st.color}; font-weight:600;">${st.label}</td>
                            ${editable ? `
                            <td>
                                <button class="btn-edit" title="Update stock" onclick="openStockModal('${POS.escapeHtml(p.id)}')">
                                    <img src="/img/pen-nib-solid-full.png" alt="Update stock" style="width:14px;height:14px;vertical-align:middle;"/>
                                </button>
                                ${p._changed ? `<button class="btn-edit" title="Undo this change" onclick="undoRow('${POS.escapeHtml(p.id)}')" style="margin-left:6px;">&#8630;</button>` : ""}
                            </td>` : ""}
                        </tr>`;
                }).join("")}
            </tbody>
        </table>
    `;
}

/* LIST 1 - saved stock, read only */
function renderInventory(products) {
    const list = document.getElementById("inventoryList");
    if (!list) return;

    renderSummary(products);

    if (!products.length) {
        list.innerHTML = `<p style="color:var(--gray-500);">No stock items found.</p>`;
        return;
    }
    list.innerHTML = tableHtml(products, false);
}

/* LIST 2 - the list the user edits (saved data + pending changes) */
function renderEditList() {
    const list = document.getElementById("editList");
    if (!list) return;

    const query = (document.getElementById("editSearch")?.value || "").trim().toLowerCase();
    const rows = viewRows.filter(p => (p.name || "").toLowerCase().includes(query));

    list.innerHTML = rows.length
        ? tableHtml(rows, true)
        : `<p style="color:var(--gray-500);">No stock items found.</p>`;
}

function applyFilters() {
    const query = (document.getElementById("inventorySearch")?.value || "").trim().toLowerCase();
    const show = document.getElementById("stockFilter")?.value || "all";

    const filtered = allInventory.filter(p => {
        if (!(p.name || "").toLowerCase().includes(query)) return false;
        const stock = getStock(p);
        switch (show) {
            // items with nothing left in stock are not "expired" - there is nothing to throw away
            case "expired":  return stock > 0 && isExpired(p.exp_date);
            case "near":     return stock > 0 && isNearExpiry(p.exp_date);
            case "low":      return stockStatus(stock).key === "low";
            case "over":     return stockStatus(stock).key === "over";
            default:         return true;
        }
    });

    renderInventory(filtered);
    renderEditList();       // low-stock / over-stock levels also colour the edit list
}

document.getElementById("inventorySearch")?.addEventListener("input", applyFilters);
document.getElementById("stockFilter")?.addEventListener("change", applyFilters);
document.getElementById("editSearch")?.addEventListener("input", renderEditList);

/* over-stock level + nearly-expire days */
[["overStockLevel", "over", 100, "Over-stock level"], ["nearExpireDays", "near", 7, "Nearly-expire days"]].forEach(([id, key, fallback, label]) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.value = readSetting(key, fallback);
    input.addEventListener("change", () => {
        const n = parseFloat(input.value);
        if (!isFinite(n) || n < 0) {
            showToast(`${label} must be 0 or more.`, "error");
            input.value = readSetting(key, fallback);
            return;
        }
        saveSetting(key, n);
        applyFilters();
        showToast(`${label} set to ${n}.`, "success");
    });
});

/* --------------------------- low-stock threshold --------------------------- */
const thresholdInput = document.getElementById("lowStockThreshold");
if (thresholdInput) {
    thresholdInput.value = POS.lowStock();
    thresholdInput.addEventListener("change", () => {
        const n = parseFloat(thresholdInput.value);
        if (!isFinite(n) || n < 0) {
            showToast("Low-stock level must be 0 or more.", "error");
            thresholdInput.value = POS.lowStock();
            return;
        }
        POS.setLowStock(n);
        applyFilters();
        showToast(`Low-stock level set to ${n}.`, "success");
    });
}

/* ----------------------------- stock modal ----------------------------- */
function currentTarget() {
    return viewRows.find(p => String(p.id) === String(stockTargetId));
}

function setStockMode(mode) {
    stockMode = mode;
    document.querySelectorAll("#stockModeToggle [data-mode]").forEach(b => {
        const on = b.dataset.mode === mode;
        b.classList.toggle("btn-primary", on);
        b.classList.toggle("btn-outline", !on);
    });
    const label = document.getElementById("stockAmountLabel");
    if (label) label.textContent = mode === "add" ? "Amount to Add" : "New Stock Count";
    const okKey = document.querySelector("#stockModal .key-ok");
    if (okKey) okKey.textContent = mode === "add" ? "OK \u2014 Add Stock" : "OK \u2014 Set Stock";
    refreshStockPreview();
}

function openStockModal(id) {
    stockTargetId = id;
    const product = currentTarget();
    if (!product) {
        stockTargetId = null;
        showToast("Stock item not found.", "error");
        return;
    }

    stockAmountValue = "";
    document.getElementById("stockProductName").textContent =
        product.name + (product.size ? ` (${product.size})` : "") +
        (product.exp_date ? ` \u00b7 exp ${product.exp_date}` : "");
    document.getElementById("stockCurrent").textContent = formatStockDisplay(getStock(product));
    document.getElementById("stockAmount").value = "";
    setStockMode("add");

    document.getElementById("stockModal").style.display = "flex";
}

function closeStockModal() {
    stockTargetId = null;
    stockAmountValue = "";
    stockSaving = false;
    document.getElementById("stockModal").style.display = "none";
}

/* what the stock will be after OK, from the current stock + the typed number */
function previewTotal(product) {
    const current = getStock(product);
    if (stockAmountValue === "") return current;           // nothing typed yet
    const n = Number(stockAmountValue) || 0;
    return round3(stockMode === "add" ? current + n : n);
}

function refreshStockPreview() {
    const product = currentTarget();
    if (!product) return;
    document.getElementById("stockAmount").value = stockAmountValue;
    document.getElementById("stockNewTotal").textContent = formatStockDisplay(previewTotal(product));
}

// on-screen keypad (only inside the stock modal)
document.querySelectorAll("#stockModal .key-num").forEach(key => {
    key.addEventListener("click", () => {
        const val = key.dataset.key;
        if (stockAmountValue.length >= MAX_KEYPAD_CHARS) return;
        if (val === ".") {
            if (stockAmountValue.includes(".")) return;       // only one decimal point
            stockAmountValue = (stockAmountValue || "0") + ".";
        } else if (stockAmountValue === "0") {
            stockAmountValue = val;                           // no leading zeros ("05")
        } else {
            stockAmountValue += val;
        }
        refreshStockPreview();
    });
});

document.querySelector("#stockModal .key-backspace")?.addEventListener("click", () => {
    stockAmountValue = stockAmountValue.slice(0, -1);
    refreshStockPreview();
});

document.querySelector("#stockModal .key-cancel")?.addEventListener("click", closeStockModal);
document.querySelector("#stockModal .key-ok")?.addEventListener("click", confirmStockUpdate);

document.querySelectorAll("#stockModeToggle [data-mode]").forEach(b => {
    b.addEventListener("click", () => setStockMode(b.dataset.mode));
});

function confirmStockUpdate() {
    if (stockTargetId === null) return;
    const product = currentTarget();
    if (!product) return;

    // An empty field must never be taken as 0 - that would wipe the stock.
    if (stockAmountValue === "" || isNaN(Number(stockAmountValue))) {
        showToast(stockMode === "add" ? "Enter the amount to add." : "Enter the new stock count.", "error");
        return;
    }
    const amount = Number(stockAmountValue);
    if (stockMode === "add" && amount <= 0) {
        showToast("The amount to add must be more than 0.", "error");
        return;
    }
    if (stockMode === "set" && amount < 0) {
        showToast("Stock cannot be negative.", "error");
        return;
    }

    const before = getStock(product);
    stageChange(stockTargetId, stockMode, round3(amount));
    const after = getStock(currentTarget() || product);

    showToast(`${product.name}: stock ${formatStockDisplay(before)} \u2192 ${formatStockDisplay(after)} (press Save to update the stock)`, "success");
    closeStockModal();
}

document.getElementById("stockModal")?.addEventListener("click", (e) => {
    if (e.target.id === "stockModal") closeStockModal();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.getElementById("stockModal")?.style.display === "flex") closeStockModal();
});


/* ------------------------- add / update stock item ------------------------- */
let addMode = "new";          // "new" | "update"
let addSaving = false;

const addEl = id => document.getElementById(id);

/* all batches (rows) of one item: same name + size, any expire date */
function findBatches(name, size) {
    const n = name.trim().toLowerCase();
    const s = (size.trim() || "N/A").toLowerCase();
    return viewRows.filter(p => (p.name || "").toLowerCase() === n && (p.size || "N/A").toLowerCase() === s);
}

/* one batch: name + size + expire date ("" = no date) */
function findStockItem(name, size, exp) {
    return findBatches(name, size).find(p => (p.exp_date || "") === (exp || ""));
}

/* update mode: when the item has exactly one batch, pick its expire date for the user */
function autofillBatchDate() {
    if (addMode !== "update" || addEl("addExp").value) return;
    const batches = findBatches(addEl("addName").value, addEl("addSize").value);
    if (batches.length === 1 && batches[0].exp_date) addEl("addExp").value = batches[0].exp_date;
}

function refreshAddSuggestions() {
    const names = [...new Set(viewRows.map(p => p.name))];
    addEl("addNameList").innerHTML = names.map(n => `<option value="${POS.escapeHtml(n)}"></option>`).join("");

    const typed = addEl("addName").value.trim().toLowerCase();
    const sizes = viewRows.filter(p => (p.name || "").toLowerCase() === typed).map(p => p.size).filter(Boolean);
    addEl("addSizeList").innerHTML = [...new Set(sizes)].map(s => `<option value="${POS.escapeHtml(s)}"></option>`).join("");
    return sizes;
}

function refreshAddHint() {
    const hint = addEl("addHint");
    const name = addEl("addName").value, size = addEl("addSize").value, exp = addEl("addExp").value;
    if (!name.trim()) { hint.textContent = ""; return; }

    const existing = findStockItem(name, size, exp);
    const batches = findBatches(name, size);

    if (addMode === "new") {
        if (existing) hint.textContent = "This batch (same name, size and expire date) already exists. Switch to \"Update existing\".";
        else if (batches.length) hint.textContent = `${batches.length} other batch${batches.length === 1 ? "" : "es"} of this item in stock. This will be added as a separate batch.`;
        else hint.textContent = "";
    } else if (!batches.length) {
        hint.textContent = "Item not found. Check the name and size.";
    } else if (!existing) {
        hint.textContent = "No batch with this expire date. Existing: " +
            batches.map(p => `${p.exp_date || "no date"} (${formatStockDisplay(getStock(p))})`).join(", ");
    } else {
        const cur = getStock(existing);
        const typedQty = addEl("addQty").value;
        const n = typedQty === "" ? 0 : Number(typedQty) || 0;
        hint.textContent = `Current amount: ${formatStockDisplay(cur)} \u2192 New amount: ${formatStockDisplay(round3(cur + n))}`;
    }
}

function setAddMode(mode) {
    addMode = mode;
    document.querySelectorAll("#addModeToggle [data-addmode]").forEach(b => {
        const on = b.dataset.addmode === mode;
        b.classList.toggle("btn-primary", on);
        b.classList.toggle("btn-outline", !on);
    });
    addEl("addQtyLabel").textContent = mode === "new" ? "Qty" : "Qty to add";
    addEl("addSave").textContent = mode === "new" ? "Save Item" : "Update Stock";
    autofillBatchDate();
    refreshAddHint();
}

function openAddModal() {
    ["addName", "addSize", "addQty", "addExp"].forEach(id => addEl(id).value = "");
    addSaving = false;
    refreshAddSuggestions();
    setAddMode("new");
    addEl("addStockModal").style.display = "flex";
    addEl("addName").focus();
}

function closeAddModal() {
    addSaving = false;
    addEl("addStockModal").style.display = "none";
}

function saveAddItem() {
    const name = addEl("addName").value.trim();
    const size = addEl("addSize").value.trim() || "N/A";
    const qtyText = addEl("addQty").value;
    const exp = addEl("addExp").value;      // "" or YYYY-MM-DD

    if (!name) { showToast("Enter the item name.", "error"); return; }
    if (qtyText === "" || !isFinite(Number(qtyText))) { showToast("Enter the qty.", "error"); return; }
    const qty = round3(Number(qtyText));
    if (addMode === "update" && qty <= 0) { showToast("The qty to add must be more than 0.", "error"); return; }
    if (addMode === "new" && qty < 0) { showToast("Qty cannot be negative.", "error"); return; }

    const existing = findStockItem(name, size, exp);

    if (addMode === "new") {
        if (existing) { showToast("This batch (same name, size and expire date) already exists. Use \"Update existing\".", "error"); return; }
        pendingOps.push({ type: "new", tempId: `new-${++tempCounter}`, name, size, qty, exp_date: exp || null });
    } else {
        if (!existing) { showToast("No batch with that name, size and expire date. Check the details, or use \"Add new item\".", "error"); return; }
        stageChange(existing.id, "add", qty);
    }

    rebuildView();
    closeAddModal();
    showToast(`${name}: change added (press Save to update the stock)`, "success");
}

addEl("openAddStock")?.addEventListener("click", openAddModal);
addEl("addCancel")?.addEventListener("click", closeAddModal);
addEl("addSave")?.addEventListener("click", saveAddItem);
document.querySelectorAll("#addModeToggle [data-addmode]").forEach(b => {
    b.addEventListener("click", () => setAddMode(b.dataset.addmode));
});
addEl("addName")?.addEventListener("input", () => {
    const sizes = refreshAddSuggestions();
    if (sizes.length === 1 && !addEl("addSize").value.trim()) addEl("addSize").value = sizes[0];
    autofillBatchDate();
    refreshAddHint();
});
addEl("addSize")?.addEventListener("input", () => { autofillBatchDate(); refreshAddHint(); });
["addQty", "addExp"].forEach(id => addEl(id)?.addEventListener("input", refreshAddHint));
addEl("addStockModal")?.addEventListener("click", (e) => {
    if (e.target.id === "addStockModal") closeAddModal();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && addEl("addStockModal")?.style.display === "flex") closeAddModal();
});

if (POS.requireStore()) loadInventory();