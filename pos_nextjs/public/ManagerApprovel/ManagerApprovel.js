 // MANAGER PASSWORD 
        const modal = document.getElementById('managerModal');
        let pwd = "";
        const MAX_DIGITS = 6;
        // ═══════════════════════════════════════
          //SPLIT BILL
        // ═══════════════════════════════════════ 
        let splitBill1 = []; // items staying in bill 1
        let splitBill2 = []; // items moving to bill 2  

        // const VALID_PASSWORDS = ["1234", "4321", "0000"]; // old pasworod for login in code directly
    
        modal.addEventListener('click', function (e) {      // Number key
      if (e.target.classList.contains('num-btn') && !e.target.classList.contains('del-btn')) {
      appendDigit(e.target.dataset.val);
      }

     if (
       e.target.classList.contains('pwd-del-btn') ||
       e.target.closest('.pwd-del-btn') ||
       e.target.id === 'delBtn' ||
       e.target.closest('#delBtn')
      ) {
     deleteDigit();
    }
        // Confirm / Cancel
       if (e.target.id === 'loginConfirm' || e.target.closest('#loginConfirm')) confirmPassword();
       if (e.target.id === 'loginCancel' || e.target.closest('#loginCancel')) closeManagerModal();
    });

        function openManagerModal() {
            pwd = ""; updateDots();
            document.getElementById('pwdDisplay').classList.remove('error','shake');
            modal.style.display = "flex";
        }
        function closeManagerModal() { modal.style.display = "none"; pwd = ""; updateDots(); }
        function appendDigit(val)    { if (pwd.length >= MAX_DIGITS) return; pwd += val; updateDots(); }
        function deleteDigit()       { pwd = pwd.slice(0,-1); updateDots(); document.getElementById('pwdDisplay').classList.remove('error','shake'); }
        function updateDots()        { document.querySelectorAll('.pwd-dot').forEach((d,i) => d.classList.toggle('filled', i < pwd.length)); }


       function confirmPassword() {
    const managerPwd = localStorage.getItem("store_manager") || "";

    if (managerPwd === "") {
        alert("No manager password set for this store.");
        closeManagerModal();
        return;
    }

    if (pwd === managerPwd) {
        closeManagerModal();
        showSettingPage(2);
    } else {
        const disp = document.getElementById('pwdDisplay');
        disp.classList.add('error', 'shake');
        pwd = "";
        updateDots();
        setTimeout(() => disp.classList.remove('error', 'shake'), 500);
    }
}


        function showSettingPage(n) {
            document.getElementById("settingPage1").style.display = n === 1 ? "" : "none";
            document.getElementById("settingPage2").style.display = n === 2 ? "" : "none";
        }
        function backToSettingPage1()   { 
            showSettingPage(1); 
        }

        function goToTransactionRecord(){ 
            window.location.href = "/POS_SYSTEM/StransactionRecord/stransaction.html"; 
        }
        


async function handleReturnPayment() {
    //  Get invoiceID from URL ?view= param
    const params    = new URLSearchParams(window.location.search);
    const viewID    = params.get("view");

    if (!viewID) {
        alert("Please open a paid invoice first from Transaction Record.");
        return;
    }

    returnInvoiceData = null;
    document.getElementById('returnInfoBox').style.display     = 'none';
    document.getElementById('returnConfirmBtn').style.display  = 'none';
    document.getElementById('returnSearchError').style.display = 'none';
    document.getElementById('returnListBox').innerHTML         = '';
    document.getElementById('returnModal').style.display       = 'flex';

    try {
        // const res  = await fetch(`http://localhost:3000/api/invoice-detail/${viewID}`);
        // const dbName = localStorage.getItem("store_db") || "pos_db";
        const dbName = localStorage.getItem("store_db");

        if (!dbName) {
           alert("No store selected. Please log in again.");
           return;
        }
        const res = await fetch(`http://localhost:3000/api/invoice-detail/${viewID}?db=${dbName}`);
        const data = await res.json();

        if (!data || data.error) {
            document.getElementById('returnSearchError').textContent   = 'Invoice not found.';
            document.getElementById('returnSearchError').style.display = 'block';
            return;
        }
        if (data.status === 'RETURNED') {
            document.getElementById('returnSearchError').textContent   = 'This invoice has already been returned.';
            document.getElementById('returnSearchError').style.display = 'block';
            return;
        }
        if (data.status === 'DELETED') {
            document.getElementById('returnSearchError').textContent   = 'This invoice was deleted and cannot be returned.';
            document.getElementById('returnSearchError').style.display = 'block';
            return;
        }

        returnInvoiceData = data;

        document.getElementById('retInvoiceID').textContent = data.invoiceID || viewID;
        document.getElementById('retTable').textContent     = data.tableName || data.table || '-';
        document.getElementById('retTotal').textContent     = '$' + parseFloat(data.totalUSD || 0).toFixed(2);
        document.getElementById('retPayment').textContent   = data.paymentMethod || 'Cash';
        document.getElementById('retPayment').style.color   =
            (data.paymentMethod || '').toLowerCase().includes('aba') ? '#e67e22' : '#c0392b';

        document.getElementById('returnInfoBox').style.display    = 'block';
        document.getElementById('returnConfirmBtn').style.display = 'inline-block';

    } catch (e) {
        console.error(e);
        document.getElementById('returnSearchError').textContent   = 'Server error. Check console.';
        document.getElementById('returnSearchError').style.display = 'block';
    }
}

