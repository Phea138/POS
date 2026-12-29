let keypadMode       = null;
let selectedTable    = null;
let paymentKH        = 0;
let paymentUSD       = 0;
let currentInvoiceID = null;
let currentPromo = null; //  declare promo
let selectedCell = null; // new for pop screen qty and dis

let currentBakongMD5 = null;
let currentBakongOrder = null;
let bakongCheckTimer = null;
let bakongChecking = false;
let bankCardProcessing = false;

function openBakongQR(qrString, md5, amount, orderData) {

    currentBakongMD5 = md5;
    currentBakongOrder = orderData;

    document.getElementById("bakongAmount").innerText =
        "$ " + amount.toFixed(2);

    document.getElementById("bakongPaymentStatus").innerText =
        "Waiting for payment...";

    const container =
        document.getElementById("bakongQRContainer");

    container.innerHTML = "";

    new QRCode(container, {
        text: qrString,
        width: 280,
        height: 280
    });

    document.getElementById("bakongQRModal").style.display =
        "flex";

    startBakongPaymentCheck();
}

function startBakongPaymentCheck() {

    if (bakongCheckTimer) {
        clearInterval(bakongCheckTimer);
    }

    bakongChecking = false;

    bakongCheckTimer = setInterval(
        checkBakongPayment,
        3000
    );
}

async function checkBakongPayment() {

    if (!currentBakongMD5) return;

    if (bakongChecking) return;

    bakongChecking = true;

    try {

        const response = await fetch(
            "http://127.0.0.1:8000/payment/check",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    md5: currentBakongMD5
                })
            }
        );

        const data = await response.json();

        console.log("Bakong payment status:", data);

        if (!response.ok) {
            return;
        }

        const status =
            typeof data.status === "string"
                ? data.status
                : data.status?.status;

        if (
            status === "PAID" ||
            status === "SUCCESS" ||
            status === "COMPLETED"
        ) {

            await bakongPaymentSuccess();

        } else {

            document.getElementById(
                "bakongPaymentStatus"
            ).innerText = "Waiting for payment...";

        }

    } catch (error) {

        console.error(
            "Bakong payment check error:",
            error
        );

    } finally {

        bakongChecking = false;
    }
}

async function bakongPaymentSuccess() {

    if (bakongCheckTimer) {
        clearInterval(bakongCheckTimer);
        bakongCheckTimer = null;
    }

    document.getElementById(
        "bakongPaymentStatus"
    ).innerText = "✅ Payment Successful";

    try {

        const orderData = currentBakongOrder;

        // NOW save the invoice.
        // It was NOT saved when QR was generated.

        const response = await fetch(
            "http://localhost:3000/api/save-invoice",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(orderData)
            }
        );

        const data = await response.json();

        if (!data.success) {

            alert(
                "Bakong payment succeeded, " +
                "but invoice saving failed."
            );

            return;
        }

        sendTelegram(orderData);

        removePaidOrder();

        paymentKH = 0;
        paymentUSD = 0;

        document.getElementById(
            "table-item"
        ).innerHTML = "";

        calculateTotal();

        setTimeout(() => {

            closeBakongQR();

            printReceipt(orderData);

        }, 1000);

    } catch (error) {

        console.error(
            "Save Bakong invoice error:",
            error
        );

        alert(
            "Payment succeeded but POS could not save invoice."
        );
    }
}

function cancelBakongPayment() {

    if (bakongCheckTimer) {
        clearInterval(bakongCheckTimer);
        bakongCheckTimer = null;
    }

    currentBakongMD5 = null;
    currentBakongOrder = null;

    document.getElementById(
        "bakongQRModal"
    ).style.display = "none";
}

function closeBakongQR() {

    if (bakongCheckTimer) {
        clearInterval(bakongCheckTimer);
        bakongCheckTimer = null;
    }

    currentBakongMD5 = null;
    currentBakongOrder = null;

    document.getElementById(
        "bakongQRModal"
    ).style.display = "none";
}


// store-aware localStorage key for unpaid orders 
function ordersKey() {
    const storeId = localStorage.getItem("store_id") || "default";
    return `dineInOrders_${storeId}`;
}
    
let orderType = localStorage.getItem('orderType') || "Dine In";

/* ══════════════════════════════════════════════════
   ON LOAD
══════════════════════════════════════════════════ */
window.onload = function () {

    const params =
        new URLSearchParams(window.location.search);

    const viewID =
        params.get("view");

    const deletedID =
        params.get("deleted");

    if (viewID) {
        loadInvoiceFromServer(viewID, "PAID");
        return;
    }

    if (deletedID) {
        loadInvoiceFromServer(deletedID, "DELETED");
        return;
    }

    // Get current order type
    const currentOrderType =
        localStorage.getItem("orderType") || "Dine In";

    /*
     TAKE AWAY
     
     Take Away does not use a table.
     Therefore do NOT open the table keypad.
     
     This also allows an existing unpaid Take Away
     order to load directly by selectedOrderId.
     */
    if (
        currentOrderType === "Take Away" ||
        currentOrderType === "Takeaway"
    ) {

        orderType = currentOrderType;

        // TAKEAWAY-TABLE: ask for the table number like Dine In.
        // Skip the keypad only when the table is already known (edit / refresh)
        // or an existing Take Away order is being opened from the list.
        const savedTakeAwayTable =
            localStorage.getItem("selectedTable");

        const editingTakeAwayId =
            localStorage.getItem("selectedOrderId");

        if (savedTakeAwayTable || editingTakeAwayId) {

            selectedTable = savedTakeAwayTable;   // null for an old order with no table
            startOrderScreen();

        } else {

            selectedTable = null;
            openTableKeypad();
        }

        return;
    }

    // DINE IN
    const savedTable =
        localStorage.getItem("selectedTable");

    if (savedTable) {

        selectedTable = savedTable;
        orderType = "Dine In";

        startOrderScreen();

    } else {

        openTableKeypad();
    }
};

/* ══════════════════════════════════════════════════
   LOAD INVOICE FROM SERVER  (read-only view)
══════════════════════════════════════════════════ */
async function loadInvoiceFromServer(invoiceID, mode) {
    try {
        // const res   = await fetch(`http://localhost:3000/api/invoice-detail/${invoiceID}`);
        const dbName = localStorage.getItem("store_db") || "pos_db";
        const res = await fetch(`http://localhost:3000/api/invoice-detail/${invoiceID}?db=${dbName}`);
        const order = await res.json();

        if (!order || order.error) { alert("Invoice not found: " + invoiceID); return; }

        document.getElementById("orderContainer").style.display = "flex";

        const label = order.tableName || order.table || "Takeaway";
        document.getElementById("showTable").innerText =
            label + (mode === "DELETED" ? "  🗑 [DELETED]" : "  ✅ [PAID]");

        const tbody = document.getElementById("table-item");
        tbody.innerHTML = "";

        (order.items || []).forEach(item => {
            const row = tbody.insertRow();
            row.insertCell(0).innerText = item.name;
            row.insertCell(1).innerText = item.size;
            row.insertCell(2).innerText = item.qty;
            row.insertCell(3).innerText = parseFloat(item.price).toFixed(2);
            row.insertCell(4).innerText = parseFloat(item.discount) + "%";
            row.insertCell(5).innerText = parseFloat(item.total).toFixed(2);
            row.insertCell(6).innerText = mode === "DELETED" ? "🗑" : "✅";

            if (item.cancelled == 1 || item.cancelled === true) row.classList.add("cancelled-row");

            if (mode === "DELETED" && !(item.cancelled == 1 || item.cancelled === true)) {
                row.style.background = "#fff5f5";
            } else if (mode === "PAID") {
                row.style.background = "#f5fff8";
            }

             //  for comment sedn to tgl 
         if (item.comment && item.comment.trim() !== "") {
             insertCommentRow(row, item.comment);
         }
        });

        const totalUSD = parseFloat(order.totalUSD || 0);
        const totalKH  = totalUSD * 4000;

        document.getElementById("subTotal").innerText      = totalUSD.toFixed(2);
        document.getElementById("discount").innerText      = "—";
        document.getElementById("totalPriceUSD").innerText = totalUSD.toFixed(2);
        document.getElementById("totalPriceKh").innerText  = totalKH.toLocaleString();

        const paidKH  = parseFloat(order.paidKH  || 0);
        const paidUSD = parseFloat(order.paidUSD || 0);
        document.getElementById("changeKH").innerText  = paidKH  > 0 ? paidKH.toLocaleString() + " ៛" : "—";
        document.getElementById("changeUSD").innerText = paidUSD > 0 ? "$ " + paidUSD.toFixed(2)       : "—";

        ["cashKHPayment","cashUSDPayment","bankQRPayment","bankCardPayment","removeTransaction"]
            .forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.disabled = true; el.style.opacity = "0.4"; el.style.cursor = "not-allowed"; }
            });

    } catch (err) {
        console.error("Failed to load invoice:", err);
        alert("Could not load invoice from server.");
    }
}

