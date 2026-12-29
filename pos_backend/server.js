// require("dotenv").config({
//     path: "../bakong_backend/.env"
// });
require("dotenv").config();

const express = require("express");
const mysql   = require("mysql2");
const cors    = require("cors");
const https   = require("https");
const path    = require("path");

const app = express();

app.use(cors());
app.use(express.json({ limit: "12mb" })); // banner images are sent as base64

app.use(express.static("test"));
app.use(express.static(path.join(__dirname, "/..")));

// ═══════════════════════════════════════
//  TELEGRAM CONFIG
// ═══════════════════════════════════════
// Default fallback if store has no Telegram configured 
// Set to "" to disable Telegram for stores without credentials 
const TELEGRAM_TOKEN    = "";   // empty = no fallback
const TELEGRAM_CHAT_IDS = [];  // empty = no fallback

// ═══════════════════════════════════════
//  MAIN DB — login + cross-store queries
// ═══════════════════════════════════════
const mainDb = mysql.createConnection({
    host:     process.env.DB_HOST,
    port:     Number(process.env.DB_PORT),
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.MAIN_DB
});

mainDb.connect(err => {
    if (err) console.log("main_db connection failed:", err);
    else     console.log("✅ Connected to main_db");
});

// ═══════════════════════════════════════
//  HELPER — get a connection for a store DB
//  All invoice/transaction queries use this
// ═══════════════════════════════════════
function getStoreDb(dbName) {
    if (!dbName || !/^[a-zA-Z0-9_]+$/.test(dbName)) {
        // dbName = "pos_db"; // fallback
        dbName = process.env.DEFAULT_STORE_DB;
    }
    return mysql.createConnection({
         host:     process.env.DB_HOST,
         port:     Number(process.env.DB_PORT),
         user:     process.env.DB_USER,
         password: process.env.DB_PASSWORD,
         database: dbName
    });
}

// ═══════════════════════════════════════
//  BANNERS (idle-screen advertising images) - see bannerRoutes.js
// ═══════════════════════════════════════
require("./bannerRoutes")(app, getStoreDb);

// ═══════════════════════════════════════
//  STOCK ORDERS (Inventory Report > Order Stock Invoice) - see stockOrderRoutes.js
// ═══════════════════════════════════════
require("./stockOrderRoutes")(app, getStoreDb);

// ═══════════════════════════════════════
//  LOGIN
// ═══════════════════════════════════════
app.post("/api/login", (req, res) => {
    const { store_id, password } = req.body;
     const sql = `
        SELECT store_id, store_name, name_db, Telegram_token, Telegram_ID, store_manager
        FROM Database_Selection
        WHERE store_id = ? AND store_password = ?
        LIMIT 1
    `;

    mainDb.query(sql, [store_id, password], (err, result) => {
        if (err) {
            console.error("Login error:", err);
            return res.json({ success: false, message: "Server error" });
        }
        if (result.length === 0) {
            return res.json({ success: false, message: "Wrong Shop ID or Password!" });
        }
        const store = result[0];
        
        res.json({
            success:        true,
            store_id:       store.store_id,
            store_name:     store.store_name,
            name_db:        store.name_db,
            telegram_token: store.Telegram_token || "",
            telegram_id:    store.Telegram_ID    || "",
            store_manager:  String(store.store_manager || "")
        });
    });
});

// ═══════════════════════════════════════
//  GET PRODUCTS  (store-aware)
// ═══════════════════════════════════════
// app.get("/api/products", (req, res) => {
//     const dbName = req.query.db || "pos_db";
//     if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
//         return res.status(400).json({ error: "Invalid db name" });
//     }
//     const sql = `SELECT * FROM \`${dbName}\`.Products ORDER BY category, name`;
//     mainDb.query(sql, (err, result) => {
//         if (err) { console.error("Products error:", err); return res.status(500).json(err); }
//         res.json(result);
//     });
// });
app.get("/api/products", (req, res) => {

    const dbName = req.query.db;

    if (!dbName) {
        return res.status(400).json({
            error: "Store database is required."
        });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({
            error: "Invalid db name"
        });
    }

    const sql = `
        SELECT
            p.id,
            p.name,
            p.size,
            p.price,
            p.product_amount,
            p.category_id,
            c.category_name AS category
        FROM \`${dbName}\`.products p
        LEFT JOIN \`${dbName}\`.category c
            ON p.category_id = c.category_id
        ORDER BY c.category_name, p.name, p.size
    `;

    mainDb.query(sql, (err, result) => {

        if (err) {

            console.error(
                "Products error:",
                err
            );

            return res.status(500).json({
                error: err.message
            });
        }

        res.json(result);
    });
});

// ═══════════════════════════════════════
//  ADD PRODUCT  (store-aware)
// ═══════════════════════════════════════
app.post('/api/products', (req, res) => {
    const dbName = req.query.db || req.body.db ;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const db = getStoreDb(dbName);

    const { name, size, category, price } = req.body;
    if (!name || !size || !category || price === undefined) {
        db.end();
        return res.status(400).json({ error: "Missing name, size, category, or price" });
    }

    // Resolve category_name -> category_id, then insert the product
    const insertSql = `
        INSERT INTO products (name, size, price, category_id)
        SELECT ?, ?, ?, category_id
        FROM category
        WHERE category_name = ?
    `;

    db.query(insertSql, [name, size, parseFloat(price), category], (err, result) => {
        db.end();
        if (err) {
            console.error("Database insert error:", err);
            return res.status(500).json({ error: "Failed to save product to database" });
        }
        if (result.affectedRows === 0) {
            return res.status(400).json({ error: `Category "${category}" does not exist` });
        }

        // Send back the newly created product
        res.status(201).json({
            id: result.insertId,
            name,
            size,
            category,
            price: parseFloat(price)
        });
    });
});
 
