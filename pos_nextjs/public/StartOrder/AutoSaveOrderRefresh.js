/* ══════════════════════════════════════════════════════════════
   AutoSaveOrder.js   (NEW file - NewScript.js is not changed)

   Keeps the order screen when you REFRESH the page (F5 / Ctrl+R):
   items, qty, discount, comments, cancelled rows, promo code and the
   cash amounts typed for payment.

   How it works
   - every change on the order screen is copied (a few ms later) into a
     small "draft" in localStorage:   orderDraft_<store_id>
   - after a REFRESH the draft is put back on the screen
   - Back / payment / remove transaction empty the screen, so the draft is deleted too
   - opening the screen normally (New, Edit, Back) never uses an old draft,
     it always starts from the saved orders like before

   Load order in page.tsx:  NewScript.js  ->  AutoSaveOrder.js  ->  ManagerApprovel.js
══════════════════════════════════════════════════════════════ */
(function () {

    /* paid / deleted invoice view (?view= / ?deleted=) is read-only: nothing to keep */
    var q = new URLSearchParams(window.location.search);
    if (q.get("view") || q.get("deleted")) return;

    var nav = performance.getEntriesByType("navigation")[0];
    var isReload = !!nav && nav.type === "reload";

    function draftKey() {
        return "orderDraft_" + (localStorage.getItem("store_id") || "default");
    }

    /* not a refresh -> an old draft must never come back */
    if (!isReload) {
        try { localStorage.removeItem(draftKey()); } catch (e) { }
    }

    var ready = false;     /* true after the draft was restored */
    var lastJson = "";
    var timer = null;

    /* ---------- read the order from the screen (same idea as saveUnpaidOrder) ---------- */
    function readRows() {
        var items = [];
        document.querySelectorAll("#table-item tr").forEach(function (row) {
            if (row.classList.contains("comment-row")) return;
            if (row.classList.contains("promo-row")) return;
            if (!row.cells || row.cells.length < 6) return;

            var c = row.cells;
            var comment = "";
            var next = row.nextElementSibling;
            if (next && next.classList.contains("comment-row")) {
                var div = next.querySelector(".comment-text");
                if (div) comment = div.innerText.replace(/^💬\s*/, "").trim();
            }

            items.push({
                name: c[0].innerText,
                size: c[1].innerText,
                qty: c[2].innerText,
                price: c[3].innerText,
                discount: c[4].innerText,
                total: c[5].innerText,
                category: row.dataset.category || "",
                cancelled: row.classList.contains("cancelled-row"),
                comment: comment
            });
        });
        return items;
    }

    function save() {
        if (!ready) return;
        try {
            var items = readRows();

            /* empty screen = order finished (Back / paid / removed) -> no draft */
            if (items.length === 0) {
                localStorage.removeItem(draftKey());
                lastJson = "";
                return;
            }

            var json = JSON.stringify({
                table: selectedTable || null,
                orderType: orderType || "Dine In",
                items: items,
                promo: currentPromo || null,
                paymentKH: paymentKH || 0,
                paymentUSD: paymentUSD || 0
            });

            if (json === lastJson) return;
            lastJson = json;
            localStorage.setItem(draftKey(), json);

        } catch (e) {
            console.error("AutoSaveOrder save:", e);
        }
    }

    function saveSoon() {
        clearTimeout(timer);
        timer = setTimeout(save, 200);
    }

    /* ---------- put the draft back on the screen ---------- */
    function isTake(t) { return /take/i.test(t || ""); }

    function restore() {
        var raw = localStorage.getItem(draftKey());
        if (!raw) return;

        var d;
        try { d = JSON.parse(raw); } catch (e) { return; }
        if (!d || !Array.isArray(d.items) || d.items.length === 0) return;

        /* the order screen must be open for the SAME table and type */
        var container = document.getElementById("orderContainer");
        if (!container || container.style.display !== "flex") return;
        if (String(d.table || "") !== String(selectedTable || "")) return;
        if (isTake(d.orderType) !== isTake(orderType)) return;

        var tbody = document.getElementById("table-item");
        tbody.innerHTML = "";

        d.items.forEach(function (i) {
            addItem(i.name, i.size, parseFloat(i.price), i.category || "", i.comment || "");

            var rows = tbody.querySelectorAll("tr:not(.comment-row):not(.promo-row)");
            var row = rows[rows.length - 1];
            if (!row) return;

            row.cells[2].innerText = i.qty;
            row.cells[4].innerText = i.discount || 0;

            if (i.cancelled) {
                row.classList.add("cancelled-row");
                var next = row.nextElementSibling;
                if (next && next.classList.contains("comment-row")) next.style.opacity = "0.4";
            }

            calculateRow(row);
        });

        if (d.promo) {
            currentPromo = d.promo;
            showPromoRow();
        }

        paymentKH = d.paymentKH || 0;
        paymentUSD = d.paymentUSD || 0;

        calculateTotal();
    }

    /* ---------- start watching ---------- */
    function start() {
        ready = true;

        var obs = new MutationObserver(saveSoon);
        var tbody = document.getElementById("table-item");
        if (tbody) {
            obs.observe(tbody, {
                childList: true, subtree: true, characterData: true,
                attributes: true, attributeFilter: ["class"]
            });
        }
        /* calculateTotal() rewrites these every time the cash amounts change */
        var chg = document.getElementById("changeUSD");
        if (chg) obs.observe(chg, { childList: true, characterData: true, subtree: true });

        /* a refresh right after a change: save at once */
        window.addEventListener("pagehide", save);
        window.addEventListener("beforeunload", save);

        save();
    }

    /* run after your own window.onload (which opens the table / loads the saved order) */
    var prevOnload = window.onload;
    window.onload = function (ev) {
        if (typeof prevOnload === "function") prevOnload.call(window, ev);
        try { if (isReload) restore(); } catch (e) { console.error("AutoSaveOrder restore:", e); }
        start();
    };

})();