// ══════════════════════════════════════════════════
  // BACK BUTTON
// ══════════════════════════════════════════════════ 
function goBackPage() {

    const params =
        new URLSearchParams(window.location.search);

    const viewID =
        params.get("view");

    const deletedID =
        params.get("deleted");

    // Transaction Record view
    if (viewID || deletedID) {

        window.location.href =
            "/POS_SYSTEM/StransactionRecord/stransaction.html";

        return false;
    }

    // Save current unpaid order
    saveUnpaidOrder();

    // Check order type
    const currentOrderType =
        localStorage.getItem("orderType") || "Dine In";

    console.log("=================================");
    console.log("BACK FROM NEW ORDER");
    console.log("Order Type:", currentOrderType);
    console.log("=================================");

    if (
        currentOrderType === "Take Away" ||
        currentOrderType === "Takeaway"
    ) {

        window.location.href =
            "../Navbar/TakeAway.html";

    } else {

        window.location.href =
            "../Navbar/DineIn.html";
    }

    return false;
}

// ══════════════════════════════════════════════════
  // TABLE KEYPAD
//══════════════════════════════════════════════════ 
function openTableKeypad() {
    clearTableError();
    keypadMode   = "TABLE";
    currentInput = null;
    keypad.style.display = "flex";
    display.innerText = "0";
}

function startOrderScreen() {

    document.getElementById("orderContainer").style.display = "flex";

    if (
        orderType === "Take Away" ||
        orderType === "Takeaway"
    ) {

        // TAKEAWAY-TABLE: show the table number too
        document.getElementById("showTable").innerText =
            selectedTable
                ? "Take Away · " + selectedTable
                : "Take Away";

    } else {

        document.getElementById("showTable").innerText =
            selectedTable;
    }

    loadExistingOrder();

    initProductsAndCategories();
}

/* ══════════════════════════════════════════════════
   PRODUCTS
══════════════════════════════════════════════════ */
let products = [];
const itemContainer = document.querySelector(".item");

function showCategory(category) {
    itemContainer.innerHTML = "";
    products.filter(p => p.category === category).forEach(product => {
        const btn = document.createElement("button");
        btn.innerText = `${product.name} ${product.size}`;
        btn.onclick   = () => addItem(product.name, product.size, parseFloat(product.price), product.category);
        itemContainer.appendChild(btn);
    });
}

// category friendly labels 
const CATEGORY_LABELS = {
    hotDrink:      "Hot Drink",
    coldDrink:     "Cold Drink",
    SmoothieDrink: "Smoothies",
    pastry:        "Pastry"
};

/* ── load products from store DB ── */
// async function loadProducts() {
//     try {
//         const dbName   = localStorage.getItem("store_db") || "pos_db";
//         const response = await fetch(`http://localhost:3000/api/products?db=${dbName}`);
//         products       = await response.json();
//         console.log("Products loaded:", products.length, "from db:", dbName);
//     } catch (error) {
//         console.error("Error loading products:", error);
//     }
// }
async function loadProducts() {

    try {

        const dbName =
            localStorage.getItem("store_db");

        if (!dbName) {
            console.error(
                "No store database selected."
            );
            return;
        }

        const response =
            await fetch(
                `http://localhost:3000/api/products?db=${dbName}`
            );

        if (!response.ok) {
            throw new Error(
                "Failed to load products."
            );
        }

        products =
            await response.json();

        console.log(
            "Products loaded:",
            products.length,
            "from db:",
            dbName
        );

    } catch (error) {

        console.error(
            "Error loading products:",
            error
        );
    }
}

/* ── load categories from store DB and build buttons ── */
async function loadCategories() {
    try {
        // const dbName = localStorage.getItem("store_db") || "pos_db";
        const dbName =
            localStorage.getItem("store_db");

       if (!dbName) {
          console.error(
          "No store database selected."
           );
         return;
        }
        const res    = await fetch(`http://localhost:3000/api/categories?db=${dbName}`);
        const cats   = await res.json();

        console.log("Categories loaded:", cats, "from db:", dbName);

        const container = document.getElementById("categoryButtons");
        if (!container) { console.error("categoryButtons div not found!"); return; }

        /* wipe everything — no leftover hardcoded buttons */
        container.innerHTML = "";

        if (!Array.isArray(cats) || cats.length === 0) {
            console.warn("No categories returned for db:", dbName);
            return;
        }

        cats.forEach((cat, i) => {
            const btn       = document.createElement("button");
            btn.textContent = CATEGORY_LABELS[cat] || cat;
            btn.setAttribute("data-cat", cat);

            btn.addEventListener("click", () => {
                container.querySelectorAll("button")
                    .forEach(b => b.classList.remove("active-cat"));
                btn.classList.add("active-cat");
                showCategory(cat);
            });

            container.appendChild(btn);

            /* auto-show first category */
            if (i === 0) {
                btn.classList.add("active-cat");
                showCategory(cat);
            }
        });

    } catch (err) {
        console.error("loadCategories error:", err);
    }
}

/* ── run products first then categories ── */
async function initProductsAndCategories() {
    await loadProducts();
    await loadCategories();
}

/* ══════════════════════════════════════════════════
   ORDER TABLE  — addItem
   comment param: optional string to restore saved comment
══════════════════════════════════════════════════ */
function addItem(name, size, unitPrice, category, comment) {
    const table = document.getElementById('table-item');
    const row   = table.insertRow();

    row.dataset.category        = category || "";
    row.insertCell(0).innerText = name;
    row.insertCell(1).innerText = size;

    const qtyCell = row.insertCell(2);
    qtyCell.innerText = 1;
    qtyCell.style.cursor = "pointer";

    qtyCell.onclick = function(e){
    e.stopPropagation();

    keypadMode = "QTY";
    selectedCell = qtyCell;

    display.innerText = qtyCell.innerText;
    keypad.style.display = "flex";
};

    row.insertCell(3).innerText = unitPrice.toFixed(2);

    // const discountCell = row.insertCell(4);
    // discountCell.innerText       = 0;
    // discountCell.contentEditable = "true";

    const discountCell = row.insertCell(4);
    discountCell.innerText = 0;
    discountCell.style.cursor = "pointer";

    discountCell.onclick = function(e){
    e.stopPropagation();

    keypadMode = "DISCOUNT";
    selectedCell = discountCell;

    display.innerText = discountCell.innerText;
    keypad.style.display = "flex";
};

    row.insertCell(5).innerText = unitPrice.toFixed(2);

    /* click to select row */
    row.onclick = function () {
        document.querySelectorAll("#table-item tr").forEach(r => r.classList.remove("selected-row"));
        row.classList.add("selected-row");
    };

    const deleteCell = row.insertCell(6);
    const btncancel  = document.createElement("img");
    btncancel.src    = "../img/delete_24dp_1F1F1F_FILL0_wght400_GRAD0_opsz24.png";
    btncancel.style.cursor = "pointer";
    btncancel.onclick = function (e) {
        e.stopPropagation();
        if (row.classList.contains("cancelled-row")) return;
        row.classList.add("cancelled-row");
        /* also dim comment row if exists */
        const next = row.nextElementSibling;
        if (next && next.classList.contains("comment-row")) {
            next.style.opacity = "0.4";
        }
        calculateTotal();
    };
    deleteCell.appendChild(btncancel);

    /* ── Restore saved comment immediately after inserting the item row ── */
    if (comment && comment.trim() !== "") {
        insertCommentRow(row, comment);
    }

    calculateTotal();
}

