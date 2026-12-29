/* ============================================================
   Stock orders  (the "Order Stock Invoice" on the Inventory Report page)

   POST /api/stock-orders?db=<store>             save one order   { no, date, supplier, contact, note, lines:[{name, qty, cost}] }
   GET  /api/stock-orders?db=<store>&date=YYYY-MM-DD   every order placed on that date, newest first, with its lines

   Two tables are created automatically in each store database on first use:
   stock_orders (one row per invoice) and stock_order_items (one row per product line).
   ============================================================ */

const DB_NAME_OK = /^[a-zA-Z0-9_]+$/;
const DATE_OK = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LINES = 200;
const MAX_NUMBER = 10000000;

const CREATE_ORDERS_SQL = `
    CREATE TABLE IF NOT EXISTS stock_orders (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        invoice_no VARCHAR(40)  NOT NULL,
        order_date DATE         NOT NULL,
        supplier   VARCHAR(255) NOT NULL DEFAULT '',
        contact    VARCHAR(255) NOT NULL DEFAULT '',
        note       TEXT NULL,
        total      DECIMAL(12,2) NOT NULL DEFAULT 0,
        created_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY idx_stock_orders_date (order_date)
    ) CHARACTER SET utf8mb4
`;

const CREATE_ITEMS_SQL = `
    CREATE TABLE IF NOT EXISTS stock_order_items (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        order_id   INT           NOT NULL,
        name       VARCHAR(250)  NOT NULL,
        qty        DECIMAL(10,3) NOT NULL,
        cost       DECIMAL(12,4) NOT NULL DEFAULT 0,
        line_total DECIMAL(12,2) NOT NULL DEFAULT 0,
        KEY idx_stock_order_items_order (order_id)
    ) CHARACTER SET utf8mb4
`;

function isRealDate(str) {
    if (typeof str !== "string" || !DATE_OK.test(str)) return false;
    const d = new Date(str + "T00:00:00Z");
    return !isNaN(d) && d.toISOString().slice(0, 10) === str;   // rejects 2026-02-31 and similar
}

const money = (n) => Math.round(n * 100) / 100;