async function selectReturnInvoice(invoiceID) {
    const err = document.getElementById("returnSearchError");
    err.style.display = "none";

    const dbName = localStorage.getItem("store_db");

    if (!dbName) {
        err.textContent = "No store selected. Please log in again.";
        err.style.display = "block";
        return;
    }

    try {
        const res = await fetch(
            `http://localhost:3000/api/invoice-detail/${encodeURIComponent(invoiceID)}?db=${encodeURIComponent(dbName)}`
        );

        const data = await res.json();

        if (!res.ok || !data || data.error) {
            err.textContent = data?.error || "Invoice not found.";
            err.style.display = "block";
            return;
        }

        returnInvoiceData = data;

        document.getElementById("retInvoiceID").textContent =
            data.invoiceID || invoiceID;

        document.getElementById("retTable").textContent =
            data.tableName || data.table || "-";

        document.getElementById("retTotal").textContent =
            "$" + parseFloat(data.totalUSD || 0).toFixed(2);

        document.getElementById("retPayment").textContent =
            data.paymentMethod || "Cash";

        document.getElementById("retPayment").style.color =
            (data.paymentMethod || "").toLowerCase().includes("bank")
                ? "#e67e22"
                : "#c0392b";

        document.getElementById("returnListBox").style.display = "none";
        document.getElementById("returnInfoBox").style.display = "block";
        document.getElementById("returnConfirmBtn").style.display = "inline-block";

    } catch (e) {
        console.error("Select return invoice error:", e);
        err.textContent = "Could not load the invoice. Check the server and database.";
        err.style.display = "block";
    }
}


async function confirmReturn() {
    if (!returnInvoiceData) return;
    const invoiceID = returnInvoiceData.invoiceID;

    try {
        const res  = await fetch('http://localhost:3000/api/return-invoice', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            // body:    JSON.stringify({ invoiceID })
            body: JSON.stringify({ 
                     invoiceID,
                     db: localStorage.getItem("store_db") || "pos_db"
              })
        });
        const data = await res.json();

        if (!data.success) { alert('Return failed. Check server.'); return; }

        // send Telegram
        await fetch('http://localhost:3000/api/send-return-telegram', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify({
                invoice: {
                    ...returnInvoiceData,
                    telegram_token: localStorage.getItem("telegram_token") || "",
                    telegram_id:    localStorage.getItem("telegram_id")    || ""
                }
            })
        });

        document.getElementById('returnModal').style.display = 'none';
        returnInvoiceData = null;

        // go back to transaction record after return
        showShiftToast(`↩️ Invoice ${invoiceID} returned successfully.`);
        setTimeout(() => {
            window.location.href = "/POS_SYSTEM/StransactionRecord/stransaction.html";
        }, 1500);

    } catch (e) {
        console.error(e);
        alert('Server error. Check console.');
    }
}

       function closeReturnModal() {
        document.getElementById('returnModal').style.display = 'none';
        document.getElementById('returnListBox').style.display = 'block';
         returnInvoiceData = null;
        }

        // CLOSE SHIFT 
        function openCloseShiftConfirm() { 
            document.getElementById("closeShiftModal").classList.add("active"); 
        }
        function cancelCloseShift() { 
            document.getElementById("closeShiftModal").classList.remove("active");
         }

        async function confirmCloseShift() {
            document.getElementById("closeShiftModal").classList.remove("active");
            try {
             const res  = await fetch("http://localhost:3000/api/close-shift", { 
             method: "POST",
             headers: { "Content-Type": "application/json" },
             body:    JSON.stringify({ db: localStorage.getItem("store_db") || "pos_db" })
         });
        const data = await res.json();
        if (data.success) {
            showShiftToast(`✅ Shift closed — ${data.closed} transactions archived.`);
            setTimeout(() => {
                window.location.href = "/POS_SYSTEM/index.php";
            // }, 1500); 1500 for wait to move index.html
            },1500);
        } else {
            alert("Close shift failed.");
        }
      } catch (err) { console.error(err); alert("Server error."); }
  }

        function showShiftToast(msg) {
            const t = document.getElementById("shiftToast");
            t.textContent = msg; t.classList.add("show");
            setTimeout(() => t.classList.remove("show"), 3500);
        }

        document.getElementById("closeShiftModal").addEventListener("click", function(e) {
            if (e.target === this) cancelCloseShift();
        });

        // SETTING PAGE 1
        function handleComment() {
            const selected = document.querySelector(".selected-row");
            if (!selected) { alert("Please select an item first!"); return; }
            document.getElementById("commentModal").style.display = "flex";
        }

        function handlePromoCode()  {
             openPromo(); 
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
if (currentId) {
    /* remove only this specific order, keep other split bills */
    filtered = orders.filter(o => o.id !== currentId);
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
        window.addEventListener("message", function(e) {
            if (e.data && e.data.type === "CLOSE_COMMENT") {
                document.getElementById("commentModal").style.display = "none";
                }
     });