/* ══════════════════════════════════════════════════
   INSERT COMMENT ROW  (shared helper)
══════════════════════════════════════════════════ */
function insertCommentRow(itemRow, text) {
    /* remove old comment row for this item if it exists */
    const existing = itemRow.nextElementSibling;
    if (existing && existing.classList.contains("comment-row")) {
        existing.remove();
    }

    const newRow  = document.createElement("tr");
    newRow.classList.add("comment-row");

    const cell       = document.createElement("td");
    cell.colSpan     = 7;
    cell.innerHTML   = `<div class="comment-text"
        style="padding:4px 10px;font-size:12px;color:#555;font-style:italic;">
        💬 ${text}
    </div>`;
    newRow.appendChild(cell);

    /* insert right after the item row */
    itemRow.parentNode.insertBefore(newRow, itemRow.nextSibling);
}

/* ══════════════════════════════════════════════════
   COMMENT  — receive from keyboard iframe
══════════════════════════════════════════════════ */
window.addEventListener("message", function (event) {

    if (event.data.type === "CLOSE_COMMENT") {
        closeCommentModal();
        return;
    }

    if (event.data.type === "COMMENT") {
        const selected = document.querySelector(".selected-row");
        if (!selected) { closeCommentModal(); return; } 

        const text = (event.data.text || "").trim();
        if (text !== "") {
            insertCommentRow(selected, text);
        }
        closeCommentModal();
    }

    if(event.data.type==="CLOSE_PROMO"){

    closePromo();

    return;

}

if(event.data.type==="PROMO"){

    verifyPromoCode(event.data.code);

}
});

function closeCommentModal() {
    const m = document.getElementById("commentModal");
    if (m) { m.style.display = "none"; m.classList.remove("active"); }
}

function closePromo() {
    const modal = document.getElementById("promoModal");

    if(modal){
        modal.style.display = "none";
    }
}

/* ══════════════════════════════════════════════════
   CALCULATE ROW  — skip comment rows
══════════════════════════════════════════════════ */
function calculateRow(row) {
    if (row.classList.contains("comment-row")) return;
    const price    = parseFloat(row.cells[3].innerText) || 0;
    const qty      = parseFloat(row.cells[2].innerText) || 1;
    const discount = parseFloat(row.cells[4].innerText) || 0;
    let total      = price * qty;
    total         -= total * discount / 100;
    row.cells[5].innerText = total.toFixed(2);
    
    // Trigger total recalculation whenever a row is modified
    calculateTotal();
}

function calculateTotal() {
    let subTotal = 0;
    let totalDiscount = 0;

    document.querySelectorAll("#table-item tr").forEach(row => {

        if (row.classList.contains("comment-row")) return;
        if (row.classList.contains("cancelled-row")) return;
        if (row.classList.contains("promo-row")) return;
        if (!row.cells || row.cells.length < 6) return;

        const price =
            parseFloat(row.cells[3].innerText) || 0;

        const qty =
            parseFloat(row.cells[2].innerText) || 1;

        const discount =
            parseFloat(row.cells[4].innerText) || 0;

        const rowTotal = price * qty;

        subTotal += rowTotal;
        totalDiscount += rowTotal * discount / 100;
    });

    let totalUSD =
        subTotal - totalDiscount;

    let promoDiscount = 0;

    if (currentPromo) {

        if (currentPromo.type === "PERCENT") {

            promoDiscount =
                totalUSD *
                currentPromo.value /
                100;

        } else {

            promoDiscount =
                currentPromo.value;
        }

        totalUSD -= promoDiscount;

        if (totalUSD < 0) {
            totalUSD = 0;
        }
    }

    const totalKH =
        totalUSD * 4000;

    // ==========================================
    // DISPLAY REAL ORDER TOTAL
    // ==========================================

    document.getElementById("subTotal").innerText =
        subTotal.toFixed(2);

    document.getElementById("discount").innerText =
        (totalDiscount + promoDiscount).toFixed(2);

    document.getElementById("totalPriceUSD").innerText =
        totalUSD.toFixed(2);

    document.getElementById("totalPriceKh").innerText =
        totalKH.toLocaleString();


    // ==========================================
    // PAYMENT / CHANGE / REMAIN
    // ==========================================

    const paidUSD =
        paymentUSD +
        (paymentKH / 4000);

    let changeUSD = 0;
    let changeKH = 0;

    let remainUSD = 0;
    let remainKH = 0;

    const changeUSDElement =
        document.getElementById("changeUSD");

    const changeKHElement =
        document.getElementById("changeKH");


    // ==========================================
    // CUSTOMER PAID ENOUGH
    // ==========================================

    if (paidUSD >= totalUSD && totalUSD > 0) {

        changeUSD =
            paidUSD - totalUSD;

        changeKH =
            changeUSD * 4000;

        if (changeUSDElement) {
            changeUSDElement.innerText =
                changeUSD.toFixed(2);
        }

        if (changeKHElement) {
            changeKHElement.innerText =
                Math.round(changeKH).toLocaleString();
        }

        const changeUSDLabel =
            changeUSDElement?.closest("tr")
                ?.querySelector("td:first-child");

        const changeKHLabel =
            changeKHElement?.closest("tr")
                ?.querySelector("td:first-child");

        if (changeUSDLabel) {
            changeUSDLabel.innerText =
                "Change in USD:";
        }

        if (changeKHLabel) {
            changeKHLabel.innerText =
                "Change in KH:";
        }

    }

    // ==========================================
    // CUSTOMER HAS NOT PAID ENOUGH
    // ==========================================

    else {

        remainUSD =
            totalUSD - paidUSD;

        remainKH =
            remainUSD * 4000;

        if (changeUSDElement) {
            changeUSDElement.innerText =
                `-${remainUSD.toFixed(2)}`;
        }

        if (changeKHElement) {
            changeKHElement.innerText =
                `-${Math.round(remainKH).toLocaleString()}`;
        }

        const changeUSDLabel =
            changeUSDElement?.closest("tr")
                ?.querySelector("td:first-child");

        const changeKHLabel =
            changeKHElement?.closest("tr")
                ?.querySelector("td:first-child");

        if (changeUSDLabel) {
            changeUSDLabel.innerText =
                "Remain in USD:";
        }

        if (changeKHLabel) {
            changeKHLabel.innerText =
                "Remain in KH:";
        }
    }
}

// --- 3. Live Event Binding ---
// Listen for manual edits or input updates directly inside the item rows if they are editable fields/cells
document.querySelectorAll("#table-item tr").forEach(row => {
    row.addEventListener("input", () => {
        calculateRow(row);
    });
});


document.getElementById('cashKHPayment').addEventListener('input', calculateTotal);
document.getElementById('cashUSDPayment').addEventListener('input', calculateTotal);


