'use client';
/* Manager approval popup for the Settings button.

   Put <ManagerGate /> once on any page that has a Settings link (dine-in, takeaway, tracking-product).
   It watches clicks on every link that points to /setting/... : if the manager has not been approved
   yet, the link does not open - this popup opens instead. After the right password the page opens.

   - Password : the manager password of the store, the same one the "Manager Approval" popup on the
                new-order page uses (localStorage 'store_manager', saved at login).
   - Approval : kept in sessionStorage for 30 minutes (this browser tab only) and renewed every time
                a settings page is used, so moving between settings pages does not ask again.
                The settings pages check it too (public/setting/common.js), so typing the address
                or using the Back button does not skip the popup.
   - 5 wrong tries lock the popup for 30 seconds.
   Same look as the existing manager popup (6 dots + number pad). */
import { useCallback, useEffect, useRef, useState } from 'react';

const OK_KEY = 'manager_ok_until';      // also read by public/setting/common.js
const LOCK_KEY = 'manager_lock_until';
const OK_MINUTES = 30;
const MAX_DIGITS = 6;
const MAX_TRIES = 5;
const LOCK_SECONDS = 30;

const approved = () => {
    const t = parseInt(sessionStorage.getItem(OK_KEY) || '', 10);
    return Number.isFinite(t) && t > Date.now();
};
const approve = () => sessionStorage.setItem(OK_KEY, String(Date.now() + OK_MINUTES * 60000));

export default function ManagerGate() {
    const [open, setOpen] = useState(false);
    const [pwd, setPwd] = useState('');
    const [shake, setShake] = useState(false);
    const [tries, setTries] = useState(0);
    const [lockLeft, setLockLeft] = useState(0);       // seconds left of a lock
    const [noPassword, setNoPassword] = useState(false);
    const target = useRef('/setting/product');

    const close = useCallback(() => { setOpen(false); setPwd(''); }, []);

    /* catch clicks on Settings links (capture phase: runs before the link navigates) */
    useEffect(() => {
        const onClick = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = (e.target as HTMLElement | null)?.closest?.('a[href^="/setting"]') as HTMLAnchorElement | null;
            if (!a) return;
            if (approved()) { approve(); return; }       // already approved: let the link open
            e.preventDefault();
            target.current = a.getAttribute('href') || '/setting/product';
            setNoPassword(!(localStorage.getItem('store_manager') || ''));
            setPwd('');
            const lockUntil = parseInt(sessionStorage.getItem(LOCK_KEY) || '', 10);
            setLockLeft(Number.isFinite(lockUntil) && lockUntil > Date.now() ? Math.ceil((lockUntil - Date.now()) / 1000) : 0);
            setOpen(true);
        };
        document.addEventListener('click', onClick, true);
        return () => document.removeEventListener('click', onClick, true);
    }, []);

    /* count the lock down */
    useEffect(() => {
        if (lockLeft <= 0) return;
        const t = setTimeout(() => setLockLeft((n) => n - 1), 1000);
        return () => clearTimeout(t);
    }, [lockLeft]);

    const confirm = useCallback(() => {
        if (lockLeft > 0 || noPassword || pwd === '') return;
        const managerPwd = localStorage.getItem('store_manager') || '';
        if (pwd === managerPwd) {
            approve();
            sessionStorage.removeItem(LOCK_KEY);
            setTries(0);
            setOpen(false);
            window.location.href = target.current;
            return;
        }
        // wrong password
        setShake(true);
        setTimeout(() => setShake(false), 500);
        setPwd('');
        const n = tries + 1;
        if (n >= MAX_TRIES) {
            sessionStorage.setItem(LOCK_KEY, String(Date.now() + LOCK_SECONDS * 1000));
            setLockLeft(LOCK_SECONDS);
            setTries(0);
        } else {
            setTries(n);
        }
    }, [lockLeft, noPassword, pwd, tries]);

    const addDigit = useCallback((d: string) => {
        if (lockLeft > 0 || noPassword) return;
        setPwd((p) => (p.length >= MAX_DIGITS ? p : p + d));
    }, [lockLeft, noPassword]);

    /* keyboard: digits, Backspace, Enter, Escape while the popup is open */
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (/^[0-9]$/.test(e.key)) addDigit(e.key);
            else if (e.key === 'Backspace') setPwd((p) => p.slice(0, -1));
            else if (e.key === 'Enter') confirm();
            else if (e.key === 'Escape') close();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, addDigit, confirm, close]);

    if (!open) return null;

    const message = noPassword
        ? 'No manager password is set for this store.'
        : lockLeft > 0
            ? `Too many wrong tries. Try again in ${lockLeft}s.`
            : shake
                ? 'Wrong password'
                : 'Enter the manager password to open Settings';

    return (
        <div className="mgr-gate" role="dialog" aria-modal="true" aria-label="Manager login"
             onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
            <style>{CSS}</style>
            <div className="mgr-gate-box">
                <div className="mgr-gate-head">
                    <div className="mgr-gate-icon">🔐</div>
                    <div>
                        <h2>Manager Login</h2>
                        <p className={shake || lockLeft > 0 || noPassword ? 'mgr-gate-bad' : ''}>{message}</p>
                    </div>
                </div>

                <div className={'mgr-gate-display' + (shake ? ' mgr-gate-shake' : '')}>
                    <div className="mgr-gate-dots">
                        {Array.from({ length: MAX_DIGITS }, (_, i) => (
                            <span key={i} className={'mgr-gate-dot' + (i < pwd.length ? ' filled' : '')} />
                        ))}
                    </div>
                    <button type="button" className="mgr-gate-del" aria-label="Delete" onClick={() => setPwd((p) => p.slice(0, -1))}>
                        ⌫
                    </button>
                </div>

                <div className="mgr-gate-pad">
                    {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                        <button type="button" key={d} onClick={() => addDigit(d)}>{d}</button>
                    ))}
                    <span />
                    <button type="button" onClick={() => addDigit('0')}>0</button>
                </div>

                <div className="mgr-gate-actions">
                    <button type="button" className="mgr-gate-ok" onClick={confirm}
                            disabled={lockLeft > 0 || noPassword || pwd === ''}>✓ Confirm</button>
                    <button type="button" className="mgr-gate-cancel" onClick={close}>✕ Cancel</button>
                </div>
            </div>
        </div>
    );
}

