/* ============================================================
   ModernAlert.js  -  turns every  alert("...")  into a modern
   toast that slides in from the side and goes away by itself.

   • No page script needs to change. alert() keeps working.
   • Loaded ONCE for the whole app (see layout.tsx).
   • You can also call it yourself:
        toast.success("Saved");  toast.error("Failed");
        toast.warning("Select a table first");  toast.info("Hello");
   ============================================================ */
(function () {
    if (window.__modernAlert) return;
    window.__modernAlert = true;

    /* ---------- EASY SETTINGS (change these) ---------- */
    var POSITION    = "top-right";   // "top-right" | "bottom-right" | "top-left" | "bottom-left"
    var MIN_MS      = 2200;          // shortest time a toast stays (ms)
    var MAX_MS      = 6000;          // longest time a toast stays (ms)
    var PER_CHAR_MS = 45;            // longer text stays a little longer
    var MAX_VISIBLE = 4;             // more than this -> oldest one leaves
    /* -------------------------------------------------- */

    var COLORS = {
        success: "#16a34a",
        error:   "#ef4444",
        warning: "#f59e0b",
        info:    "#2563eb"
    };

    var ICONS = {
        success: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
        error:   '<path d="M6 6l12 12M18 6L6 18"/>',
        warning: '<path d="M12 7v6.5M12 17.2v.1"/>',
        info:    '<path d="M12 11v6M12 7.2v.1"/>'
    };

    var side = POSITION.indexOf("left") > -1 ? "left" : "right";
    var top  = POSITION.indexOf("top")  > -1;

    var CSS =
    ".ma-wrap{position:fixed;" + (top ? "top" : "bottom") + ":18px;" + side + ":18px;z-index:2147483000;" +
        "display:flex;flex-direction:" + (top ? "column" : "column-reverse") + ";gap:10px;" +
        "width:min(380px,calc(100vw - 32px));pointer-events:none;" +
        "font-family:inherit,'Segoe UI','Noto Sans Khmer',system-ui,sans-serif}" +

    ".ma-toast{--c:#2563eb;position:relative;overflow:hidden;pointer-events:auto;cursor:pointer;" +
        "display:flex;align-items:center;gap:12px;padding:14px 16px 17px 14px;" +
        "background:#fff;color:#0f172a;border-radius:14px;" +
        "border:1px solid rgba(15,23,42,.07);" +
        "box-shadow:0 14px 34px -10px rgba(15,23,42,.35),0 2px 6px rgba(15,23,42,.08);" +
        "opacity:0;transform:translateX(" + (side === "right" ? "" : "-") + "120%);" +
        "transition:transform .38s cubic-bezier(.2,.9,.25,1.1),opacity .28s ease}" +
    ".ma-toast.ma-in{opacity:1;transform:translateX(0)}" +
    ".ma-toast.ma-out{opacity:0;transform:translateX(" + (side === "right" ? "" : "-") + "120%);" +
        "transition:transform .28s ease-in,opacity .22s ease}" +
    ".ma-toast:active{transform:scale(.98)}" +

    ".ma-ico{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;" +
        "background:color-mix(in srgb,var(--c) 14%,#fff)}" +
    ".ma-ico svg{width:18px;height:18px;fill:none;stroke:var(--c);stroke-width:2.6;" +
        "stroke-linecap:round;stroke-linejoin:round}" +

    ".ma-txt{flex:1;min-width:0}" +
    ".ma-t{font-size:14.5px;font-weight:650;line-height:1.35;word-break:break-word}" +
    ".ma-b{margin-top:3px;font-size:13px;line-height:1.4;color:#64748b;word-break:break-word;white-space:pre-line}" +

    ".ma-cnt{flex:none;align-self:center;min-width:24px;padding:2px 7px;border-radius:999px;" +
        "background:var(--c);color:#fff;font-size:11.5px;font-weight:700;text-align:center}" +

    ".ma-bar{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--c);" +
        "transform-origin:left center;animation:ma-bar linear forwards}" +
    ".ma-toast.ma-hold .ma-bar{animation-play-state:paused}" +
    "@keyframes ma-bar{from{transform:scaleX(1)}to{transform:scaleX(0)}}" +

    "@media (max-width:520px){.ma-wrap{left:16px;right:16px;width:auto}}" +
    "@media (prefers-reduced-motion:reduce){.ma-toast,.ma-toast.ma-out{transition:opacity .2s}" +
        ".ma-toast{transform:none}}";

    var wrap = null;

    function ensure(cb) {
        if (wrap && wrap.isConnected) return cb();
        if (!document.body) {                         // script ran before <body> existed
            document.addEventListener("DOMContentLoaded", function () { ensure(cb); }, { once: true });
            return;
        }
        if (!document.getElementById("ma-style")) {
            var st = document.createElement("style");
            st.id = "ma-style";
            st.textContent = CSS;
            document.head.appendChild(st);
        }
        wrap = document.createElement("div");
        wrap.className = "ma-wrap";
        wrap.setAttribute("aria-live", "assertive");
        document.body.appendChild(wrap);
        cb();
    }

    /* guess the kind of message from its words / leading emoji */
    function detect(msg) {
        var s = msg.toLowerCase();
        if (/^\s*(❌|✖|⛔|🚫)/.test(msg) ||
            /\b(error|failed|fail|wrong|invalid|could not|cannot|can't|unable|not found|denied|missing|incorrect|not configured|not loaded)\b/.test(s)) return "error";
        if (/^\s*(✅|✔|🎉)/.test(msg) ||
            /\b(success|successful|successfully|saved|completed|archived|confirmed)\b/.test(s)) return "success";
        if (/^\s*(⚠|❗|‼|⚙)/.test(msg) ||
            /\b(please|select|enter|first|no items|not enough|did not|empty|required|coming soon|total is|cannot be)\b/.test(s)) return "warning";
        return "info";
    }

    /* the leading emoji is replaced by a drawn icon */
    function clean(msg) {
        return msg.replace(/^[\s←-⇿☀-➿⬀-⯿️‍\u{1F000}-\u{1FAFF}]+/u, "");
    }

    function duration(text) {
        return Math.max(MIN_MS, Math.min(MAX_MS, MIN_MS + Math.max(0, text.length - 25) * PER_CHAR_MS));
    }

    function close(el) {
        if (!el || el.__gone) return;
        el.__gone = true;
        clearTimeout(el.__timer);
        el.classList.remove("ma-in");
        el.classList.add("ma-out");
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 320);
    }

    function startTimer(el) {
        clearTimeout(el.__timer);
        el.__left = el.__left == null ? el.__total : el.__left;
        el.__t0 = Date.now();
        el.__timer = setTimeout(function () { close(el); }, el.__left);
    }

    function restartBar(el) {
        var bar = el.querySelector(".ma-bar");
        bar.style.animation = "none";
        void bar.offsetWidth;                         // force reflow so the animation restarts
        bar.style.animation = "";
        bar.style.animationDuration = el.__total + "ms";
    }

    function show(message, type) {
        var raw = message == null ? "" : String(message);
        if (!raw.trim()) return;

        type = COLORS[type] ? type : detect(raw);
        var lines = clean(raw).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
        var title = lines.shift() || raw;
        var body  = lines.join("\n");
        var key   = type + "|" + title + "|" + body;

        ensure(function () {
            /* same message again -> do not stack, just show a counter and restart the time */
            var same = Array.prototype.find.call(wrap.children, function (n) { return n.__key === key && !n.__gone; });
            if (same) {
                same.__n = (same.__n || 1) + 1;
                var cnt = same.querySelector(".ma-cnt");
                if (!cnt) {
                    cnt = document.createElement("div");
                    cnt.className = "ma-cnt";
                    same.insertBefore(cnt, same.querySelector(".ma-bar"));
                }
                cnt.textContent = "×" + same.__n;
                same.__left = null;
                restartBar(same);
                startTimer(same);
                return;
            }

            var el = document.createElement("div");
            el.className = "ma-toast";
            el.setAttribute("role", type === "error" ? "alert" : "status");
            el.style.setProperty("--c", COLORS[type]);
            el.__key   = key;
            el.__total = duration(title + body);

            var ico = document.createElement("div");
            ico.className = "ma-ico";
            ico.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[type] + "</svg>";

            var txt = document.createElement("div");
            txt.className = "ma-txt";
            var t = document.createElement("div");
            t.className = "ma-t";
            t.textContent = title;                    // textContent: message can never inject HTML
            txt.appendChild(t);
            if (body) {
                var b = document.createElement("div");
                b.className = "ma-b";
                b.textContent = body;
                txt.appendChild(b);
            }

            var bar = document.createElement("i");
            bar.className = "ma-bar";
            bar.style.animationDuration = el.__total + "ms";

            el.appendChild(ico);
            el.appendChild(txt);
            el.appendChild(bar);

            /* touch / click anywhere on the toast closes it */
            el.addEventListener("click", function () { close(el); });

            /* mouse over = pause so the seller can finish reading */
            el.addEventListener("mouseenter", function () {
                if (el.__gone) return;
                clearTimeout(el.__timer);
                el.__left = Math.max(400, el.__left - (Date.now() - el.__t0));
                el.classList.add("ma-hold");
            });
            el.addEventListener("mouseleave", function () {
                if (el.__gone) return;
                el.classList.remove("ma-hold");
                startTimer(el);
            });

            wrap.appendChild(el);

            var live = Array.prototype.filter.call(wrap.children, function (n) { return !n.__gone; });
            while (live.length > MAX_VISIBLE) close(live.shift());

            requestAnimationFrame(function () {
                requestAnimationFrame(function () { el.classList.add("ma-in"); });
            });
            startTimer(el);
        });
    }

    /* ---- every existing alert("...") now uses the toast ---- */
    window.alert = function (msg) { show(msg); };

    /* ---- optional: call these yourself in new code ---- */
    window.toast = {
        show:    show,
        success: function (m) { show(m, "success"); },
        error:   function (m) { show(m, "error");   },
        warning: function (m) { show(m, "warning"); },
        info:    function (m) { show(m, "info");    }
    };
})();