/* ══════════════════════════════════════════════════
   SAVE UNPAID ORDER
    reads comment row AFTER each item row and saves
     it inside item.comment so it survives back/edit
══════════════════════════════════════════════════ */
  function saveUnpaidOrder() {

    const allRows =
        document.querySelectorAll("#table-item tr");

    if (allRows.length === 0) {
        return;
    }

    const items = [];

    allRows.forEach(row => {

        /*
         * Skip comment rows.
         */
        if (
            row.classList.contains("comment-row")
        ) {
            return;
        }

        /*
         * Skip promo rows.
         */
        if (
            row.classList.contains("promo-row")
        ) {
            return;
        }

        if (
            !row.cells ||
            row.cells.length < 6
        ) {
            return;
        }

        const c = row.cells;

        /*
         * Get comment from next row.
         */
        let commentText = "";

        const nextRow =
            row.nextElementSibling;

        if (
            nextRow &&
            nextRow.classList.contains("comment-row")
        ) {

            const div =
                nextRow.querySelector(
                    ".comment-text"
                );

            if (div) {

                commentText =
                    div.innerText
                        .replace(/^💬\s*/, "")
                        .trim();

            }
        }

        items.push({

            name:
                c[0].innerText,

            size:
                c[1].innerText,

            qty:
                c[2].innerText,

            price:
                c[3].innerText,

            discount:
                c[4].innerText,

            total:
                c[5].innerText,

            cancelled:
                row.classList.contains(
                    "cancelled-row"
                ),

            comment:
                commentText
        });
    });

    const key =
        ordersKey();

    let dineInOrders =
        JSON.parse(
            localStorage.getItem(key)
        ) || [];

    const tableName =
        selectedTable || "No Table";

    const currentOrderId =
        localStorage.getItem(
            "currentOrderId"
        );

    const totalUSD =
        parseFloat(
            document.getElementById(
                "totalPriceUSD"
            ).innerText
        ) || 0;

    /*
     * The saved ID is only valid for THIS table.
     * An old ID (from an order opened earlier) must never overwrite another order.
     */
    const editingExisting =
        !!currentOrderId &&
        dineInOrders.some(
            o =>
                String(o.id) === String(currentOrderId) &&
                String(o.table) === String(tableName)
        );

    /*
     * ==========================================
     * EDITING AN EXISTING ORDER
     * ==========================================
     */
    if (editingExisting) {

        const existingIndex =
            dineInOrders.findIndex(
                o =>
                    String(o.id) ===
                    String(currentOrderId)
            );

        if (existingIndex !== -1) {

            /*
             * Update ONLY the exact order.
             *
             * This is important for Split Bill.
             */
            dineInOrders[existingIndex].items =
                items;

            dineInOrders[existingIndex].total =
                totalUSD.toFixed(2);

            dineInOrders[existingIndex].time =
                new Date().toLocaleTimeString();

            dineInOrders[existingIndex].orderType =
                orderType;

            dineInOrders[existingIndex].status =
                "UNPAID";

            /*
             * Keep splitBill value if this is
             * Bill 1 or Bill 2.
             */
            if (
                dineInOrders[existingIndex]
                    .splitBill
            ) {

                dineInOrders[existingIndex]
                    .splitBill =
                    dineInOrders[existingIndex]
                        .splitBill;

            }

            localStorage.setItem(
                key,
                JSON.stringify(dineInOrders)
            );

            console.log(
                "Updated existing order:",
                currentOrderId
            );

        }

    } else {

        /*
         * ==========================================
         * NEW NORMAL ORDER
         * ==========================================
         */
        const newOrder = {

            id:
                Date.now(),

            table:
                tableName,

            orderType:
                orderType,

            status:
                "UNPAID",

            total:
                totalUSD.toFixed(2),

            time:
                new Date().toLocaleTimeString(),

            items:
                items
        };

        dineInOrders.push(
            newOrder
        );

        localStorage.setItem(
            key,
            JSON.stringify(dineInOrders)
        );

        console.log(
            "Created new unpaid order:",
            newOrder.id
        );
    }

    /*
     * Clear the order screen.
     */
    document.getElementById(
        "table-item"
    ).innerHTML = "";

    paymentKH = 0;
    paymentUSD = 0;

    localStorage.removeItem("currentOrderId");   /* this order is finished: never reuse its ID */

    calculateTotal();
}   
// load from order in unpaid
function loadExistingOrder() {

    const orders =
        JSON.parse(localStorage.getItem(ordersKey())) || [];

    const lookFor =
        selectedTable || "Takeaway";

    const savedId =
        localStorage.getItem("selectedOrderId");

    /*
     * IMPORTANT:
     * Always find by exact ID first.
     *
     * This keeps Split Bill 1 and Split Bill 2
     * completely separate.
     */
    let existing = null;

    if (savedId) {

        existing = orders.find(
            o => String(o.id) === String(savedId)
        );

    }

    /*
     * Only use table as fallback for a normal order.
     *
     * Do NOT accidentally load another split bill
     * from the same table.
     */
    if (!existing) {

        // TAKEAWAY-TABLE: a Take Away "Table 5" and a Dine In "Table 5" are different orders
        const wantTake = /take/i.test(orderType || "");

        existing = orders.find(
            o =>
                String(o.table) === String(lookFor) &&
                !o.splitBill &&
                /take/i.test(o.orderType || "") === wantTake
        );

    }

    if (!existing) {

        console.log("No existing order found.");

        return;
    }

    console.log("=================================");
    console.log("LOADING EXISTING ORDER");
    console.log("=================================");
    console.log("Order ID:", existing.id);
    console.log("Table:", existing.table);
    console.log("Split Bill:", existing.splitBill || "NO");
    console.log("Total:", existing.total);
    console.log("=================================");

    /*
     * Save the EXACT order being edited.
     *
     * Payment will use this ID later.
     */
    localStorage.setItem(
        "currentOrderId",
        String(existing.id)
    );

    
     // selectedOrderId has done its job.
     
    localStorage.removeItem("selectedOrderId");

     // Load items into the order screen.
    
    existing.items.forEach(i => {

        if (i.cancelled) {
            return;
        }

        addItem(
            i.name,
            i.size,
            parseFloat(i.price),
            i.category || "",
            i.comment || ""
        );

        const rows =
            document.querySelectorAll(
                "#table-item tr:not(.comment-row):not(.promo-row)"
            );

        const lastRow =
            rows[rows.length - 1];

        if (!lastRow) {
            return;
        }

        lastRow.cells[2].innerText =
            i.qty;

        lastRow.cells[4].innerText =
            i.discount || 0;

        calculateRow(lastRow);
    });

    calculateTotal();
}

/* ══════════════════════════════════════════════════
   RECEIPT + TELEGRAM
══════════════════════════════════════════════════ */
function printReceipt(orderData) {
    if (!orderData) { alert("No order data to print."); return; }
    localStorage.setItem("receiptData", JSON.stringify(orderData));
    window.location.href = "../Navbar/DineIn.html"; // bong want connect display reciept swap it ../Invoice/invoice.html
}

async function sendTelegram(orderData) {
    try {
        const response = await fetch("http://localhost:3000/api/send-telegram", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ order: orderData })
        });
        const result = await response.json();
        if (result.success) { console.log("✅ Telegram sent"); }
        else                { console.error("❌ Telegram failed:", result); }
    } catch (err) { console.error("❌ Telegram error:", err); }
}

// for calculate promo
function calculatePromoDiscount() {

    if (!currentPromo) return 0;

    let subtotal = 0;

    document.querySelectorAll("#table-item tr").forEach(row=>{

        if(row.classList.contains("comment-row")) return;
        if(row.classList.contains("promo-row")) return;
        if(row.classList.contains("cancelled-row")) return;

        if(!row.cells || row.cells.length<6) return;

        subtotal += parseFloat(row.cells[5].innerText);

    });

    if(currentPromo.type==="PERCENT"){

        return subtotal * currentPromo.value /100;

    }

    return currentPromo.value;
}

/* ══════════════════════════════════════════════════
   BUILD ORDER DATA  — skip comment rows
   also reads comment from next sibling if present
══════════════════════════════════════════════════ */
function buildOrderData(paymentMethod) {
    const items    = [];
    const isBank =
    paymentMethod === "Bank QR" ||
    paymentMethod === "Bank Card";
    const totalUSD = parseFloat(document.getElementById("totalPriceUSD").innerText) || 0;

    document.querySelectorAll("#table-item tr").forEach(row => {
        if (row.classList.contains("comment-row")) return;
        if (row.classList.contains("promo-row"))   return;
        if (!row.cells || row.cells.length < 6)   return;

        const c         = row.cells;
        const cancelled = row.classList.contains("cancelled-row");

        /* grab comment text from the next sibling if it's a comment row */
        let commentText = "";
        const nextRow = row.nextElementSibling;
        if (nextRow && nextRow.classList.contains("comment-row")) {
            const div = nextRow.querySelector(".comment-text");
            if (div) commentText = div.innerText.replace(/^💬\s*/, "").trim();
        }

        items.push({
            name:      c[0].innerText,
            size:      c[1].innerText,
            qty:       c[2].innerText,
            price:     c[3].innerText,
            discount:  c[4].innerText,
            total:     c[5].innerText,
            category:  row.dataset.category || "",
            cancelled: cancelled,
            comment:   commentText
        });
    });

    return {
        invoiceID:     generateInvoiceNumber(),
        table:         selectedTable || "Takeaway",
        orderType:     orderType,
        paymentMethod: paymentMethod,
        time:          new Date().toISOString(),
        totalUSD:      totalUSD.toFixed(2),
        db:            localStorage.getItem("store_db") || "pos_db",
        telegram_token:  localStorage.getItem("telegram_token") || "",
        telegram_id:     localStorage.getItem("telegram_id")    || "",
        promoCode: currentPromo ? currentPromo.code : null,
        promoType: currentPromo ? currentPromo.type : null,
        promoValue: currentPromo ? currentPromo.value : 0,
        promoDiscount: calculatePromoDiscount(),
        paidKH:  isBank ? 0 : paymentKH,
        paidUSD: isBank ? totalUSD : paymentUSD,
        items
    };
}