module.exports = function registerStockOrderRoutes(app, getStoreDb) {

    /* Opens the store database, makes sure both tables exist, then runs work(db, done). */
    function withOrderDb(req, res, work) {
        const dbName = req.query.db;
        if (!dbName || !DB_NAME_OK.test(dbName)) {
            return res.status(400).json({ error: "Invalid db name" });
        }
        const db = getStoreDb(dbName);
        const fail = (err) => {
            db.end();
            console.error("Stock order tables error:", err);
            res.status(500).json({ error: "Stock order tables are not available" });
        };
        db.query(CREATE_ORDERS_SQL, (err) => {
            if (err) return fail(err);
            db.query(CREATE_ITEMS_SQL, (err2) => {
                if (err2) return fail(err2);
                work(db, () => db.end());
            });
        });
    }

    // ── SAVE ONE ORDER ────────────────────────────────────
    app.post("/api/stock-orders", (req, res) => {
        const body = req.body || {};
        const no = String(body.no || "").trim().slice(0, 40);
        const supplier = String(body.supplier || "").trim().slice(0, 255);
        const contact = String(body.contact || "").trim().slice(0, 255);
        const note = String(body.note || "").trim().slice(0, 2000);

        if (!no) return res.status(400).json({ error: "Invoice number is missing" });
        if (!supplier) return res.status(400).json({ error: "Supplier name is required" });
        if (!isRealDate(body.date)) return res.status(400).json({ error: "Order date must look like 2026-12-20" });
        if (!Array.isArray(body.lines) || body.lines.length === 0) {
            return res.status(400).json({ error: "Add at least one item" });
        }
        if (body.lines.length > MAX_LINES) {
            return res.status(400).json({ error: "Too many items (max " + MAX_LINES + ")" });
        }

        const lines = [];
        for (const l of body.lines) {
            const name = String((l && l.name) || "").trim().slice(0, 250);
            const qty = Number(l && l.qty);
            const cost = Number(l && l.cost);
            if (!name) return res.status(400).json({ error: "Every item needs a name" });
            if (!(qty > 0) || qty > MAX_NUMBER) return res.status(400).json({ error: "Quantity must be more than 0 (" + name + ")" });
            if (!(cost >= 0) || cost > MAX_NUMBER) return res.status(400).json({ error: "Unit cost is not valid (" + name + ")" });
            lines.push({ name, qty, cost, line_total: money(qty * cost) });   // totals are always worked out here, never trusted from the browser
        }
        const total = money(lines.reduce((sum, l) => sum + l.line_total, 0));

        withOrderDb(req, res, (db, done) => {
            const rollback = (err, msg) => {
                db.rollback(() => {
                    done();
                    console.error("Save stock order error:", err);
                    res.status(500).json({ error: msg });
                });
            };

            db.beginTransaction((errTx) => {
                if (errTx) { done(); console.error(errTx); return res.status(500).json({ error: "Failed to save the order" }); }

                db.query(
                    "INSERT INTO stock_orders (invoice_no, order_date, supplier, contact, note, total) VALUES (?, ?, ?, ?, ?, ?)",
                    [no, body.date, supplier, contact, note, total],
                    (err, result) => {
                        if (err) return rollback(err, "Failed to save the order");
                        const orderId = result.insertId;
                        const rows = lines.map((l) => [orderId, l.name, l.qty, l.cost, l.line_total]);
                        db.query(
                            "INSERT INTO stock_order_items (order_id, name, qty, cost, line_total) VALUES ?",
                            [rows],
                            (err2) => {
                                if (err2) return rollback(err2, "Failed to save the order items");
                                db.commit((err3) => {
                                    if (err3) return rollback(err3, "Failed to save the order");
                                    done();
                                    res.status(201).json({ id: orderId, invoice_no: no, order_date: body.date, total });
                                });
                            }
                        );
                    }
                );
            });
        });
    });

    // ── LIST THE ORDERS OF ONE DATE ───────────────────────
    app.get("/api/stock-orders", (req, res) => {
        const date = req.query.date;
        if (!isRealDate(date)) return res.status(400).json({ error: "Pick a date (format 2026-12-20)" });

        withOrderDb(req, res, (db, done) => {
            const orderSql = `
                SELECT id, invoice_no, DATE_FORMAT(order_date, '%Y-%m-%d') AS order_date,
                       supplier, contact, note, total, DATE_FORMAT(created_at, '%H:%i') AS time
                FROM stock_orders
                WHERE order_date = ?
                ORDER BY id DESC`;
            db.query(orderSql, [date], (err, orders) => {
                if (err) {
                    done();
                    console.error("Load stock orders error:", err);
                    return res.status(500).json({ error: "Failed to load stock orders" });
                }
                if (!orders.length) { done(); return res.json([]); }

                const ids = orders.map((o) => o.id);
                db.query(
                    "SELECT order_id, name, qty, cost, line_total FROM stock_order_items WHERE order_id IN (?) ORDER BY id",
                    [ids],
                    (err2, items) => {
                        done();
                        if (err2) {
                            console.error("Load stock order items error:", err2);
                            return res.status(500).json({ error: "Failed to load stock order items" });
                        }
                        const byOrder = {};
                        items.forEach((i) => {
                            (byOrder[i.order_id] = byOrder[i.order_id] || []).push({
                                name: i.name, qty: Number(i.qty), cost: Number(i.cost), line_total: Number(i.line_total)
                            });
                        });
                        res.json(orders.map((o) => ({
                            id: o.id,
                            invoice_no: o.invoice_no,
                            order_date: o.order_date,
                            supplier: o.supplier,
                            contact: o.contact,
                            note: o.note || "",
                            total: Number(o.total),
                            time: o.time,
                            lines: byOrder[o.id] || []
                        })));
                    }
                );
            });
        });
    });
};