// ═══════════════════════════════════════
//  DELETE PRODUCT  (store-aware)
// ═══════════════════════════════════════
app.delete('/api/products/:id', (req, res) => {
    const dbName = req.query.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const productId = req.params.id;
    const db = getStoreDb(dbName);

    db.query(`DELETE FROM products WHERE id = ?`, [productId], (err, result) => {
        db.end();
        if (err) {
            console.error("Database delete error:", err);
            return res.status(500).json({ error: "Failed to delete product" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: "Product not found" });
        }
        res.json({ success: true, id: Number(productId) });
    });
});

// ═══════════════════════════════════════
//  UPDATE PRODUCT  (store-aware)
// ═══════════════════════════════════════
app.put('/api/products/:id', (req, res) => {
    const dbName = req.query.db || req.body.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const productId = req.params.id;
    const db = getStoreDb(dbName);

    const { name, size, category, price } = req.body;
    if (!name || !size || !category || price === undefined) {
        db.end();
        return res.status(400).json({ error: "Missing name, size, category, or price" });
    }

    // Resolve category_name -> category_id, then update the product
    const updateSql = `
        UPDATE products p
        JOIN category c ON c.category_name = ?
        SET p.name = ?, p.size = ?, p.price = ?, p.category_id = c.category_id
        WHERE p.id = ?
    `;

    db.query(updateSql, [category, name, size, parseFloat(price), productId], (err, result) => {
        db.end();
        if (err) {
            console.error("Database update error:", err);
            return res.status(500).json({ error: "Failed to update product" });
        }
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: `Product not found, or category "${category}" does not exist` });
        }

        res.json({
            id: Number(productId),
            name,
            size,
            category,
            price: parseFloat(price)
        });
    });
});
//==================================
// get amount of product from API
//==================================
// Body: { add: n }             -> stock = stock + n   (one SQL statement, safe with several tablets;
//                                    n may be negative to remove stock, the result never goes below 0)
//       { product_amount: n }  -> stock = n           (stock-take / correction)
// Always answers with the stock that is now in the database.
app.put("/api/products/:id/amount", (req, res) => {
    const dbName = req.query.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid product id" });

    const hasAdd = req.body.add !== undefined;
    const value  = Number(hasAdd ? req.body.add : req.body.product_amount);
    if (!isFinite(value) || (!hasAdd && value < 0) || Math.abs(value) > 1e9) {
        return res.status(400).json({ error: "Invalid amount" });
    }

    const db  = getStoreDb(dbName);
    const sql = hasAdd
        ? "UPDATE products SET product_amount = GREATEST(COALESCE(product_amount, 0) + ?, 0) WHERE id = ?"
        : "UPDATE products SET product_amount = ? WHERE id = ?";

    db.query(sql, [value, id], (err, result) => {
        if (err) {
            db.end();
            console.error("Update amount error:", err);
            return res.status(500).json({ error: "Failed to update stock" });
        }
        if (result.affectedRows === 0) {
            db.end();
            return res.status(404).json({ error: "Product not found" });
        }
        db.query("SELECT product_amount FROM products WHERE id = ?", [id], (err2, rows) => {
            db.end();
            if (err2 || !rows.length) {
                console.error("Read amount error:", err2);
                return res.status(500).json({ error: "Stock saved, but could not read it back" });
            }
            res.json({ id, product_amount: Number(rows[0].product_amount) });
        });
    });
});
// ═══════════════════════════════════════
//  STOCK  (table `stock`: id, name, size, qty, exp_date)  - used by the Inventory page
// ═══════════════════════════════════════
app.get("/api/stock", (req, res) => {
    const dbName = req.query.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const sql = `
        SELECT id, name, size, qty, DATE_FORMAT(exp_date, '%Y-%m-%d') AS exp_date
        FROM \`${dbName}\`.stock
        ORDER BY name, size, exp_date IS NULL, exp_date
    `;
    mainDb.query(sql, (err, rows) => {
        if (err) {
            console.error("Stock list error:", err);
            return res.status(500).json({ error: err.message });
        }
        res.json(rows.map(r => ({ ...r, qty: r.qty === null ? 0 : Number(r.qty) })));
    });
});