function generateInvoiceNumber() {
    const today   = new Date();
    const yyyy    = today.getFullYear();
    const mm      = String(today.getMonth() + 1).padStart(2, '0');
    const dd      = String(today.getDate()).padStart(2, '0');
    const dateKey = `${yyyy}${mm}${dd}`;
    let lastDate  = localStorage.getItem("invoiceDate");
    let counter   = parseInt(localStorage.getItem("invoiceCounter")) || 0;
    counter       = (lastDate !== dateKey) ? 1 : counter + 1;
    localStorage.setItem("invoiceDate",    dateKey);
    localStorage.setItem("invoiceCounter", counter);
    return `${dateKey}-${String(counter).padStart(3, '0')}`;
}

// For handle cart payment
async function handleBankPayment(method) {
// ----------------------------------------------------------
// This POS does NOT connect to the ABA card machine yet.
// The seller processes the card on the physical ABA terminal,
// then confirms the successful payment in this popup.
// The invoice is saved only after the seller presses Confirm.
// ----------------------------------------------------------
    if (method === "Bank Card") {
        openBankCardPayment();
        return;
    }

    const rows = document.querySelectorAll(
        "#table-item tr:not(.comment-row):not(.promo-row)"
    );

    if (rows.length === 0) {
        alert("Please add items first.");
        return;
    }

    const totalUSD =
        parseFloat(
            document.getElementById("totalPriceUSD").innerText
        ) || 0;

    if (totalUSD <= 0) {
        alert("Total is 0.");
        return;
    }

    const orderData = buildOrderData("Bank QR");
    

    console.log("Sending Bakong payment:", {
        amount: totalUSD,
        invoice_number: orderData.invoiceID
    });

    try {

        // ==========================================
        // 1. CONNECT TO PYTHON BAKONG BACKEND
        // ==========================================

        const response = await fetch(
            "http://127.0.0.1:8000/payment/create",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    amount: totalUSD,
                    invoice_number: orderData.invoiceID
                })
            }
        );

        console.log(
            "Bakong HTTP status:",
            response.status
        );

        // ==========================================
        // 2. READ RESPONSE
        // ==========================================

        const responseText = await response.text();

        console.log(
            "Bakong raw response:",
            responseText
        );

        let data;

        try {
            data = JSON.parse(responseText);
        } catch (jsonError) {
            console.error(
                "Bakong returned invalid JSON:",
                jsonError
            );

            alert(
                "Bakong backend returned invalid data.\n\n" +
                responseText
            );

            return;
        }

        console.log(
            "Bakong response:",
            data
        );

        // ==========================================
        // 3. CHECK BACKEND RESPONSE
        // ==========================================

        if (!response.ok) {

            console.error(
                "Bakong HTTP error:",
                data
            );

            alert(
                "Bakong backend error.\n\n" +
                (
                    data.detail ||
                    data.message ||
                    "Unknown backend error"
                )
            );

            return;
        }

        if (!data.success) {

            console.error(
                "Bakong create QR failed:",
                data
            );

            alert(
                "Could not create Bakong QR.\n\n" +
                (
                    data.detail ||
                    data.message ||
                    "Unknown error"
                )
            );

            return;
        }

        // ==========================================
        // 4. CHECK QR DATA
        // ==========================================

        if (!data.qr) {

            console.error(
                "Bakong response does not contain qr:",
                data
            );

            alert(
                "Bakong backend responded successfully, " +
                "but no QR code was returned."
            );

            return;
        }

        if (!data.md5) {

            console.error(
                "Bakong response does not contain md5:",
                data
            );

            alert(
                "Bakong backend returned QR code, " +
                "but payment MD5 is missing."
            );

            return;
        }

        // ==========================================
        // 5. CHECK QRCode LIBRARY
        // ==========================================

        if (typeof QRCode === "undefined") {

            console.error(
                "QRCode library is not loaded."
            );

            alert(
                "QRCode library is not loaded.\n\n" +
                "Please check qrcodejs CDN in New.html."
            );

            return;
        }

        // ==========================================
        // 6. SHOW BAKONG QR
        // ==========================================

        console.log(
            "Opening Bakong QR..."
        );

        openBakongQR(
            data.qr,
            data.md5,
            totalUSD,
            orderData
        );

        console.log(
            "Bakong QR displayed successfully."
        );

    } catch (error) {

        console.error(
            "Bakong JavaScript error:",
            error
        );

        alert(
            "Bakong payment error.\n\n" +
            error.message
        );
    }
}

// one of function open card aba payment opop
function openBankCardPayment() {

    const rows = document.querySelectorAll(
        "#table-item tr:not(.comment-row):not(.promo-row)"
    );

    if (rows.length === 0) {
        alert("Please add items first.");
        return;
    }

    const totalUSD =
        parseFloat(
            document.getElementById("totalPriceUSD")?.innerText
        ) || 0;

    if (totalUSD <= 0) {
        alert("Total is $0.");
        return;
    }

    const totalEl =
        document.getElementById("bankCardTotal");

    const statusEl =
        document.getElementById("bankCardStatus");

    const modal =
        document.getElementById("bankCardModal");

    if (!modal || !totalEl) {

        console.error(
            "Bank Card modal elements are missing."
        );

        alert(
            "Bank Card popup is not configured in New.html."
        );

        return;
    }

    // Bank Card must always charge the FULL order total
    totalEl.innerText =
        "$ " + totalUSD.toFixed(2);

    if (statusEl) {

        statusEl.innerText =
            "Process the payment on the Bank card machine, then press Confirm.";
    }

    modal.style.display = "flex";
}


// for confirm ABACard when order 
async function confirmBankCardPayment() {

    // Prevent double click
    if (bankCardProcessing) {
        console.warn(
            "Bank Card payment already processing."
        );
        return;
    }

    bankCardProcessing = true;

    console.log(
        "Bank Card Confirm clicked"
    );

    const rows = document.querySelectorAll(
        "#table-item tr:not(.comment-row):not(.promo-row)"
    );

    if (rows.length === 0) {

        bankCardProcessing = false;

        alert(
            "Please add items first."
        );

        return;
    }

    const totalUSD =
        parseFloat(
            document.getElementById("totalPriceUSD")?.innerText
        ) || 0;

    if (totalUSD <= 0) {

        bankCardProcessing = false;

        alert(
            "Total is $0."
        );

        return;
    }

    // IMPORTANT:
    // Use Bank Card IDs, not ABA IDs
    const modal =
        document.getElementById("bankCardModal");

    const statusEl =
        document.getElementById("bankCardStatus");

    const confirmBtn =
        document.getElementById("bankCardConfirm");

    if (!modal) {

        bankCardProcessing = false;

        alert(
            "Bank Card modal is missing."
        );

        return;
    }

    if (confirmBtn) {

        confirmBtn.disabled = true;
        confirmBtn.style.opacity = "0.5";
        confirmBtn.style.cursor = "not-allowed";
    }

    if (statusEl) {

        statusEl.innerText =
            "Saving invoice...";
    }

    const orderData =
        buildOrderData("Bank Card");

    console.log(
        "Bank Card orderData:",
        orderData
    );

    try {

        const response =
            await fetch(
                "http://localhost:3000/api/save-invoice",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(orderData)
                }
            );

        const data =
            await response.json();

        console.log(
            "Bank Card save response:",
            data
        );

        if (!response.ok || !data.success) {

            throw new Error(
                data.message ||
                data.error ||
                "Invoice could not be saved."
            );
        }

        console.log(
            "✅ Bank Card invoice saved:",
            orderData.invoiceID
        );

        // Telegram
        await sendTelegram(orderData);

        // Remove unpaid order
        removePaidOrder();

        // Clear order
        document.getElementById(
            "table-item"
        ).innerHTML = "";

        paymentKH = 0;
        paymentUSD = 0;
        currentPromo = null;

        const promoRow =
            document.getElementById("promoRow");

        if (promoRow) {
            promoRow.remove();
        }

        calculateTotal();

        if (statusEl) {

            statusEl.innerText =
                "✅ Payment Confirmed";
        }

        bankCardProcessing = false;

        setTimeout(() => {

            modal.style.display = "none";

            printReceipt(orderData);

        }, 500);

    } catch (error) {

        console.error(
            "❌ Bank Card payment error:",
            error
        );

        // IMPORTANT:
        // Use bankCardProcessing, NOT abaCardProcessing
        bankCardProcessing = false;

        if (statusEl) {

            statusEl.innerText =
                "❌ Payment failed";
        }

        alert(
            "Could not save Bank Card invoice.\n\n" +
            error.message
        );

        if (confirmBtn) {

            confirmBtn.disabled = false;
            confirmBtn.style.opacity = "1";
            confirmBtn.style.cursor = "pointer";
        }
    }
}


