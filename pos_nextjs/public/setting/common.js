/* ============================================================
   Shared helpers for the Settings pages (loaded FIRST on every page).
   One place for: the API address, the store database, safe HTML,
   fetch + error handling, and the low-stock threshold.
   ============================================================ */
window.POS = (function () {
    'use strict';

    /* '' = same address as the page. Next.js forwards /api/* to the Express server
       (see rewrites in next.config.ts), so this also works from a tablet or another PC.
       Only set a full address here (e.g. 'http://192.168.1.10:3000') if you serve the
       page from somewhere that does not proxy /api. */
    var API_BASE = '';

    var DEFAULT_LOW_STOCK = 5;

    function db() {
        return localStorage.getItem('store_db') || '';
    }

    /* Manager approval: the popup on the Settings button (src/app/components/ManagerGate.tsx) saves
       "approved until <time>" for this tab. Typing the address of a settings page, a bookmark or the
       Back button must not skip it, so every settings page checks it too. */
    var MANAGER_KEY = 'manager_ok_until';
    var MANAGER_MINUTES = 30;
    function managerOk() {
        var t = parseInt(sessionStorage.getItem(MANAGER_KEY), 10);
        return isFinite(t) && t > Date.now();
    }
    function requireManager() {
        if (managerOk()) {   // every use renews the 30 minutes
            sessionStorage.setItem(MANAGER_KEY, String(Date.now() + MANAGER_MINUTES * 60000));
            return true;
        }
        window.location.replace('/dine-in');   // click Settings there to get the manager popup
        return false;
    }

    /* Settings pages are useless without manager approval and a store: nothing is loaded otherwise. */
    function requireStore() {
        if (!requireManager()) return false;
        if (db()) return true;
        var t = document.getElementById('toast');
        if (t) { t.textContent = 'No store selected - please log in first.'; t.className = 'toast show error'; }
        setTimeout(function () { window.location.href = '/login'; }, 1500);
        return false;
    }

    /* POS.url('/api/products', { foo: 1 })  ->  /api/products?db=<store>&foo=1 */
    function url(path, params) {
        var q = new URLSearchParams({ db: db() });
        Object.keys(params || {}).forEach(function (k) { q.set(k, params[k]); });
        return API_BASE + path + '?' + q.toString();
    }

    /* fetch + JSON + one clear Error message (the server's own "error" text when it sends one) */
    async function api(path, options, params) {
        var res;
        try {
            res = await fetch(url(path, params), options);
        } catch (e) {
            throw new Error('Cannot reach the server. Is the POS server running?');
        }
        var data = null;
        try { data = await res.json(); } catch (e) { /* empty / non-JSON body */ }
        if (!res.ok) {
            throw new Error((data && data.error) || ('Server returned ' + res.status));
        }
        return data;
    }

    function json(method, body) {
        return { method: method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
    }

    function escapeHtml(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    /* Low-stock threshold: one number per store, edited on the Inventory page,
       used by Inventory and Inventory Report. */
    function lowStock() {
        var v = parseFloat(localStorage.getItem('low_stock_threshold_' + db()));
        return isFinite(v) && v >= 0 ? v : DEFAULT_LOW_STOCK;
    }
    function setLowStock(n) {
        localStorage.setItem('low_stock_threshold_' + db(), String(n));
    }

    return {
        db: db, requireManager: requireManager, requireStore: requireStore, url: url, api: api, json: json,
        escapeHtml: escapeHtml, lowStock: lowStock, setLowStock: setLowStock
    };
})();