// Add / update a stock item from the "Add Stock Item" form
// Body: { mode: "new" | "update", name, size, qty, exp_date? }
// The same name + size can be in stock several times with different expire dates (batches).
// A batch is identified by name + size + exp_date.
//   new    -> creates a batch (409 if that exact name + size + exp_date already exists)
//   update -> qty = qty + n for the batch with that name + size + exp_date (404 if not found)
app.post("/api/stock", (req, res) => {
    const dbName = req.query.db || req.body.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }

    const mode = req.body.mode === "update" ? "update" : "new";
    const name = String(req.body.name || "").trim();
    const size = String(req.body.size || "").trim() || "N/A";
    const qty  = Math.round(Number(req.body.qty) * 1000) / 1000;
    const exp  = req.body.exp_date ? String(req.body.exp_date).trim() : null;

    if (!name || name.length > 250)  return res.status(400).json({ error: "Item name is required" });
    if (size.length > 30)            return res.status(400).json({ error: "Size is too long (max 30 characters)" });
    if (exp !== null && !/^\d{4}-\d{2}-\d{2}$/.test(exp)) return res.status(400).json({ error: "Expire date must look like 2026-12-31" });
    if (!isFinite(qty) || qty > 9999999 || (mode === "update" ? qty <= 0 : qty < 0)) {
        return res.status(400).json({ error: mode === "update" ? "Amount to add must be more than 0" : "Invalid qty" });
    }

    const db = getStoreDb(dbName);
    const finish = (status, body) => { db.end(); res.status(status).json(body); };
    const fail   = (label, err)   => { console.error(label, err); finish(500, { error: "Failed to save stock item" }); };

    if (mode === "new") {
        db.query("SELECT id FROM stock WHERE name = ? AND size = ? AND exp_date <=> ? LIMIT 1", [name, size, exp], (err, rows) => {
            if (err) return fail("Stock lookup error:", err);
            if (rows.length) return finish(409, { error: `"${name}" (${size}) with this expire date is already in stock. Use "Update existing" to add to it.` });
            db.query("INSERT INTO stock (name, size, qty, exp_date) VALUES (?, ?, ?, ?)", [name, size, qty, exp], (err2, result) => {
                if (err2) return fail("Stock insert error:", err2);
                finish(201, { id: result.insertId, name, size, qty, exp_date: exp });
            });
        });
    } else {
        const sql = "UPDATE stock SET qty = COALESCE(qty, 0) + ? WHERE name = ? AND size = ? AND exp_date <=> ? LIMIT 1";
        db.query(sql, [qty, name, size, exp], (err, result) => {
            if (err) return fail("Stock update error:", err);
            if (result.affectedRows === 0) return finish(404, { error: `No "${name}" (${size}) with that expire date in stock. Check the date, or use "Add new item".` });
            db.query("SELECT id, qty FROM stock WHERE name = ? AND size = ? AND exp_date <=> ? LIMIT 1", [name, size, exp], (err2, rows) => {
                if (err2 || !rows.length) return fail("Stock read error:", err2);
                finish(200, { id: rows[0].id, name, size, qty: Number(rows[0].qty), exp_date: exp });
            });
        });
    }
});

// Save all the changes made on the Inventory page when the user presses "Submit changes".
// Body: { changes: [ {type:"add", id, amount} | {type:"set", id, qty} | {type:"new", name, size, qty, exp_date} ] }
// They are applied in order inside ONE transaction: if any of them fails, none is saved.
// "add" is relative (qty = qty + amount), so two tablets adding at the same time never overwrite each other.
app.post("/api/stock/submit", (req, res) => {
    const dbName = req.query.db || req.body.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const raw = req.body.changes;
    if (!Array.isArray(raw) || raw.length === 0) return res.status(400).json({ error: "No changes to save" });
    if (raw.length > 500)                        return res.status(400).json({ error: "Too many changes at once (max 500)" });

    const round3 = n => Math.round(Number(n) * 1000) / 1000;
    const MAX = 9999999;
    const changes = [];
    for (const c of raw) {
        const type = c && c.type;
        if (type === "add") {
            const id = parseInt(c.id, 10), amount = round3(c.amount);
            if (isNaN(id) || !isFinite(amount) || amount <= 0 || amount > MAX) return res.status(400).json({ error: "Invalid amount to add" });
            changes.push({ type, id, amount });
        } else if (type === "set") {
            const id = parseInt(c.id, 10), qty = round3(c.qty);
            if (isNaN(id) || !isFinite(qty) || qty < 0 || qty > MAX) return res.status(400).json({ error: "Invalid stock count" });
            changes.push({ type, id, qty });
        } else if (type === "new") {
            const name = String(c.name || "").trim();
            const size = String(c.size || "").trim() || "N/A";
            const qty  = round3(c.qty);
            const exp  = c.exp_date ? String(c.exp_date).trim() : null;
            if (!name || name.length > 250)  return res.status(400).json({ error: "Item name is required" });
            if (size.length > 30)            return res.status(400).json({ error: "Size is too long (max 30 characters)" });
            if (exp !== null && !/^\d{4}-\d{2}-\d{2}$/.test(exp)) return res.status(400).json({ error: "Expire date must look like 2026-12-31" });
            if (!isFinite(qty) || qty < 0 || qty > MAX) return res.status(400).json({ error: "Invalid qty" });
            changes.push({ type, name, size, qty, exp });
        } else {
            return res.status(400).json({ error: "Unknown change type" });
        }
    }

    const db = getStoreDb(dbName);
    const fail = (status, message, err) => {
        if (err) console.error("Stock submit error:", err);
        db.rollback(() => { db.end(); res.status(status).json({ error: message }); });
    };

    db.beginTransaction(txErr => {
        if (txErr) { db.end(); console.error("Stock submit error:", txErr); return res.status(500).json({ error: "Failed to save changes" }); }

        const run = (i) => {
            if (i >= changes.length) {
                return db.commit(cErr => {
                    if (cErr) return fail(500, "Failed to save changes", cErr);
                    db.end();
                    res.json({ success: true, saved: changes.length });
                });
            }
            const c = changes[i];
            const next = (err, result) => {
                if (err) {
                    const tooBig = err.code === "ER_WARN_DATA_OUT_OF_RANGE" || err.code === "ER_DATA_OUT_OF_RANGE";
                    return fail(tooBig ? 400 : 500, tooBig ? "A qty is too large" : "Failed to save changes", err);
                }
                if (c.type !== "new" && result.affectedRows === 0) return fail(404, "An item was not found (someone may have deleted it). Nothing was saved - refresh and try again.");
                run(i + 1);
            };

            if (c.type === "add") {
                db.query("UPDATE stock SET qty = GREATEST(COALESCE(qty, 0) + ?, 0) WHERE id = ?", [c.amount, c.id], next);
            } else if (c.type === "set") {
                db.query("UPDATE stock SET qty = ? WHERE id = ?", [c.qty, c.id], next);
            } else {
                db.query("SELECT id FROM stock WHERE name = ? AND size = ? AND exp_date <=> ? LIMIT 1", [c.name, c.size, c.exp], (err, rows) => {
                    if (err) return next(err);
                    if (rows.length) return fail(409, `"${c.name}" (${c.size}) with this expire date is already in stock. Nothing was saved - refresh and try again.`);
                    db.query("INSERT INTO stock (name, size, qty, exp_date) VALUES (?, ?, ?, ?)", [c.name, c.size, c.qty, c.exp], next);
                });
            }
        };
        run(0);
    });
});