// for presses cancel function
function cancelBankCardPayment() {
    const modal =
        document.getElementById("bankCardModal");

    if (modal) {
        modal.style.display = "none";
    }
}

/* ══════════════════════════════════════════════════
   PAYMENT SUMMARY POPUP
══════════════════════════════════════════════════ */
function showPaymentSummary() {
    const totalUSD     = parseFloat(document.getElementById("totalPriceUSD").innerText) || 0;
    const paidTotalUSD = paymentUSD + (paymentKH / 4000);
    let changeUSD = 0, changeKH = 0;
    if (paidTotalUSD >= totalUSD && totalUSD > 0) {
        changeUSD = paidTotalUSD - totalUSD;
        changeKH  = changeUSD * 4000;
    }
    document.getElementById("sumCashKH").innerText    = paymentKH  > 0 ? paymentKH.toLocaleString() + " ៛" : "0 ៛";
    document.getElementById("sumCashUSD").innerText   = paymentUSD > 0 ? "$ " + paymentUSD.toFixed(2)       : "$ 0.00";
    document.getElementById("sumChangeKH").innerText  = Math.round(changeKH).toLocaleString() + " ៛";
    document.getElementById("sumChangeUSD").innerText = "$ " + changeUSD.toFixed(2);
    document.getElementById("paymentSummaryModal").style.display = "flex";
}


document.addEventListener("DOMContentLoaded", function () {

    // ==============================
    // CASH PAYMENT CONFIRM
    // ==============================

    document.getElementById("summaryConfirm").addEventListener("click", function () {

        const totalUSD =
            parseFloat(
                document.getElementById("totalPriceUSD").innerText
            ) || 0;

        const paidTotalUSD =
            paymentUSD + (paymentKH / 4000);

        if (paidTotalUSD < totalUSD) {
            alert("Customer did not pay enough.");
            return;
        }

        document.getElementById(
            "paymentSummaryModal"
        ).style.display = "none";

        const orderData = buildOrderData("Cash");

        fetch(
            "http://localhost:3000/api/save-invoice",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(orderData)
            }
        )
        .then(res => res.json())
        .then(data => {

            if (data.success) {

                sendTelegram(orderData);

                removePaidOrder();

                document.getElementById(
                    "table-item"
                ).innerHTML = "";

                paymentKH = 0;
                paymentUSD = 0;

                calculateTotal();

                printReceipt(orderData);

            } else {

                alert(
                    data.message ||
                    "Failed to save invoice."
                );

            }

        })
        .catch(err => {

            console.error(
                "Cash payment error:",
                err
            );

            alert(
                "Server error. Check console."
            );

        });

    });


    // ==============================
    // CASH PAYMENT CANCEL
    // ==============================

    document.getElementById("summaryCancel").addEventListener(
        "click",
        function () {

            document.getElementById(
                "paymentSummaryModal"
            ).style.display = "none";

            keypadMode = "PAYMENT";

            keypad.style.display = "flex";

            if (paymentKH > 0) {

                currentInput =
                    document.getElementById(
                        "cashKHPayment"
                    );

                display.innerText = paymentKH;

            }

            if (paymentUSD > 0) {

                currentInput =
                    document.getElementById(
                        "cashUSDPayment"
                    );

                display.innerText = paymentUSD;

            }

        }
    );


    // ==============================
    // CARD CONFIRM
    // ==============================

    const abaCardConfirm =
        document.getElementById("abaCardConfirm");

    if (abaCardConfirm) {

        abaCardConfirm.addEventListener(
            "click",
            confirmBankCardPayment
        );

    } else {

        console.error(
            "❌ abaCardConfirm button not found in New.html"
        );

    }

});

/* ══════════════════════════════════════════════════
   REMOVE TRANSACTION
══════════════════════════════════════════════════ */
// this  this for removetransation alert for comfirm remove 
async function cancelTransaction() {

    const orderData = buildOrderData("Cancelled");

    try {
        const saveRes  = await fetch("http://localhost:3000/api/save-invoice", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify(orderData)
        });
        const saveData = await saveRes.json();
        if (!saveData.success) { alert("Failed to save before deleting."); return; }

        // const delRes  = await fetch("http://localhost:3000/api/delete-invoice", {
        //     method:  "POST",
        //     headers: { "Content-Type": "application/json" },
        //     body:    JSON.stringify({ invoiceID: orderData.invoiceID })
        // });
        const delRes  = await fetch("http://localhost:3000/api/delete-invoice", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ 
                invoiceID: orderData.invoiceID,
                db: localStorage.getItem("store_db") || "pos_db"
            })
        });
        console.log("Deleted:", await delRes.json());
    } catch (err) {
        console.error("Remove transaction error:", err);
        alert("Server error. Check console.");
        return;
    }

    removePaidOrder();
    document.getElementById("table-item").innerHTML = "";
    paymentKH  = 0;
    paymentUSD = 0;
    calculateTotal();
    // alert("Transaction removed.");

    // this go back DineIn
    window.location.href = "../Navbar/DineIn.html";
    
}
// for confirmremovetransaion when click
async function confirmRemoveTransaction() {
    document.getElementById("removeTransactionModal").style.display = "none";
    await cancelTransaction();
}

// function removePaidOrder() {
//     // let orders = JSON.parse(localStorage.getItem("dineInOrders")) || [];
//     let orders = JSON.parse(localStorage.getItem(ordersKey())) || [];
//     orders = orders.filter(o => o.table !== selectedTable);
//     // localStorage.setItem("dineInOrders", JSON.stringify(orders));
//     localStorage.setItem(ordersKey(), JSON.stringify(orders));
// }
function removePaidOrder() {

    const storeId =
        localStorage.getItem("store_id") || "default";

    const key =
        `dineInOrders_${storeId}`;

    let orders =
        JSON.parse(localStorage.getItem(key)) || [];

    /*
     * Get the EXACT order that was opened.
     */
    const currentOrderId =
        localStorage.getItem("currentOrderId");

    console.log("=================================");
    console.log("REMOVE PAID ORDER");
    console.log("=================================");
    console.log("Current Order ID:", currentOrderId);
    console.log("Selected Table:", selectedTable);
    console.log("Orders Before:", orders);
    console.log("=================================");

    if (currentOrderId) {

        /*
         * REMOVE ONLY THIS EXACT ORDER.
         *
         * String() makes number/string IDs work correctly.
         *
         * This is also what protects Split Bill.
         */
        orders = orders.filter(
            o =>
                String(o.id) !==
                String(currentOrderId)
        );

    } else {

        /*
         * Safety fallback.
         *
         * Only remove a NORMAL order.
         *
         * NEVER remove split bills by table.
         */
        // TAKEAWAY-TABLE: only remove an order of the SAME type (Dine In vs Take Away)
        const payTake = /take/i.test(orderType || "");

        orders = orders.filter(
            o =>
                !(
                    String(o.table) ===
                    String(selectedTable) &&
                    !o.splitBill &&
                    /take/i.test(o.orderType || "") === payTake
                )
        );
    }

    localStorage.setItem(
        key,
        JSON.stringify(orders)
    );

    console.log("=================================");
    console.log("ORDERS AFTER PAYMENT");
    console.log("=================================");
    console.log(orders);
    console.log("=================================");

    /*
     * Clear the exact current order ID.
     */
    localStorage.removeItem(
        "currentOrderId"
    );
}

