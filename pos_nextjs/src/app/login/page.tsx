'use client';
/* replaces logIn/logPage.html
   - markup below is generated from your file: same ids, same classes
   - public/logIn/login.css is the <style> block of logPage.html, unchanged (linked below)
   - the old inline <script> is the useEffect below (same logic; listeners are removed on leave) */
import { useEffect } from 'react';

export default function LoginPage() {
    useEffect(() => {
        const shopInput = document.getElementById('shop_id') as HTMLInputElement;
        const passInput = document.getElementById('password') as HTMLInputElement;
        const confirmBtn = document.getElementById('confirm') as HTMLButtonElement;
        const cancelBtn = document.getElementById('cancel') as HTMLButtonElement;
        const deleteBtn = document.getElementById('delete') as HTMLButtonElement;
        const toast = document.getElementById('toast') as HTMLElement;
        const toastMessage = document.getElementById('toastMessage') as HTMLElement;
        const keyBtns = document.querySelectorAll<HTMLElement>('.key-btn');

        let currentInput: HTMLInputElement | null = shopInput;
        let toastTimer: ReturnType<typeof setTimeout> | undefined;

        const cleanups: Array<() => void> = [];
        function on(target: EventTarget, type: string, handler: EventListener) {
            target.addEventListener(type, handler);
            cleanups.push(() => target.removeEventListener(type, handler));
        }

        function setActive(input: HTMLInputElement) {
            shopInput.classList.remove('active');
            passInput.classList.remove('active');
            input.classList.add('active');
            currentInput = input;
            input.focus();
        }

        function showToast(message: string) {              /* kept from your file (not called at the moment) */
            toastMessage.textContent = message;
            toast.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(hideToast, 3500);
        }

        function hideToast() {
            toast.classList.remove('show');
            clearTimeout(toastTimer);
        }

        async function handleLogin() {
            const store_id = shopInput.value.trim();
            const password = passInput.value.trim();

            if (!store_id || !password) {
                alert('Please enter Shop ID and Password.');
                return;
            }

            try {
                const res = await fetch('http://localhost:3000/api/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ store_id: store_id, password: password }),
                });

                const data = await res.json();

                if (!data.success) {
                    alert('\u274c ' + (data.message || 'Login failed'));

                    shopInput.value = '';
                    passInput.value = '';

                    setActive(shopInput);
                    return;
                }

                /* CLEAR OLD STORE SESSION */
                localStorage.clear();

                /* SAVE CURRENT STORE INFORMATION */
                localStorage.setItem('store_id', String(data.store_id || ''));
                localStorage.setItem('store_name', String(data.store_name || ''));
                localStorage.setItem('store_db', String(data.name_db || ''));
                localStorage.setItem('telegram_token', String(data.telegram_token || ''));
                localStorage.setItem('telegram_id', String(data.telegram_id || ''));

                /* IMPORTANT: SAVE MANAGER PASSWORD */
                localStorage.setItem('store_manager', String(data.store_manager || ''));

                /* GO TO POS (was /POS_SYSTEM/Navbar/DineIn.html) */
                window.location.href = '/dine-in';
            } catch (err) {
                console.error('Login error:', err);
                alert('Server error. Make sure the POS server is running.');
            }
        }

        /* Event Listeners */
        on(shopInput, 'click', () => setActive(shopInput));
        on(passInput, 'click', () => setActive(passInput));
        setActive(shopInput);

        keyBtns.forEach((btn) => {
            on(btn, 'click', (e) => {
                e.preventDefault();
                if (!currentInput) return;
                const val = btn.dataset.value;
                if (val !== undefined) {
                    currentInput.value += val;
                }
            });
        });

        on(deleteBtn, 'click', (e) => {
            e.preventDefault();
            if (currentInput) {
                currentInput.value = currentInput.value.slice(0, -1);
            }
        });

        on(cancelBtn, 'click', (e) => {
            e.preventDefault();
            shopInput.value = '';
            passInput.value = '';
            setActive(shopInput);
            hideToast();
        });

        on(confirmBtn, 'click', handleLogin);

        /* Keyboard shortcuts */
        on(document, 'keydown', (ev) => {
            const e = ev as KeyboardEvent;
            if (!currentInput) setActive(shopInput);
            const input = currentInput ?? shopInput;   /* setActive() has just set it */
            const key = e.key;

            if (/^[0-9.]$/.test(key)) {
                e.preventDefault();
                input.value += key;
            } else if (key === 'Backspace' || key === 'Delete') {
                e.preventDefault();
                input.value = input.value.slice(0, -1);
            } else if (key === 'Enter') {
                e.preventDefault();
                confirmBtn.click();
            } else if (key === 'Escape') {
                e.preventDefault();
                cancelBtn.click();
            } else if (key === 'Tab') {
                e.preventDefault();
                if (input === shopInput) {
                    setActive(passInput);
                } else {
                    setActive(shopInput);
                }
            }
        });

        on(document, 'click', hideToast);

        const focusTimer = setTimeout(() => shopInput.focus(), 300);   /* was window 'load' */

        return () => {
            cleanups.forEach((fn) => fn());
            clearTimeout(toastTimer);
            clearTimeout(focusTimer);
        };
    }, []);

    return (
        <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" />
            <link rel="stylesheet" href="/logIn/login.css" />

            {/* BACK BUTTON */}
              <a href="/" className="back-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                Back
              </a>

              {/* LOGIN CARD */}
              <div className="login-container">
                <div className="login-card" id="loginCard">

                  {/* Header */}
                  <div className="login-header">
                    <div className="logo">
                      <div className="logo-icon">PS</div>
                      <span className="logo-text">MT<span>Center</span></span>
                    </div>
                    <div className="subtitle">Point of Sale System</div>
                  </div>

                  {/* Form */}
                  <form className="login-form" id="loginForm" onSubmit={(e) => e.preventDefault()}>

                    <div className="form-group">
                      <label htmlFor="shop_id">Shop ID</label>
                      <input type="text" id="shop_id" inputMode="decimal" readOnly placeholder="Enter Shop ID" autoFocus />
                    </div>

                    <div className="form-group">
                      <label htmlFor="password">Password</label>
                      <input type="password" id="password" inputMode="decimal" readOnly placeholder="Enter Password" />
                    </div>

                    {/* Keypad */}
                    <div className="keypad">
                      <div className="keypad-grid">
                        <button type="button" className="key-btn" data-value="1">1</button>
                        <button type="button" className="key-btn" data-value="2">2</button>
                        <button type="button" className="key-btn" data-value="3">3</button>
                        <button type="button" className="key-btn" data-value="4">4</button>
                        <button type="button" className="key-btn" data-value="5">5</button>
                        <button type="button" className="key-btn" data-value="6">6</button>
                        <button type="button" className="key-btn" data-value="7">7</button>
                        <button type="button" className="key-btn" data-value="8">8</button>
                        <button type="button" className="key-btn" data-value="9">9</button>
                        <button type="button" className="key-btn" data-value=".">.</button>
                        <button type="button" className="key-btn" data-value="0">0</button>
                        <button type="button" className="key-btn key-delete" id="delete">⌫</button>
                      </div>

                      <div className="action-buttons">
                        <button type="button" className="action-btn btn-confirm" id="confirm">Login</button>
                        <button type="button" className="action-btn btn-cancel" id="cancel">Clear</button>
                      </div>
                    </div>
                  </form>
                </div>
              </div>

              {/* TOAST */}
              <div className="toast" id="toast">
                <span className="toast-icon">✕</span>
                <span id="toastMessage">Wrong ID or Password</span>
              </div>
        </>
    );
}