// Body: { add: n } -> qty = qty + n  (one SQL statement, safe with several tablets;
//                                     n may be negative, the result never goes below 0)
//       { qty: n }  -> qty = n       (stock-take / correction)
// Always answers with the qty that is now in the database.
app.put("/api/stock/:id/amount", (req, res) => {
    const dbName = req.query.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid stock id" });

    const hasAdd = req.body.add !== undefined;
    const raw    = Number(hasAdd ? req.body.add : req.body.qty);
    // qty is decimal(10,3): 3 decimals, max 9,999,999.999
    const value  = Math.round(raw * 1000) / 1000;
    if (!isFinite(value) || (!hasAdd && value < 0) || Math.abs(value) > 9999999) {
        return res.status(400).json({ error: "Invalid amount" });
    }

    const db  = getStoreDb(dbName);
    const sql = hasAdd
        ? "UPDATE stock SET qty = GREATEST(COALESCE(qty, 0) + ?, 0) WHERE id = ?"
        : "UPDATE stock SET qty = ? WHERE id = ?";

    db.query(sql, [value, id], (err, result) => {
        if (err) {
            db.end();
            console.error("Update stock error:", err);
            return res.status(500).json({ error: "Failed to update stock" });
        }
        if (result.affectedRows === 0) {
            db.end();
            return res.status(404).json({ error: "Stock item not found" });
        }
        db.query("SELECT qty FROM stock WHERE id = ?", [id], (err2, rows) => {
            db.end();
            if (err2 || !rows.length) {
                console.error("Read stock error:", err2);
                return res.status(500).json({ error: "Stock saved, but could not read it back" });
            }
            res.json({ id, qty: Number(rows[0].qty) });
        });
    });
});

app.get("/api/categories", (req, res) => {

    const dbName = req.query.db;

    if (!dbName) {
        return res.status(400).json({
            error: "Store database is required."
        });
    }

    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({
            error: "Invalid db name"
        });
    }

    const sql = `
        SELECT
            category_id,
            category_name
        FROM \`${dbName}\`.category
        ORDER BY category_name
    `;

    mainDb.query(sql, (err, result) => {

        if (err) {

            console.error(
                "Categories error:",
                err
            );

            return res.status(500).json({
                error: err.message
            });
        }

        res.json(
            result.map(row => row.category_name)
        );
    });
});
// ═══════════════════════════════════════
//  GET CATEGORIES (full rows: id + name)
// ═══════════════════════════════════════
app.get("/api/categories/list", (req, res) => {
    const dbName = req.query.db ;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const db  = getStoreDb(dbName);
    const sql = `SELECT category_id, category_name FROM category ORDER BY category_name`;
    db.query(sql, (err, result) => {
        db.end();
        if (err) {
            console.error("Categories list error:", err);
            return res.status(500).json({ error: "Failed to load categories" });
        }
        res.json(result);
    });
});

app.post("/api/categories", (req, res) => {
    const dbName = req.query.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const name = (req.body.category_name || req.body.name || "").trim();
    if (!name) return res.status(400).json({ error: "Category name is required" });

    const db = getStoreDb(dbName);
    db.query("INSERT INTO category (category_name) VALUES (?)", [name], (err, result) => {
        db.end();
        if (err) {
            console.error("Add category error:", err);
            return res.status(500).json({ error: "Failed to add category" });
        }
        res.json({ category_id: result.insertId, category_name: name });
    });
});
// ═══════════════════════════════════════
//  DELETE CATEGORY
// ═══════════════════════════════════════
app.delete("/api/categories/:id", (req, res) => {
    const dbName = req.query.db ;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) return res.status(400).json({ error: "Invalid category id" });

    const db = getStoreDb(dbName);
    db.query("SELECT COUNT(*) AS n FROM products WHERE category_id = ?", [id], (cErr, cRows) => {
        if (cErr) {
            db.end();
            console.error("Category usage check error:", cErr);
            return res.status(500).json({ error: "Failed to delete category" });
        }
        if (cRows[0].n > 0) {
            db.end();
            return res.status(409).json({ error: `Category is used by ${cRows[0].n} product(s). Move or delete them first.` });
        }
        db.query("DELETE FROM category WHERE category_id = ?", [id], (err, result) => {
            db.end();
            if (err) {
                console.error("Delete category error:", err);
                return res.status(500).json({ error: "Failed to delete category" });
            }
            if (result.affectedRows === 0) {
                return res.status(404).json({ error: "Category not found" });
            }
            res.json({ success: true });
        });
    });
});