const CSS = `
.mgr-gate{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;
  background:rgba(15,23,42,.55);backdrop-filter:blur(4px);padding:16px;font-family:'Inter',system-ui,sans-serif}
.mgr-gate-box{width:340px;max-width:92vw;max-height:calc(100vh - 32px);overflow-y:auto;background:#fff;border-radius:24px;
  padding:22px 24px;box-shadow:0 20px 60px rgba(15,23,42,.25),0 0 0 1px rgba(15,23,42,.04);animation:mgrGateUp .3s ease}
@keyframes mgrGateUp{from{opacity:0;transform:translateY(14px) scale(.97)}to{opacity:1;transform:none}}
.mgr-gate-head{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.mgr-gate-icon{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;
  background:linear-gradient(135deg,#eef2ff,#e0e7ff);border:1px solid rgba(99,102,241,.12);flex-shrink:0}
.mgr-gate-head h2{margin:0;font-size:17px;color:#111827}
.mgr-gate-head p{margin:2px 0 0;font-size:12.5px;color:#6b7280}
.mgr-gate-head p.mgr-gate-bad{color:#dc2626;font-weight:600}
.mgr-gate-display{display:flex;align-items:center;justify-content:space-between;gap:10px;height:52px;padding:8px 8px 8px 16px;
  border:1.5px solid #e5e7eb;border-radius:12px;margin-bottom:16px}
.mgr-gate-shake{border-color:#dc2626;animation:mgrGateShake .4s}
@keyframes mgrGateShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.mgr-gate-dots{display:flex;gap:10px}
.mgr-gate-dot{width:11px;height:11px;border-radius:50%;background:#d1d5db;transition:all .2s}
.mgr-gate-dot.filled{background:#111827;transform:scale(1.1)}
.mgr-gate-del{border:0;background:#f3f4f6;border-radius:10px;width:40px;height:36px;cursor:pointer;color:#4b5563;
  display:flex;align-items:center;justify-content:center}
.mgr-gate-del{font-size:18px}
.mgr-gate-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.mgr-gate-pad button{height:44px;border:1.5px solid #e5e7eb;border-radius:10px;background:#fff;color:#1f2937;font-size:16px;font-weight:700;cursor:pointer}
.mgr-gate-pad button:hover{background:#f9fafb;border-color:#c7d2fe}
.mgr-gate-pad button:active{transform:scale(.96)}
.mgr-gate-actions{display:flex;gap:8px}
.mgr-gate-actions button{flex:1;height:44px;border-radius:10px;font-size:13px;font-weight:700;cursor:pointer}
.mgr-gate-ok{border:0;color:#fff;background:linear-gradient(135deg,#6366f1,#4f46e5);box-shadow:0 4px 14px rgba(99,102,241,.35)}
.mgr-gate-ok:disabled{opacity:.45;cursor:not-allowed;box-shadow:none}
.mgr-gate-cancel{background:#f3f4f6;color:#4b5563;border:1.5px solid #e5e7eb}
@media (max-height:650px){.mgr-gate-box{padding:16px 20px}.mgr-gate-pad button,.mgr-gate-actions button{height:38px}.mgr-gate-head{margin-bottom:12px}}
`;
