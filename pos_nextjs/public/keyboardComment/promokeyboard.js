    const display = document.getElementById("display");
    const capsKey  = document.getElementById("capsKey");
    let capsLock   = false;

    /* ── Ripple helper ── */
    function addRipple(el, e) {
        const r    = document.createElement("span");
        r.className = "ripple";
        const rect = el.getBoundingClientRect();
        r.style.left = (e.clientX - rect.left - 5) + "px";
        r.style.top  = (e.clientY - rect.top  - 5) + "px";
        el.appendChild(r);
        setTimeout(() => r.remove(), 420);
    }

    /* ── Letter keys array for caps toggle ── */
    const letterKeys = Array.from(
        document.querySelectorAll(".key:not(.key-num):not(.key-backspace):not(.key-enter):not(.key-caps):not(.key-space):not(.key-ok):not(.key-cancel)")
    ).filter(k => {
        const t = k.innerText.trim();
        return t.length === 1 && /[a-z;,.?]/i.test(t);
    });

    document.querySelectorAll(".key").forEach(key => {
        key.addEventListener("click", (e) => {
            addRipple(key, e);
            const val = key.innerText.trim();

            if (key.classList.contains("key-backspace")) {
                display.value = display.value.slice(0, -1);

            } else if (key.classList.contains("key-space")) {
                display.value += " ";

            } else if (key.classList.contains("key-enter")) {
                display.value += "\n";

            } else if (key.classList.contains("key-caps")) {
                capsLock = !capsLock;
                capsKey.classList.toggle("caps-on", capsLock);
                letterKeys.forEach(k => {
                    const t = k.innerText.trim();
                    if (/[a-z]/i.test(t)) {
                        k.innerText = capsLock ? t.toUpperCase() : t.toLowerCase();
                    }
                });

            } else if (key.classList.contains("key-ok")) {
                submitPromo()

            } else if (key.classList.contains("key-cancel")) {
                display.value = "";
                window.parent.postMessage({type:"CLOSE_PROMO"},"*");

            } else {
                /* single character */
                if (val.length === 1) {
                    display.value += capsLock ? val.toUpperCase() : val.toLowerCase();
                }
            }
        });
    });

    function submitPromo() {
    const text = display.value.trim();

    if (!text) return;

    window.parent.postMessage({
        type: "PROMO",
        code: text
    }, "*");

    display.value = "";
}