//======================
// Check Stock
// items: [{ name, size, qty }]  ->  problems: items that ask for more than the stock
//======================
function checkStock(db, items) {
    const wanted = Array.isArray(items) ? items.filter(i => i && !i.cancelled) : [];
    return Promise.all(wanted.map(item => new Promise((resolve, reject) => {
        db.query(
            "SELECT COALESCE(product_amount, 0) AS available FROM products WHERE name = ? AND size = ? LIMIT 1",
            [item.name, item.size],
            (err, rows) => {
                if (err) return reject(err);
                const available = rows.length ? Number(rows[0].available) : 0;
                const requested = Number(item.qty) || 0;
                resolve(requested > available
                    ? { name: item.name, size: item.size, requested, available }
                    : null);
            }
        );
    }))).then(list => list.filter(Boolean));
}
app.post("/api/check-stock", async (req, res) => {
    const dbName = req.body.db;
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) {
        return res.status(400).json({ error: "Invalid db name" });
    }
    const db = getStoreDb(dbName);
    try {
        const problems = await checkStock(db, req.body.items);
        res.json({ ok: problems.length === 0, problems });
    } catch (err) {
        console.error("Check stock error:", err);
        res.status(500).json({ error: "Failed to check stock" });
    } finally {
        db.end();
    }
});
// ═══════════════════════════════════════
//  GET TRANSACTIONS  (store-aware)
// ═══════════════════════════════════════
app.get("/api/transactions", (req, res) => {
    const dbName = req.query.db || "pos_db";
    const db = getStoreDb(dbName);
    const sql = `
        SELECT
            invoice_number  AS invoiceID,
            table_name      AS \`table\`,
            order_type      AS orderType,
            payment_method  AS paymentMethod,
            total_usd       AS totalUSD,
            status,
            created_at      AS time
        FROM invoices
        WHERE shift_closed = 0
        ORDER BY created_at DESC
    `;
    db.query(sql, (err, result) => {
        db.end();
        if (err) { console.log(err); return res.status(500).json(err); }
        res.json(result);
    });
});

// ═══════════════════════════════════════
//  CLOSE SHIFT  (store-aware)
// ═══════════════════════════════════════
app.post("/api/close-shift", (req, res) => {
    const dbName = req.body.db || req.query.db || "pos_db";
    const db = getStoreDb(dbName);
    const sql = `UPDATE invoices SET shift_closed = 1 WHERE shift_closed = 0`;
    db.query(sql, (err, result) => {
        db.end();
        if (err) { console.log("Close shift error:", err); return res.status(500).json({ error: err.message }); }
        const closed = result.affectedRows;
        console.log(`✅ Shift closed — ${closed} invoices archived`);
        res.json({ success: true, closed });
    });
});

// ═══════════════════════════════════════
//  GET FULL INVOICE DETAIL  (store-aware)
// ═══════════════════════════════════════
app.get("/api/invoice-detail/:invoiceID", (req, res) => {
    const invoiceID = req.params.invoiceID;
    const dbName    = req.query.db || "pos_db";
    const db        = getStoreDb(dbName);

    const headerSql = `
        SELECT
            invoice_number  AS invoiceID,
            table_name      AS tableName,
            order_type      AS orderType,
            payment_method  AS paymentMethod,
            total_usd       AS totalUSD,
            paid_kh         AS paidKH,
            paid_usd        AS paidUSD,
            status,
            created_at      AS time
        FROM invoices
        WHERE invoice_number = ?
        LIMIT 1
    `;

    db.query(headerSql, [invoiceID], (err, headers) => {
        if (err)             { db.end(); return res.status(500).json(err); }
        if (!headers.length) { db.end(); return res.status(404).json({ error: "Invoice not found" }); }

        const header   = headers[0];
        const itemsSql = `
            SELECT
                ii.product_name AS name,
                ii.size, ii.qty, ii.price,
                ii.discount, ii.total,
                ii.cancelled, ii.comment
            FROM invoice_items ii
            JOIN invoices i ON ii.invoice_id = i.id
            WHERE i.invoice_number = ?
            ORDER BY ii.id ASC
        `;
        db.query(itemsSql, [invoiceID], (err2, items) => {
            db.end();
            if (err2) return res.status(500).json(err2);
            res.json({ ...header, items });
        });
    });
});

