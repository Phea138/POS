/* ============================================================
   Banner API  (advertising images shown on the idle screen)

   GET    /api/banners?db=<store>[&active=1]   list (active=1 -> only the visible ones)
   POST   /api/banners?db=<store>              add     { name, image, display_index }
   PUT    /api/banners/:id?db=<store>          change  { name?, image?, display_index?, is_active? }
   DELETE /api/banners/:id?db=<store>          remove

   `image` is a data URL (data:image/jpeg;base64,...). The settings page shrinks the
   picture before sending it, so one banner is normally a few hundred KB.
   The `banners` table is created automatically in each store database on first use.
   ============================================================ */

const DB_NAME_OK = /^[a-zA-Z0-9_]+$/;
const IMAGE_PREFIX_OK = /^data:image\/(png|jpeg|webp|gif);base64,/;
const MAX_IMAGE_CHARS = 8 * 1024 * 1024;   // ~6 MB of picture after base64

const CREATE_TABLE_SQL = `
    CREATE TABLE IF NOT EXISTS banners (
        banner_id     INT AUTO_INCREMENT PRIMARY KEY,
        name          VARCHAR(255) NOT NULL,
        image         MEDIUMTEXT   NOT NULL,
        display_index INT          NOT NULL DEFAULT 1,
        is_active     TINYINT(1)   NOT NULL DEFAULT 1,
        created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) CHARACTER SET utf8mb4
`;

function validImage(image) {
    return typeof image === "string"
        && image.length <= MAX_IMAGE_CHARS
        && IMAGE_PREFIX_OK.test(image.slice(0, 40));
}

module.exports = function registerBannerRoutes(app, getStoreDb) {

    /* Opens the store database, makes sure the table exists, then runs work(db, done).
       Call done() when the last query has finished so the connection is closed. */
    function withBannerDb(req, res, work) {
        const dbName = req.query.db;
        if (!dbName || !DB_NAME_OK.test(dbName)) {
            return res.status(400).json({ error: "Invalid db name" });
        }
        const db = getStoreDb(dbName);
        db.query(CREATE_TABLE_SQL, (err) => {
            if (err) {
                db.end();
                console.error("Banner table error:", err);
                return res.status(500).json({ error: "Banner table is not available" });
            }
            work(db, () => db.end());
        });
    }

    function bannerId(req, res) {
        const id = parseInt(req.params.id, 10);
        if (isNaN(id)) { res.status(400).json({ error: "Invalid banner id" }); return null; }
        return id;
    }

    function displayIndex(v) {
        const n = parseInt(v, 10);
        return isNaN(n) || n < 1 ? null : n;
    }

    // ── LIST ──────────────────────────────────────────────
    app.get("/api/banners", (req, res) => {
        withBannerDb(req, res, (db, done) => {
            const onlyActive = req.query.active === "1";
            const sql = `SELECT banner_id, name, image, display_index, is_active
                         FROM banners ${onlyActive ? "WHERE is_active = 1" : ""}
                         ORDER BY display_index, banner_id`;
            db.query(sql, (err, rows) => {
                done();
                if (err) {
                    console.error("Load banners error:", err);
                    return res.status(500).json({ error: "Failed to load banners" });
                }
                res.json(rows);
            });
        });
    });

    // ── ADD ───────────────────────────────────────────────
    app.post("/api/banners", (req, res) => {
        const name = String(req.body.name || "").trim().slice(0, 255) || "Banner";
        const index = displayIndex(req.body.display_index);
        if (index === null) return res.status(400).json({ error: "Display index must be 1 or more" });
        if (!validImage(req.body.image)) {
            return res.status(400).json({ error: "Please upload a PNG, JPG, WEBP or GIF image (max ~6 MB)" });
        }
        withBannerDb(req, res, (db, done) => {
            db.query(
                "INSERT INTO banners (name, image, display_index) VALUES (?, ?, ?)",
                [name, req.body.image, index],
                (err, result) => {
                    done();
                    if (err) {
                        console.error("Add banner error:", err);
                        return res.status(500).json({ error: "Failed to save banner" });
                    }
                    res.status(201).json({ banner_id: result.insertId, name, display_index: index, is_active: 1 });
                }
            );
        });
    });

    // ── CHANGE ────────────────────────────────────────────
    app.put("/api/banners/:id", (req, res) => {
        const id = bannerId(req, res);
        if (id === null) return;

        const sets = [];
        const values = [];
        if (req.body.name !== undefined) {
            sets.push("name = ?");
            values.push(String(req.body.name).trim().slice(0, 255) || "Banner");
        }
        if (req.body.display_index !== undefined) {
            const index = displayIndex(req.body.display_index);
            if (index === null) return res.status(400).json({ error: "Display index must be 1 or more" });
            sets.push("display_index = ?");
            values.push(index);
        }
        if (req.body.is_active !== undefined) {
            sets.push("is_active = ?");
            values.push(req.body.is_active ? 1 : 0);
        }
        if (req.body.image !== undefined) {
            if (!validImage(req.body.image)) {
                return res.status(400).json({ error: "Please upload a PNG, JPG, WEBP or GIF image (max ~6 MB)" });
            }
            sets.push("image = ?");
            values.push(req.body.image);
        }
        if (!sets.length) return res.status(400).json({ error: "Nothing to update" });

        withBannerDb(req, res, (db, done) => {
            db.query(`UPDATE banners SET ${sets.join(", ")} WHERE banner_id = ?`, [...values, id], (err, result) => {
                done();
                if (err) {
                    console.error("Update banner error:", err);
                    return res.status(500).json({ error: "Failed to update banner" });
                }
                if (result.affectedRows === 0) return res.status(404).json({ error: "Banner not found" });
                res.json({ success: true });
            });
        });
    });

    // ── DELETE ────────────────────────────────────────────
    app.delete("/api/banners/:id", (req, res) => {
        const id = bannerId(req, res);
        if (id === null) return;
        withBannerDb(req, res, (db, done) => {
            db.query("DELETE FROM banners WHERE banner_id = ?", [id], (err, result) => {
                done();
                if (err) {
                    console.error("Delete banner error:", err);
                    return res.status(500).json({ error: "Failed to delete banner" });
                }
                if (result.affectedRows === 0) return res.status(404).json({ error: "Banner not found" });
                res.json({ success: true });
            });
        });
    });
};
