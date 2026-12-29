/* ══════════════════════════════════════════════════════════════
   CustomerDisplayPublisher.js   (NEW file - NewScript.js is not changed)

   Sends what is on the cashier screen to the customer screen
   (/customer-display):  items, totals, cash received, the Bakong QR
   and the payment result.

   It only READS the page and wraps three of your functions so it can
   see when something happens. Your functions still run exactly as before:
       openBakongQR()      -> remember the QR text + the time it was shown
       removePaidOrder()   -> a payment was finished  ("Thank you" screen)
       cancelTransaction() -> a REMOVE, so it must not show "Thank you"

   Two ways to reach the customer screen (both are used at the same time):
     1. BroadcastChannel : another TAB / WINDOW of this same browser (instant)
     2. /customer-link   : a tablet or another laptop (Next.js relay, SSE)

   Load order in page.tsx:
     NewScript.js -> AutoSaveOrder.js -> CustomerDisplayPublisher.js -> ManagerApprovel.js
══════════════════════════════════════════════════════════════ */
(function () {

    /* paid / deleted invoice view (?view= / ?deleted=) is read-only: nothing to show */
    var q = new URLSearchParams(window.location.search);
    if (q.get("view") || q.get("deleted")) return;

    /* ---- settings you may change ---- */
    var QR_EXPIRE_SEC = 180;      /* the customer screen says "QR expired" after this many seconds. Set it like your Bakong QR */
    var CHANNEL       = "mt-customer-display";
    var LINK_URL      = "/customer-link";
    var KH_RATE       = 4000;     /* same rate as NewScript.js */

    var sid = Math.random().toString(36).slice(2) + Date.now().toString(36);   /* this page load */
    var seq = 0;

    /* ---------- the secret that lets only THIS cashier screen publish to the relay ---------- */
    function linkKey() {
        try {
            var k = localStorage.getItem("customerLinkKey");
            if (!k || k.length < 16) {
                var a = new Uint8Array(24);
                crypto.getRandomValues(a);
                k = Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
                localStorage.setItem("customerLinkKey", k);
            }
            return k;
        } catch (e) {
            return "session-" + sid + "-0000000000";
        }
    }

    var bc = null;
    try { bc = new BroadcastChannel(CHANNEL); } catch (e) { }

    var relayWarned = false;
    function postRelay(snap) {
        try {
            fetch(LINK_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ key: linkKey(), db: storeDb(), snapshot: snap }),
                keepalive: true
            }).then(function (r) {
                if (r.status === 403 && !relayWarned) {
                    relayWarned = true;
                    console.warn("CustomerDisplay: another cashier screen owns the link. Restart `npm start` to reset it.");
                }
            }).catch(function () { /* relay not running: tabs still work through BroadcastChannel */ });
        } catch (e) { }
    }

    /* ---------- helpers ---------- */
    function num(s) {
        var n = parseFloat(String(s == null ? "" : s).replace(/[^0-9.\-]/g, ""));
        return isNaN(n) ? 0 : n;
    }
    function el(id) { return document.getElementById(id); }
    function text(id) { var e = el(id); return e ? e.innerText.trim() : ""; }

    function readItems() {
        var items = [];
        document.querySelectorAll("#table-item tr").forEach(function (row) {
            if (row.classList.contains("comment-row")) return;
            if (row.classList.contains("promo-row")) return;
            if (row.classList.contains("cancelled-row")) return;      /* the customer does not need cancelled rows */
            if (!row.cells || row.cells.length < 6) return;
            var c = row.cells;
            items.push({
                name: c[0].innerText.trim(),
                size: c[1].innerText.trim(),
                qty: num(c[2].innerText),
                price: num(c[3].innerText),
                discount: num(c[4].innerText),
                total: num(c[5].innerText)
            });
        });
        return items;
    }

    function tableLabel() {
        var t = (typeof selectedTable !== "undefined" && selectedTable) ? String(selectedTable) : "";
        var take = /take/i.test((typeof orderType !== "undefined" && orderType) || "");
        if (take) return "Take Away" + (t && t !== "No Table" ? " · " + t : "");
        return t && t !== "No Table" ? t : "";
    }

    function cashPaid() {
        var usd = (typeof paymentUSD !== "undefined" && paymentUSD) || 0;
        var kh = (typeof paymentKH !== "undefined" && paymentKH) || 0;
        return { usd: usd, kh: kh };
    }

    /* ---------- the Bakong QR ---------- */
    var qr = null;      /* { text, img, amount, startedAt } */

    function qrFromModal() {
        var c = el("bakongQRContainer");
        if (!c) return "";
        var cv = c.querySelector("canvas");
        if (cv) { try { return cv.toDataURL("image/png"); } catch (e) { } }
        var im = c.querySelector("img");
        return (im && im.src) || "";
    }

    /* the picture in the cashier popup is only 280 px; make a sharp 560 px one for the big screen */
    function bigQr(qrText) {
        try {
            if (typeof QRCode === "undefined") throw new Error("no QRCode");
            var h = document.createElement("div");
            h.style.cssText = "position:fixed;left:-9999px;top:0;";
            document.body.appendChild(h);
            new QRCode(h, { text: qrText, width: 560, height: 560 });
            var cv = h.querySelector("canvas");
            var url = cv ? cv.toDataURL("image/png") : "";
            if (!url) { var im = h.querySelector("img"); url = im ? im.src : ""; }
            h.remove();
            return url || qrFromModal();
        } catch (e) {
            return qrFromModal();
        }
    }

    function qrModalOpen() {
        var m = el("bakongQRModal");
        return !!m && m.style.display === "flex";
    }

    /* ---------- build a snapshot ---------- */
    function storeName() {                 /* saved by the login page from the database (Database_Selection.store_name) */
        try { return localStorage.getItem("store_name") || ""; } catch (e) { return ""; }
    }

    function storeDb() {                   /* the store id (login): the customer screen shows THIS store's banners */
        try { return localStorage.getItem("store_db") || ""; } catch (e) { return ""; }
    }

    function base(state) {
        return {
            v: 1, sid: sid, seq: ++seq, ts: Date.now(),
            state: state,
            store: storeName(),
            db: storeDb(),
            screen: el("table-item") ? "order" : "standby",     /* New Order page = "order", every other page = "standby" */
            table: tableLabel(),
            items: [], subtotal: 0, discount: 0, total: 0, totalKH: 0,
            pay: { usd: 0, kh: 0 },
            expireSec: QR_EXPIRE_SEC
        };
    }

    function fill(s) {
        s.items = readItems();
        s.subtotal = num(text("subTotal"));
        s.discount = num(text("discount"));
        s.total = num(text("totalPriceUSD"));
        s.totalKH = Math.round(s.total * KH_RATE);
        s.pay = cashPaid();
        return s;
    }

    function compute() {
        var s = base("idle");
        fill(s);

        if (qrModalOpen()) {
            if (!qr) {   /* fallback if openBakongQR could not be wrapped */
                qr = { text: "", img: qrFromModal(), amount: num(text("bakongAmount")), startedAt: Date.now() };
            }
            s.state = "scan";
            s.qr = { img: qr.img, amount: qr.amount || s.total };
            if (/success/i.test(text("bakongPaymentStatus"))) {
                s = paidSnapshot();                 /* the customer paid: show it at once */
            }
            return s; 
        }

        qr = null;
        s.state = s.items.length ? "order" : "idle";
        return s;
    }

    /* The moment a payment is seen, the order is copied and FROZEN. Your code clears the order a few
       milliseconds later, and the thank-you screen must still show the real amount. */
    var frozen = null;      /* { snap, at } */
    function frozenValid() { return !!frozen && Date.now() - frozen.at < 15000; }

    function paidSnapshot() {
        if (frozenValid()) return frozen.snap;
        var s = fill(base("paid"));
        var paid = s.pay.usd + s.pay.kh / KH_RATE;
        s.method = (qr || qrModalOpen()) ? "qr" : (paid > 0 ? "cash" : "card");
        if (s.method === "cash" && paid >= s.total && s.total > 0) {
            s.changeUSD = +(paid - s.total).toFixed(2);
            s.changeKH = Math.round((paid - s.total) * KH_RATE);
        }
        frozen = { snap: s, at: Date.now() };
        return s;
    }

    /* ---------- send (only when something really changed) ---------- */
    var lastSig = "";
    var timer = null;

    function sigOf(s) {
        var c = {};
        for (var k in s) if (k !== "seq" && k !== "ts") c[k] = s[k];
        return JSON.stringify(c);
    }

    function deliver(s) {
        if (s.qr && qr) s.qr.ageMs = Date.now() - qr.startedAt;     /* so the screen can continue the countdown */
        if (bc) { try { bc.postMessage(s); } catch (e) { } }
        postRelay(s);
    }

    function publish(force) {
        var s = compute();
        var sig = sigOf(s);
        if (!force && sig === lastSig) return;
        lastSig = sig;
        deliver(s);
    }

    function schedule() {
        clearTimeout(timer);
        timer = setTimeout(function () {
            try { publish(false); } catch (e) { console.error("CustomerDisplay:", e); }
        }, 120);
    }

    /* ---------- wrap three of your functions (they still run exactly as before) ---------- */
    function wrap(name, make) {
        var orig = window[name];
        if (typeof orig !== "function" || orig.__cdWrapped) return;
        var w = make(orig);
        w.__cdWrapped = true;
        window[name] = w;
    }

    wrap("openBakongQR", function (orig) {
        return function (qrString, md5, amount) {
            try {
                frozen = null;                                  /* a new payment starts */
                qr = { text: qrString, img: "", amount: Number(amount) || 0, startedAt: Date.now() };
                qr.img = bigQr(qrString);
            } catch (e) { console.error("CustomerDisplay openBakongQR:", e); }
            var r = orig.apply(this, arguments);
            schedule();
            return r;
        };
    });

    var voiding = false;      /* a REMOVE TRANSACTION is not a payment */
    wrap("cancelTransaction", function (orig) {
        return async function () {
            voiding = true;
            try { return await orig.apply(this, arguments); }
            finally { voiding = false; }
        };
    });

    wrap("removePaidOrder", function (orig) {
        return function () {
            if (!voiding) {
                try {
                    var already = frozenValid();               /* the QR status line may have sent it already */
                    var s = paidSnapshot();
                    if (!already) { lastSig = sigOf(s); deliver(s); }
                } catch (e) { console.error("CustomerDisplay paid:", e); }
            }
            return orig.apply(this, arguments);
        };
    });

    /* ---------- watch the cashier screen ---------- */
    function watch(node, opts) {
        if (!node) return;
        new MutationObserver(schedule).observe(node, opts);
    }

    function start() {
        watch(el("table-item"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
        ["subTotal", "discount", "totalPriceUSD", "totalPriceKh", "changeUSD", "bakongPaymentStatus", "bakongAmount"].forEach(function (id) {
            watch(el(id), { childList: true, characterData: true, subtree: true });
        });
        watch(el("bakongQRContainer"), { childList: true });
        watch(el("bakongQRModal"), { attributes: true, attributeFilter: ["style"] });

        /* leaving this page (Back, Logout, F5, after paying): the customer screen goes back to the welcome screen */
        window.addEventListener("pagehide", function () {
            var s = base("idle");
            s.table = "";
            s.screen = "standby";
            deliver(s);
        });

        publish(true);
        setTimeout(function () { publish(false); }, 700);   /* after NewScript.js has opened the table */

        /* heartbeat: tells the customer screen "the cashier is still here". If it stops (browser closed,
           PC off) the customer screen goes back to the banner by itself. */
        setInterval(function () {
            try { publish(true); } catch (e) { }
        }, 20000);
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();

})();