function resetAfterPayment() {
    document.getElementById("table-item").innerHTML = "";
    paymentKH = 0; paymentUSD = 0;
    keypadMode = null;
    display.innerText = "0";
    keypad.style.display = "none";
    calculateTotal();
}
// this block for the pop remevetransation
function openRemoveTransactionModal() {
    const rows = document.querySelectorAll("#table-item tr:not(.comment-row)");
    if (rows.length === 0) { alert("No order to remove."); return; }
    const totalUSD = parseFloat(document.getElementById("totalPriceUSD").innerText) || 0;
    // if (totalUSD <= 0) { alert("Nothing to remove — total is $0."); return; }
    document.getElementById("removeTransactionModal").style.display = "flex";
}

function cancelRemoveTransaction() {
    document.getElementById("removeTransactionModal").style.display = "none";
}


/* ══════════════════════════════════════════════════
   TAKEAWAY-UNIQUE: "table number already exist" message
══════════════════════════════════════════════════ */
        function showTableError() {
    const box = document.getElementById('display');

    box.style.border = "2px solid red";
    box.innerText = "0";

    let msg = document.getElementById('tableError');
    if (!msg) {
        msg = document.createElement('div');
        msg.id = 'tableError';
        msg.style.cssText =
            "color:red;font-size:14px;font-weight:600;" +
            "margin:-6px 0 12px 2px;text-align:left;";
        box.insertAdjacentElement('afterend', msg);
    }
    msg.innerText = "The table number already exist";
}

function clearTableError() {
    const box = document.getElementById('display');
    if (box) box.style.border = "";

    const msg = document.getElementById('tableError');
    if (msg) msg.remove();
}

/* ══════════════════════════════════════════════════
   KEYPAD
══════════════════════════════════════════════════ */
const KhpaymentInput = document.getElementById('cashKHPayment');
const UspaymentInput = document.getElementById('cashUSDPayment');
const keypad         = document.getElementById('keypad');
const display        = document.getElementById('display');
let currentInput     = null;

KhpaymentInput.addEventListener('click', () => {
    if (paymentKH > 0 ) { showPaymentSummary(); return; }
    keypadMode = "PAYMENT"; currentInput = KhpaymentInput;
    display.innerText = "0"; keypad.style.display = 'flex';
});

UspaymentInput.addEventListener('click', () => {
    if (paymentUSD > 0) { showPaymentSummary(); return; }
    keypadMode = "PAYMENT"; currentInput = UspaymentInput;
    display.innerText = "0"; keypad.style.display = 'flex';
});

document.querySelectorAll('.key').forEach(key => {
    key.addEventListener('click', () => {
        clearTableError();
        const val = key.innerText;
        if (key.classList.contains('del')) {
            display.innerText = display.innerText.slice(0, -1) || '0';
            return;
        }
        if (keypadMode === "TABLE" && val === ".") return;
        if (val === '.' && display.innerText.includes('.')) return;
        display.innerText = (display.innerText === '0' && val !== '.') ? val : display.innerText + val;
    });
});


document.getElementById('ok').addEventListener('click', () => {

    // TABLE
    if (keypadMode === "TABLE") {
        if (display.innerText === "0") {
            alert("Please enter table number");
            return;
        }

        // selectedTable = "Table " + display.innerText;
        // localStorage.setItem("selectedTable", selectedTable);
        const typedTable = "Table " + display.innerText;

        // TAKEAWAY-UNIQUE: one table number can only be in use once,
        // either in Dine In OR in Take Away (never both at the same time).
        // Typing the same table again in the SAME place still opens that order.
        const wantTakeAway = /take/i.test(orderType || "");

        const tableInUse =
            (JSON.parse(localStorage.getItem(ordersKey())) || []).find(
                o =>
                    String(o.table) === typedTable &&
                    /take/i.test(o.orderType || "") !== wantTakeAway
            );

        if (tableInUse) {
            showTableError();
            return;
        }

        selectedTable = typedTable;
        localStorage.setItem("selectedTable", selectedTable);

        keypad.style.display = "none";
        startOrderScreen();
        return;
    }

    // QTY
    if (keypadMode === "QTY" && selectedCell) {

        let qty = parseFloat(display.innerText) || 1;

        if (qty <= 0) qty = 1;

        selectedCell.innerText = qty;

        const row = selectedCell.parentElement;

        calculateRow(row);
        calculateTotal();

        keypad.style.display = "none";

        selectedCell = null;
        keypadMode = null;

        return;
    }

    // DISCOUNT
    if (keypadMode === "DISCOUNT" && selectedCell) {

        let discount = parseFloat(display.innerText) || 0;

        if (discount < 0) discount = 0;
        if (discount > 100) discount = 100;

        selectedCell.innerText = discount;

        const row = selectedCell.parentElement;

        calculateRow(row);
        calculateTotal();

        keypad.style.display = "none";

        selectedCell = null;
        keypadMode = null;

        return;
    }

    // PAYMENT
   if (keypadMode === "PAYMENT" && currentInput) {
        const amount = parseFloat(display.innerText) || 0;

        if (currentInput.id === "cashKHPayment") {
            paymentKH = amount;
            currentInput.value = amount;
        }

        if (currentInput.id === "cashUSDPayment") {
            paymentUSD = amount;
            currentInput.value = amount;
        }

        keypad.style.display = "none";
        calculateTotal(); // Recalculate totals and change/remainders
    }
});


// set row show all under item 
// for procode
async function verifyPromoCode(code) {
    code = code.trim();

    if (code === "") {
        alert("Please enter a promo code.");
        return;
    }

    try {
        const res = await fetch("http://localhost:3000/checkPromo", {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ code, db: localStorage.getItem("store_db") || "pos_db" })
        });

        const data = await res.json();

        if (!data.success) {
            /* show clear message when limit is reached */
            alert("❌ " + (data.message || "Invalid Promo Code"));
            return;
        }

        currentPromo = data;
        showPromoRow();   // show badge under item table 
        calculateTotal();
        closePromo();

    } catch (err) {
        console.error("Promo error:", err);
        alert("Server error checking promo code.");
    }
}

function showPromoRow() {
    const old = document.getElementById("promoRow");
    if (old) old.remove();

    if (!currentPromo) return;

    const table = document.getElementById("table-item");
    const row   = document.createElement("tr");
    row.id        = "promoRow";
    row.className = "promo-row";

    const cell    = document.createElement("td");
    cell.colSpan  = 7;

    const discText = currentPromo.type === "PERCENT"
        ? `-${currentPromo.value}%`
        : `-$${currentPromo.value.toFixed(2)}`;

    const remainText = (!currentPromo.remaining || currentPromo.remaining === "Unlimited")
    ? ""
    : ` &nbsp;|&nbsp; <span style="color:#e67e22;">Uses left: ${currentPromo.remaining}</span>`;

    cell.innerHTML = `
        <div style="padding:4px 10px;background:#e8f5e9;border-radius:6px;
                    font-size:12px;color:#2e7d32;display:flex;align-items:center;gap:8px;">
            🏷 <b>Promo:</b> ${currentPromo.code}
            &nbsp;|&nbsp;
            <span style="color:#c0392b;">${discText}</span>
            ${remainText}
            &nbsp;
            <span onclick="removePromo()"
                  style="cursor:pointer;color:#e74c3c;margin-left:auto;font-weight:bold;">
                ✕ Remove
            </span>
        </div>`;

    row.appendChild(cell);
    table.appendChild(row);
}