// ═══════════════════════════════════════
//  SAVE INVOICE  (store-aware)
// ═══════════════════════════════════════
app.post("/api/save-invoice", (req, res) => {
    const order  = req.body;
    const dbName = order.db || "pos_db";
    const db     = getStoreDb(dbName);

    const invoiceSql = `
        INSERT INTO invoices
            (invoice_number, table_name, order_type, payment_method,
             total_usd, paid_kh, paid_usd)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(invoiceSql, [
        order.invoiceID, order.table, order.orderType,
        order.paymentMethod, order.totalUSD, order.paidKH, order.paidUSD
    ], (err, result) => {
        if (err) { db.end(); console.log(err); return res.status(500).json(err); }

        const invoiceId = result.insertId;

        /* increment promo used_count */
        if (order.promoCode) {
            const promoSql = `
                UPDATE promo_codes
                SET used_count = used_count + 1
                WHERE promo_code = ?
                AND (max_use = 0 OR used_count < max_use)
            `;
            db.query(promoSql, [order.promoCode], (promoErr) => {
                if (promoErr) console.error("Promo update error:", promoErr);
                else console.log(`✅ Promo ${order.promoCode} incremented`);
            });
        }

        const itemSql = `
            INSERT INTO invoice_items
                (invoice_id, product_name, size, qty, price, discount, total, cancelled, comment)
            VALUES ?
        `;
        const itemValues = order.items.map(item => [
            invoiceId, item.name, item.size, item.qty,
            item.price, item.discount, item.total,
            item.cancelled ? 1 : 0,
            item.comment || ""
        ]);
 
        db.query(itemSql, [itemValues], (err2) => {
            if (err2) { db.end(); console.log(err2); return res.status(500).json(err2); }
            res.json({ success: true });
        });

        /* SendToMaker */
        const makerValues = order.items
            .filter(item => !item.cancelled && item.comment && item.comment.trim() !== "")
            .map(item => [order.orderType, order.table, item.name, item.size, item.qty, item.comment]);

        if (makerValues.length > 0) {
            const makerSql = `
                INSERT INTO SendToMaker
                    (order_type, table_name, product_name, size, qty, comment)
                VALUES ?
            `;
            db.query(makerSql, [makerValues], (err3) => {
                if (err3) console.log("SendToMaker error:", err3);
                else      console.log("✅ Sent to maker");
                db.end();
            });
        } else {
            db.end();
        }
    });
});

// ═══════════════════════════════════════
//  DELETE INVOICE  (store-aware)
// ═══════════════════════════════════════
app.post("/api/delete-invoice", (req, res) => {
    const { invoiceID, db: dbName } = req.body;
    const db = getStoreDb(dbName || "pos_db");
    db.query(
        `UPDATE invoices SET status = 'DELETED' WHERE invoice_number = ?`,
        [invoiceID],
        (err) => {
            db.end();
            if (err) return res.status(500).json(err);
            res.json({ success: true });
        }
    );
});

// ═══════════════════════════════════════
//  RETURN INVOICE  (store-aware)
// ═══════════════════════════════════════
app.post("/api/return-invoice", (req, res) => {
    const { invoiceID, db: dbName } = req.body;
    const db = getStoreDb(dbName || "pos_db");
    db.query(
        `UPDATE invoices SET status = 'RETURNED' WHERE invoice_number = ?`,
        [invoiceID],
        (err) => {
            db.end();
            if (err) return res.status(500).json({ success: false });
            res.json({ success: true });
        }
    );
});

// ═══════════════════════════════════════
//  EXPORT ALL TRANSACTIONS  (store-aware)
// ═══════════════════════════════════════
app.get("/api/transactions/export", (req, res) => {
    const dbName = req.query.db || "pos_db";
    const db     = getStoreDb(dbName);
    const sql = `
        SELECT
            invoice_number  AS invoiceID,
            table_name      AS \`table\`,
            order_type      AS orderType,
            payment_method  AS paymentMethod,
            total_usd       AS totalUSD,
            status,
            created_at      AS time,
            shift_closed
        FROM invoices
        ORDER BY created_at DESC
    `;
    db.query(sql, (err, result) => {
        db.end();
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// ═══════════════════════════════════════
//  GET INVOICE ITEMS (legacy)
// ═══════════════════════════════════════
app.get("/api/invoice-items/:invoiceID", (req, res) => {
    const dbName = req.query.db || "pos_db";
    const db     = getStoreDb(dbName);
    const sql = `
        SELECT ii.*
        FROM invoice_items ii
        JOIN invoices i ON ii.invoice_id = i.id
        WHERE i.invoice_number = ?
    `;
    db.query(sql, [req.params.invoiceID], (err, result) => {
        db.end();
        if (err) return res.status(500).json(err);
        res.json(result);
    });
});

// ═══════════════════════════════════════
//  CHECK PROMO CODE  (store-aware)
// ═══════════════════════════════════════
app.post("/checkPromo", (req, res) => {
    const { code, db: dbName } = req.body;
    const db = getStoreDb(dbName || "pos_db");

    const sql = `
        SELECT *
        FROM promo_codes
        WHERE promo_code = ?
        AND active = 1
        AND CURDATE() BETWEEN start_date AND end_date
        AND (max_use = 0 OR used_count < max_use)
    `;
    db.query(sql, [code], (err, result) => {
        db.end();
        if (err) return res.json({ success: false, message: "Server error" });
        if (result.length === 0) {
            return res.json({
                success: false,
                message: "Promo code is invalid, expired, or has reached its usage limit."
            });
        }
        const promo     = result[0];
        const remaining = promo.max_use === 0
            ? "Unlimited"
            : promo.max_use - promo.used_count;
        res.json({
            success:   true,
            type:      promo.discount_type,
            value:     parseFloat(promo.discount_value),
            code:      promo.promo_code,
            remaining
        });
    });
});

// ═══════════════════════════════════════
//  SEND TELEGRAM
// ═══════════════════════════════════════
app.post("/api/send-telegram", (req, res) => {
    const { order } = req.body;
    if (!order) return res.status(400).json({ error: "No order data" });

    // use store's own Telegram credentials if provided 
    const token   = (order.telegram_token && order.telegram_token.trim())
                    ? order.telegram_token.trim()
                    : TELEGRAM_TOKEN;
    const chatIds = (order.telegram_id && order.telegram_id.trim())
                    ? [order.telegram_id.trim()]
                    : TELEGRAM_CHAT_IDS;

    const now     = new Date(order.time);
    const p       = v => String(v).padStart(2, '0');
    const totalKH = Math.round(parseFloat(order.totalUSD) * 4000);

    let itemLines = "", kitchenLines = "", totalDiscountKH = 0;

    order.items.forEach((item, i) => {
        if (item.cancelled) return;
        const price          = parseFloat(item.price) || 0;
        const qty            = parseFloat(item.qty)   || 0;
        const discount       = parseFloat(item.discount) || 0;
        const beforeDiscount = price * qty;
        const discountKH     = Math.round(beforeDiscount * discount / 100 * 4000);
        totalDiscountKH     += discountKH;
        const discText       = discount > 0 ? ` (-${discount}%)` : "";
        itemLines    += `${i+1}. ${item.name} ${item.size} x${item.qty}  $${parseFloat(item.total).toFixed(2)}${discText}\n`;
        kitchenLines += `${i+1}. ${item.name} ${item.size} x${item.qty}\n`;
        if (item.comment && item.comment.trim() !== "") kitchenLines += `   💬 ${item.comment}\n`;
    });

    let payParts = [];
    if (parseFloat(order.paidKH)  > 0) payParts.push(`${parseFloat(order.paidKH).toLocaleString()} ៛`);
    if (parseFloat(order.paidUSD) > 0) payParts.push(`$${parseFloat(order.paidUSD).toFixed(2)}`);

    const messageOrder =
`☕ COFFEE SHOP — NEW ORDER
━━━━━━━━━━━━━━━━━━━━
🪑 Table: ${order.table}
🛎 Order Type: ${order.orderType || 'Dine In'}
🆔 Invoice ID: ${order.invoiceID}
📅 Date: ${p(now.getDate())}-${p(now.getMonth()+1)}-${now.getFullYear()}
🕐 Time: ${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}
📋 Items:
${itemLines}
━━━━━━━━━━━━━━━━━━━━
${totalDiscountKH > 0 ? `🎁 Discount: ${totalDiscountKH.toLocaleString()} ៛\n` : ""}${order.promoCode ? `🏷 Promo Code: ${order.promoCode}\n🎁 Promo Discount: ${order.promoType === "PERCENT" ? `(-${order.promoValue}%)` : ""} ${Math.round(order.promoDiscount * 4000).toLocaleString()} ៛\n` : ""}
💵 Total (USD): $${parseFloat(order.totalUSD).toFixed(2)}
💰 Total (KH):  ${totalKH.toLocaleString()} ៛
━━━━━━━━━━━━━━━━━━━━
💳 Payment Method: ${order.paymentMethod}
💰 Paid: ${payParts.join(" / ")}
📍 Address: Chroy Changvar,Tuol Kork,
            Phnom Penh, Cambodia
📶 WI-FI Password: 000000000

🙏 Thank you! Enjoy your coffee!
`;

    const messageKitchen =
`🍳 COFFEE SHOP — KITCHEN ORDER
━━━━━━━━━━━━━━━━━━━━
🪑 Table: ${order.table}
🛎 Order Type: ${order.orderType || 'Dine In'}
🆔 Invoice ID: ${order.invoiceID}
📅 Date: ${p(now.getDate())}-${p(now.getMonth()+1)}-${now.getFullYear()}
🕐 Time: ${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}

📋 Items:
${kitchenLines}━━━━━━━━━━━━━━━━━━━━`;

    const sendToOne = (chatId, text,tgToken) => new Promise((resolve, reject) => {
        const body    = JSON.stringify({ chat_id: chatId, text });
        const options = {
            hostname: "api.telegram.org",
            path:     `/bot${tgToken}/sendMessage`,
            method:   "POST",
            headers:  { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }
        };
        const req2 = https.request(options, (r) => {
            let data = "";
            r.on("data", chunk => data += chunk);
            r.on("end", () => {
                const parsed = JSON.parse(data);
                if (parsed.ok) resolve(); else reject(parsed);
            });
        });
        req2.on("error", reject);
        req2.write(body);
        req2.end();
    });

    Promise.all(
        chatIds.flatMap(chatId => [
            sendToOne(chatId, messageOrder, token),
            sendToOne(chatId, messageKitchen, token)
        ])
    )
    .then(() => res.json({ success: true }))
    .catch(err => { console.log(err); res.status(500).json(err); });
});

// ═══════════════════════════════════════
//  SEND RETURN TELEGRAM
// ═══════════════════════════════════════
app.post("/api/send-return-telegram", (req, res) => {
    const { invoice } = req.body;
    if (!invoice) return res.status(400).json({ error: "No invoice data" });

    // use store's Telegram credentials if provided 
    const token   = (invoice.telegram_token && invoice.telegram_token.trim())
                    ? invoice.telegram_token.trim()
                    : TELEGRAM_TOKEN;
    const chatIds = (invoice.telegram_id && invoice.telegram_id.trim())
                    ? [invoice.telegram_id.trim()]
                    : TELEGRAM_CHAT_IDS;

    const now = new Date(invoice.time);
    const p   = v => String(v).padStart(2, '0');

    const message =
`↩️ RETURN PAYMENT
━━━━━━━━━━━━━━━━━━━━
Transaction Has Been Returned!

🆔 Invoice ID: ${invoice.invoiceID}
🪑 Table: ${invoice.tableName || invoice.table || '-'}
📅 Order Date: ${p(now.getDate())}-${p(now.getMonth()+1)}-${now.getFullYear()}
🕐 Order Time: ${p(now.getHours())}:${p(now.getMinutes())}:${p(now.getSeconds())}
💵 Total Price: $${parseFloat(invoice.totalUSD || 0).toFixed(2)}
💳 Payment Method: ${invoice.paymentMethod || 'Cash'}
━━━━━━━━━━━━━━━━━━━━`;

    const sendToOne = (chatId) => new Promise((resolve, reject) => {
        const body    = JSON.stringify({ chat_id: chatId, text: message });
        const options = {
            hostname: "api.telegram.org",
            path:     `/bot${token}/sendMessage`,
            method:   "POST",
            headers:  { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) }
        };
        const req2 = https.request(options, (r) => {
            let data = "";
            r.on("data", chunk => data += chunk);
            r.on("end", () => {
                const parsed = JSON.parse(data);
                if (parsed.ok) resolve(); else reject(parsed);
            });
        });
        req2.on("error", reject);
        req2.write(body);
        req2.end();
    });

    Promise.all(chatIds.map(id => sendToOne(id)))
        .then(() => res.json({ success: true }))
        .catch(err => { console.error(err); res.status(500).json(err); });
});

// ═══════════════════════════════════════
//  PRODUCT REPORT  (replaces fetchProduct.php + excel.php — no Apache / PHP needed)
// ═══════════════════════════════════════
function loadProductReport(dbName, start, end, done) {
    const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
    if (!/^[a-zA-Z0-9_]+$/.test(dbName || "")) return done({ status: 400, message: "Invalid db name" });
    if (!isDate(start) || !isDate(end))        return done({ status: 400, message: "Start and end date must look like 2026-12-31" });
    if (start > end)                           return done({ status: 400, message: "Start date is after end date" });

    const db  = getStoreDb(dbName);
    const sql = `
        SELECT
            t.product_name,
            t.size,
            t.total_qty,
            t.total_revenue,
            (
                SELECT c.category_name
                FROM products p
                JOIN category c ON c.category_id = p.category_id
                WHERE p.name = t.product_name AND p.size = t.size
                LIMIT 1
            ) AS category
        FROM (
            SELECT
                ii.product_name,
                ii.size,
                SUM(ii.qty)   AS total_qty,
                SUM(ii.total) AS total_revenue
            FROM invoice_items ii
            JOIN invoices i ON i.id = ii.invoice_id
            WHERE i.created_at >= ?
              AND i.created_at <  DATE_ADD(?, INTERVAL 1 DAY)
              AND COALESCE(i.status, 'PAID') NOT IN ('DELETED', 'RETURNED')
              AND COALESCE(ii.cancelled, 0) = 0
            GROUP BY ii.product_name, ii.size
        ) t
        ORDER BY t.total_qty DESC, t.product_name, t.size
    `;
    db.query(sql, [start, end], (err, rows) => {
        db.end();
        if (err) {
            console.error("Product report error:", err);
            return done({ status: 500, message: "Failed to load product report" });
        }
        done(null, rows.map(r => ({
            product_name:  r.size ? `${r.product_name} ${r.size}` : r.product_name,
            total_qty:     Number(r.total_qty) || 0,
            total_revenue: (Number(r.total_revenue) || 0).toFixed(2),
            category:      r.category || ""
        })));
    });
}

app.post("/api/product-report", (req, res) => {
    const { start, end } = req.body || {};
    loadProductReport(req.query.db, start, end, (err, rows) => {
        if (err) return res.status(err.status).json({ error: err.message });
        res.json(rows);
    });
});

app.get("/api/product-report/export", (req, res) => {
    let ExcelJS;
    try { ExcelJS = require("exceljs"); }
    catch (e) { return res.status(500).send("Excel export needs one more package. Run:  npm install exceljs  (in the pos_backend folder), then restart server.js"); }

    const { db: dbName, start, end } = req.query;
    loadProductReport(dbName, start, end, async (err, rows) => {
        if (err) return res.status(err.status).send(err.message);
        try {
            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet("Product Report");
            ws.columns = [
                { header: "Product",       key: "product_name",  width: 36 },
                { header: "Total Qty",     key: "total_qty",     width: 12 },
                { header: "Total Revenue", key: "total_revenue", width: 16 },
                { header: "Category",      key: "category",      width: 20 }
            ];
            ws.getRow(1).font = { bold: true };
            rows.forEach(r => ws.addRow({ ...r, total_revenue: Number(r.total_revenue) }));
            ws.getColumn("total_revenue").numFmt = "0.00";

            const total = ws.addRow({
                product_name:  "TOTAL",
                total_qty:     rows.reduce((s, r) => s + r.total_qty, 0),
                total_revenue: rows.reduce((s, r) => s + Number(r.total_revenue), 0)
            });
            total.font = { bold: true };

            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            res.setHeader("Content-Disposition", `attachment; filename="product-report_${start}_to_${end}.xlsx"`);
            await wb.xlsx.write(res);
            res.end();
        } catch (e) {
            console.error("Product report export error:", e);
            if (!res.headersSent) res.status(500).send("Failed to create the Excel file");
        }
    });
});

// ═══════════════════════════════════════
//  START SERVER
// ═══════════════════════════════════════
app.listen(3000, () => {
    console.log("Server running on http://localhost:3000");
});