function removePromo() {
    currentPromo = null;
    const row = document.getElementById("promoRow");
    if (row) row.remove();
    calculateTotal();
}

    // for open keypaid promo code
    function openPromo() {
    document.getElementById("promoModal").style.display = "flex";
    }


        /* open modal and load all current items into Bill 1 */
    function openSplitBill() {
      const rows = document.querySelectorAll("#table-item tr:not(.comment-row):not(.promo-row)");
      if (rows.length === 0) { alert("No items to split."); return; }

     splitBill1 = [];
     splitBill2 = [];

    rows.forEach(row => {
        if (!row.cells || row.cells.length < 6) return;
        if (row.classList.contains("cancelled-row")) return;

        const name     = row.cells[0].innerText.trim();
        const size     = row.cells[1].innerText.trim();
        const qty      = parseInt(row.cells[2].innerText) || 1;
        const price    = parseFloat(row.cells[3].innerText) || 0;
        const discount = parseFloat(row.cells[4].innerText) || 0;
        const total    = parseFloat(row.cells[5].innerText) || 0;

        /* get comment from next row if exists */
        const nextRow = row.nextElementSibling;
        const comment = (nextRow && nextRow.classList.contains("comment-row"))
            ? nextRow.querySelector(".comment-text")?.innerText || ""
            : "";

        splitBill1.push({ name, size, qty, price, discount, total, comment, selected: false });
    });

    renderSplitBill();
    document.getElementById("splitBillModal").style.display = "flex";
 }

function closeSplitBill() {
    document.getElementById("splitBillModal").style.display = "none";
    splitBill1 = [];
    splitBill2 = [];
}

/* render both bill columns */
function renderSplitBill() {
    renderSplitList("split-bill1-list", splitBill1, 1);
    renderSplitList("split-bill2-list", splitBill2, 2);
    updateSplitTotals();
}

function renderSplitList(containerId, items, billNum) {
    const container = document.getElementById(containerId);

    if (billNum === 2 && items.length === 0) {
        container.innerHTML = `
            <div id="split-bill2-empty"
                 style="text-align:center; padding:30px 0; color:#94a3b8;">
                <div style="font-size:24px; margin-bottom:8px;">🧾</div>
                Select items from Bill 1 to move here
            </div>`;
        return;
    }

    container.innerHTML = items.map((item, i) => `
        <div onclick="toggleSplitSelect(${billNum}, ${i})"
             style="display:flex; justify-content:space-between; align-items:center;
                    padding:7px 8px; border-radius:8px; cursor:pointer; margin-bottom:4px;
                    background:${item.selected ? '#eff6ff' : 'transparent'};
                    border:1px solid ${item.selected ? '#93c5fd' : 'transparent'};">
            <div style="display:flex; align-items:center; gap:8px;">
                <input type="checkbox" ${item.selected ? 'checked' : ''}
                       onclick="event.stopPropagation(); toggleSplitSelect(${billNum}, ${i})"
                       style="width:14px; height:14px; accent-color:#2563eb;"/>
                <div>
                    <div style="font-weight:600; color:#1e293b; font-size:12px;">
                        ${item.name}
                    </div>
                    <div style="font-size:10px; color:#64748b;">
                        ${item.size} ×${item.qty}
                        ${item.comment ? '· 💬 ' + item.comment : ''}
                    </div>
                </div>
            </div>
            <div style="font-size:12px; font-weight:700; color:#1e293b;">
                $${item.total.toFixed(2)}
                ${item.discount > 0 ? `<span style="color:#e74c3c; font-size:10px;">(-${item.discount}%)</span>` : ''}
            </div>
        </div>
    `).join('');
}

/* toggle selection of an item */
 function toggleSplitSelect(billNum, index) {
    if (billNum === 1) {
        splitBill1[index].selected = !splitBill1[index].selected;
    } else {
        splitBill2[index].selected = !splitBill2[index].selected;
    }
    renderSplitBill();
 }

/* move selected items from Bill 1 → Bill 2 */
  function splitMoveToB2() {
    const selected = splitBill1.filter(i => i.selected);
    if (selected.length === 0) { alert("Select items to move to Bill 2."); return; }

    selected.forEach(item => {  
        splitBill2.push({ ...item, selected: false });
    });
    splitBill1 = splitBill1.filter(i => !i.selected);
    renderSplitBill();
}

/* move selected items from Bill 2 → Bill 1 */
function splitMoveToB1() {
    const selected = splitBill2.filter(i => i.selected);
    if (selected.length === 0) { alert("Select items to move back to Bill 1."); return; }

    selected.forEach(item => {
        splitBill1.push({ ...item, selected: false });
    });
    splitBill2 = splitBill2.filter(i => !i.selected);
    renderSplitBill();
}

/* update totals */
function updateSplitTotals() {
    const t1 = splitBill1.reduce((s, i) => s + i.total, 0);
    const t2 = splitBill2.reduce((s, i) => s + i.total, 0);
    document.getElementById("split-bill1-total").innerText = "$" + t1.toFixed(2);
    document.getElementById("split-bill2-total").innerText = "$" + t2.toFixed(2);
   }

  function confirmSplitBill() {
    if (splitBill1.length === 0) {
        alert("Bill 1 cannot be empty.");
        return;
    }
    if (splitBill2.length === 0) {
        alert("Bill 2 has no items. Select items to split.");
        return;
    }

    const storeId   = localStorage.getItem("store_id") || "default";
    const ordersKey = `dineInOrders_${storeId}`;
    const orders    = JSON.parse(localStorage.getItem(ordersKey)) || [];

    /* ── generate unique IDs for both bills ── */
    const now     = new Date();
    const pad     = v => String(v).padStart(2,'0');
    const dateStr = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
    const time    = now.getTime();

    const bill1Id = `${dateStr}-B1-${time}`;
    const bill2Id = `${dateStr}-B2-${time}`;

    /* ── Bill 1 — replace the current order in localStorage ── */
    const bill1Total = splitBill1.reduce((s,i) => s + i.total, 0);
    const bill1Order = {
        id:        bill1Id,
        table:     selectedTable,
        orderType: orderType,
        splitBill: 1,              /* mark as split bill 1 */
        items:     splitBill1.map(i => ({
            name:      i.name,
            size:      i.size,
            qty:       i.qty,
            price:     i.price,
            discount:  i.discount,
            total:     i.total,
            comment:   i.comment || "",
            cancelled: false
        })),
        total:     bill1Total,
        time:      new Date().toISOString()
    };

    /* ── Bill 2 — brand new order, same table ── */
    const bill2Total = splitBill2.reduce((s,i) => s + i.total, 0);
    const bill2Order = {
        id:        bill2Id,
        table:     selectedTable,
        orderType: orderType,
        splitBill: 2,              /* mark as split bill 2 */
        items:     splitBill2.map(i => ({
            name:      i.name,
            size:      i.size,
            qty:       i.qty,
            price:     i.price,
            discount:  i.discount,
            total:     i.total,
            comment:   i.comment || "",
            cancelled: false
        })),
        total:     bill2Total,
        time:      new Date().toISOString()
    };

    /* ── remove old order for this table, add both split bills ── */
    /* get the current order ID to remove the right one */
    const currentId = localStorage.getItem("currentOrderId");

    let filtered;
    if (currentId && orders.some(o => String(o.id) === String(currentId) && String(o.table) === String(selectedTable))) {
    /* remove only this specific order, keep other split bills */
    filtered = orders.filter(o => String(o.id) !== String(currentId));
    } else {
    /* fallback — remove by table (only non-split orders) */
    filtered = orders.filter(o => !(o.table === selectedTable && !o.splitBill));
    }

    filtered.push(bill1Order);
    filtered.push(bill2Order);
    localStorage.setItem(ordersKey, JSON.stringify(filtered));
    localStorage.removeItem("currentOrderId");

     closeSplitBill();

    /* ── go back to DineIn to show both cards ── */
    showShiftToast("✅ Bill split! Both bills ready to pay.");
    setTimeout(() => {
       if (
    orderType === "Take Away" ||
    orderType === "Takeaway"
    ) {

    window.location.href =
        "../Navbar/TakeAway.html";

    } else {

    window.location.href =
        "../Navbar/DineIn.html";
    }
    }, 800);
}   


document.getElementById('cancel').addEventListener('click', () => {
    clearTableError();
    keypad.style.display = 'none';
});