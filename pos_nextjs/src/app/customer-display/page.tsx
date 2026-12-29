'use client';
/*
  Customer screen  (NEW page, nothing of your old code is touched)
  Open it in a second tab / window, on a second monitor, or on a tablet:
      http://localhost:3001/customer-display

  It never calculates prices and never reads a QR. It only DRAWS the snapshot that
  public/StartOrder/CustomerDisplayPublisher.js sends from the cashier screen, so it can
  never show a different total than the cashier.

  Edit the words in TEXT below (English + Khmer).
*/
import { useCallback, useEffect, useRef, useState } from 'react';
import './customer-display.css';
import CustomerBanner from './CustomerBanner';   /* full-page poster banner (new file) */

/* ---------------- words on the screen ---------------- */
const TEXT = {
    shop:        { en: 'MT Center' },
    item:        { en: 'Item',                       kh: 'មុខទំនិញ' },
    price:       { en: 'Price',                      kh: 'តម្លៃ' },
    subtotal:    { en: 'Subtotal',                   kh: 'តម្លៃពេញ' },
    discount:    { en: 'Discount',                   kh: 'បញ្ចុះតម្លៃ' },
    total:       { en: 'Total',                      kh: 'តម្លៃត្រូវទូទាត់' },
    welcomeTo:   { en: 'Welcome to',                 kh: 'សូមស្វាគមន៍មកកាន់' },   /* + the store name of the logged-in store */
    welcomeSub:  { en: 'Your order will appear on the left.', kh: '' },
    check:       { en: 'Please check your order',    kh: 'សូមពិនិត្យការបញ្ជាទិញរបស់អ្នក' },
    scan:        { en: 'Scan to pay with Bakong',    kh: 'សូមស្កេនដើម្បីបង់ប្រាក់' },
    step1:       { en: 'Open your bank app',         kh: 'បើកកម្មវិធីធនាគារ' },
    step2:       { en: 'Scan',                       kh: 'ស្កេន' },
    step3:       { en: 'Confirm',                    kh: 'បញ្ជាក់' },
    expiresIn:   { en: 'Expires in',                 kh: 'ផុតកំណត់ក្នុង' },
    waiting:     { en: 'Waiting for your payment…',  kh: 'កំពុងរង់ចាំការទូទាត់របស់អ្នក…' },
    help:        { en: 'Need help? Please ask our staff', kh: 'ត្រូវការជំនួយ? សូមសួរបុគ្គលិករបស់យើង' },
    expiredT:    { en: 'Payment not completed',      kh: 'ការទូទាត់មិនទាន់បានបញ្ចប់' },
    expiredP:    { en: 'The QR code has timed out and no payment was received.', kh: '' },
    notCharged:  { en: 'You have not been charged.', kh: 'អ្នកមិនត្រូវបានកាត់ប្រាក់ទេ' },
    optCash:     { en: 'Pay with cash',              kh: 'បង់ជាសាច់ប្រាក់' },
    optQr:       { en: 'Ask the cashier to show the QR again', kh: 'សុំអ្នកគិតលុយបង្ហាញ QR ម្តងទៀត' },
    paidT:       { en: 'Payment successful',         kh: 'ការទូទាត់បានជោគជ័យ' },
    paidP:       { en: 'Thank you! Enjoy your coffee ☕', kh: 'សូមអរគុណ!' },
    cashGot:     { en: 'Cash received',              kh: 'ទទួលបានសាច់ប្រាក់' },
    remain:      { en: 'Remaining',                  kh: 'នៅខ្វះ' },
    change:      { en: 'Change',                     kh: 'អាប់' },
    payChips:    ['💵 Cash', '📱 Bakong QR', '💳 Card'],
};

const WAIT_AFTER_SEC = 25;       /* "still waiting" reminder after this many seconds with the QR on screen */
const PAID_HOLD_MS = 6500;       /* how long the thank-you screen stays */
const STALE_SEC = 150;           /* the cashier screen re-sends every ~20 s; silent for this long = it was closed -> banner again */

/* ---------------- data sent by the cashier screen ---------------- */
interface Item { name: string; size: string; qty: number; price: number; discount: number; total: number }
interface Snap {
    v: number; sid: string; seq: number;
    state: 'idle' | 'order' | 'scan' | 'paid';
    store?: string;                       /* store name from the login (database) */
    db?: string;                          /* store database id: decides which banners are shown */
    screen?: 'order' | 'standby';         /* 'order' = cashier is on New Order · 'standby' = any other page */
    table: string;
    items: Item[];
    subtotal: number; discount: number; total: number; totalKH: number;
    pay: { usd: number; kh: number };
    expireSec: number;
    qr?: { img: string; amount: number; ageMs?: number };
    method?: 'qr' | 'cash' | 'card';
    changeUSD?: number; changeKH?: number;
    ageMs?: number;
}
interface View { snap: Snap; rcvAt: number; age0: number; msgAge0: number; changed: Set<string> }

const usd = (n: number) => '$' + (Number(n) || 0).toFixed(2);
const khr = (n: number) => Math.round(Number(n) || 0).toLocaleString('en-US') + ' ៛';
const mmss = (sec: number) => {
    const s = Math.max(0, Math.ceil(sec));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
const rowKey = (i: Item) => i.name + '|' + i.size;

function Bi({ t, className }: { t: { en: string; kh?: string }; className?: string }) {
    return (
        <>
            <span className={className}>{t.en}</span>
            {t.kh ? <span className="cd-kh">{t.kh}</span> : null}
        </>
    );
}

export default function CustomerDisplayPage() {
    const [view, setView] = useState<View | null>(null);
    const [now, setNow] = useState(0);
    const [link, setLink] = useState<'none' | 'tab' | 'relay'>('none');
    const [showBtn, setShowBtn] = useState(false);
    const listRef = useRef<HTMLDivElement>(null);

    /* ---------- 1 rem = 1 "unit" of the 16:9 mockup, so it fits any screen ---------- */
    useEffect(() => {
        const html = document.documentElement;
        const prev = html.style.fontSize;
        const fit = () => {
            const w = window.innerWidth, h = window.innerHeight;
            const landscape = w / h >= 1.25;
            const px = landscape ? Math.min(w / 100, h / 56.25) : Math.min(w / 46, h / 96);
            html.style.fontSize = px + 'px';
        };
        fit();
        window.addEventListener('resize', fit);
        return () => { window.removeEventListener('resize', fit); html.style.fontSize = prev; };
    }, []);

    /* ---------- receive snapshots (same-browser tab AND relay) ---------- */
    useEffect(() => {
        /* this screen's store: ?db=store_2 in the address (tablet) -> login of this browser -> last one seen */
        let myDb = '';
        try { myDb = new URLSearchParams(window.location.search).get('db') || localStorage.getItem('store_db') || localStorage.getItem('cd_last_db') || ''; } catch { /* ignore */ }
        let lastSid = '', lastSeq = -1;
        let holdUntil = 0;
        let pending: Snap | null = null;
        let holdTimer: ReturnType<typeof setTimeout> | undefined;
        let prevItems = new Map<string, number>();

        const show = (s: Snap) => {
            const changed = new Set<string>();
            const next = new Map<string, number>();
            (s.items || []).forEach((i) => {
                const k = rowKey(i);
                next.set(k, i.qty);
                if (prevItems.get(k) !== i.qty) changed.add(k);
            });
            prevItems = next;
            setView({ snap: s, rcvAt: performance.now(), age0: (s.qr?.ageMs || 0) + (s.ageMs || 0), msgAge0: s.ageMs || 0, changed });
        };

        const idle = (): Snap => ({
            v: 1, sid: '', seq: 0, state: 'idle', screen: 'order', table: '',   /* after the thank-you the cashier is still on New Order */
            items: [], subtotal: 0, discount: 0, total: 0, totalKH: 0,
            pay: { usd: 0, kh: 0 }, expireSec: 180,
        });

        const apply = (s: Snap) => {
            if (!s || s.v !== 1 || !Array.isArray(s.items)) return;
            if (myDb && s.db && s.db !== myDb) return;               /* another store's message: ignore */
            if (s.sid === lastSid && s.seq <= lastSeq) return;       /* the same message came by both ways */
            lastSid = s.sid; lastSeq = s.seq;

            if (s.state === 'paid') {
                clearTimeout(holdTimer);
                pending = null;
                holdUntil = Date.now() + PAID_HOLD_MS;
                show(s);
                holdTimer = setTimeout(() => {
                    holdUntil = 0;
                    show(pending || idle());
                    pending = null;
                }, PAID_HOLD_MS);
                return;
            }
            if (Date.now() < holdUntil) { pending = s; return; }      /* let the customer read "Thank you" */
            show(s);
        };

        let bc: BroadcastChannel | null = null;
        if ('BroadcastChannel' in window) {
            bc = new BroadcastChannel('mt-customer-display');
            bc.onmessage = (e) => { setLink((l) => (l === 'relay' ? l : 'tab')); apply(e.data as Snap); };
        }

        const es = new EventSource('/customer-link?db=' + encodeURIComponent(myDb));
        es.onopen = () => setLink('relay');
        es.onmessage = (e) => { try { apply(JSON.parse(e.data) as Snap); } catch { /* ignore */ } };
        /* EventSource reconnects by itself (the relay asks for 1.5 s) */

        return () => { clearTimeout(holdTimer); if (bc) bc.close(); es.close(); };
    }, []);

    /* ---------- clock for the QR countdown ---------- */
    useEffect(() => {
        const t = setInterval(() => setNow(performance.now()), 500);
        return () => clearInterval(t);
    }, []);

    const snap = view?.snap;

    /* newest item stays visible in a long order */
    useEffect(() => {
        const l = listRef.current;
        if (l) l.scrollTop = l.scrollHeight;
    }, [snap?.items.length, snap?.seq]);

    /* ---------- full screen button (appears when the mouse / finger moves) ---------- */
    const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const wake = useCallback(() => {
        setShowBtn(true);
        clearTimeout(hideTimer.current);
        hideTimer.current = setTimeout(() => setShowBtn(false), 2500);
    }, []);
    const goFull = () => {
        const d = document;
        if (d.fullscreenElement) d.exitFullscreen?.();
        else d.documentElement.requestFullscreen?.().catch(() => { /* not allowed */ });
    };

    /* ---------- what to draw on the right ---------- */
    const state = snap?.state || 'idle';
    const elapsed = state === 'scan' && view ? view.age0 / 1000 + (now - view.rcvAt) / 1000 : 0;
    const expireSec = snap?.expireSec || 180;
    const left = Math.max(0, expireSec - elapsed);
    const pane: 'welcome' | 'order' | 'scan' | 'expired' | 'paid' =
        state === 'paid' ? 'paid'
        : state === 'scan' ? (elapsed >= expireSec ? 'expired' : 'scan')
        : state === 'order' ? 'order' : 'welcome';
    const waiting = pane === 'scan' && elapsed >= WAIT_AFTER_SEC;

    const paidUSD = snap ? snap.pay.usd + snap.pay.kh / 4000 : 0;
    const remainUSD = snap && paidUSD > 0 && paidUSD < snap.total ? snap.total - paidUSD : 0;
    const changeUSD = snap && paidUSD > 0 && snap.total > 0 && paidUSD >= snap.total ? paidUSD - snap.total : 0;

    const items = snap?.items || [];

    /* ---------- store name (from the login / database) and full-page banner ---------- */
    const [ownStore, setOwnStore] = useState('');
    useEffect(() => { try { setOwnStore(localStorage.getItem('store_name') || ''); } catch { /* ignore */ } }, []);
    /* store id: from the cashier snapshot (works on a tablet too); remembered here for the next start */
    const [ownDb, setOwnDb] = useState('');
    useEffect(() => { try { setOwnDb(new URLSearchParams(window.location.search).get('db') || localStorage.getItem('store_db') || localStorage.getItem('cd_last_db') || ''); } catch { /* ignore */ } }, []);
    useEffect(() => { if (snap?.db) { try { localStorage.setItem('cd_last_db', snap.db); } catch { /* ignore */ } } }, [snap?.db]);
    const storeDb = snap?.db || ownDb;
    const storeName = (snap?.store || ownStore || TEXT.shop.en).trim();
    /* The full-page banner is shown whenever there is NO order to show:
         - the cashier is not on the New Order page (Dine In, Take Away, Tracking, Settings ...), or no cashier is connected
         - the cashier screen has been silent for a long time (closed without saying goodbye)
       As soon as the cashier opens New Order the order screen is shown (even before the first item),
       and it stays while the cashier is on that page. */
    const silentSec = view ? view.msgAge0 / 1000 + (now - view.rcvAt) / 1000 : 0;
    const stale = !!view && now > 0 && silentSec > STALE_SEC;
    const noOrder = !snap || snap.screen !== 'order';
    const wantBanner = !snap || (snap.state !== 'paid' && snap.state !== 'scan' && (noOrder || stale));
    const [banner, setBanner] = useState(true);
    useEffect(() => {
        if (!wantBanner) { setBanner(false); return; }
        if (!snap) { setBanner(true); return; }
        const t = setTimeout(() => setBanner(true), 900);     /* a page refresh must not flash the banner */
        return () => clearTimeout(t);
    }, [wantBanner, snap]);

    return (
        <main className={'cd-screen' + (banner ? ' cd-standby' : '')} onMouseMove={wake} onTouchStart={wake}>
            {banner ? <CustomerBanner store={storeName} db={storeDb} /> : (<>
            {/* ======================= LEFT: the order ======================= */}
            <section className="cd-left">
                <div className="cd-brand">
                    <div className="cd-logo">MT</div>
                    <b>MT <span>Center</span></b>
                    {snap?.table ? <div className="cd-tag">{snap.table}</div> : null}
                </div>

                <div className="cd-head"><span><Bi t={TEXT.item} /></span><span><Bi t={TEXT.price} /></span></div>

                <div className="cd-items" ref={listRef}>
                    {items.length === 0 ? (
                        <div className="cd-empty">
                            <div>☕</div>
                            <span>{TEXT.welcomeSub.en}</span>
                        </div>
                    ) : items.map((i, idx) => (
                        <div key={idx + '-' + rowKey(i) + '-' + i.qty} className={'cd-row' + (view?.changed.has(rowKey(i)) ? ' cd-new' : '')}>
                            <div className="cd-q">{i.qty}</div>
                            <div className="cd-name">
                                {i.name}
                                <small>
                                    {[i.size, i.qty > 1 ? usd(i.price) + ' each' : ''].filter(Boolean).join(' · ')}
                                    {i.discount > 0 ? <em> −{i.discount}%</em> : null}
                                </small>
                            </div>
                            <div className="cd-p">{usd(i.total)}</div>
                        </div>
                    ))}
                </div>

                <div className="cd-sum">
                    <div><span><Bi t={TEXT.subtotal} /></span><span>{usd(snap?.subtotal || 0)}</span></div>
                    {snap && snap.discount > 0 ? (
                        <div className="cd-disc"><span><Bi t={TEXT.discount} /></span><span>−{usd(snap.discount)}</span></div>
                    ) : null}
                </div>
                <div className="cd-total">
                    <span><Bi t={TEXT.total} /></span>
                    <div><b>{usd(snap?.total || 0)}</b><em>{khr(snap?.totalKH || 0)}</em></div>
                </div>
            </section>

            {/* ======================= RIGHT: changes with the payment ======================= */}
            <section className="cd-right">
                <div className="cd-glow" />

                {pane === 'welcome' && (
                    <div className="cd-pane" key="welcome">
                        <div className="cd-wave">☕</div>
                        <h2><span>{TEXT.welcomeTo.en} {storeName}</span><span className="cd-kh">{TEXT.welcomeTo.kh} {storeName}</span></h2>
                        <div className="cd-chips">{TEXT.payChips.map((c) => <span key={c}>{c}</span>)}</div>
                    </div>
                )}

                {pane === 'order' && (
                    <div className="cd-pane" key="order">
                        <div className="cd-wave">🧾</div>
                        <h2><Bi t={TEXT.check} /></h2>
                        {paidUSD > 0 ? (
                            <div className="cd-cash">
                                <div className="cd-cash-h"><Bi t={TEXT.cashGot} /></div>
                                <div className="cd-cash-v">
                                    {snap && snap.pay.usd > 0 ? <span>{usd(snap.pay.usd)}</span> : null}
                                    {snap && snap.pay.kh > 0 ? <span>{khr(snap.pay.kh)}</span> : null}
                                </div>
                                {remainUSD > 0 ? <div className="cd-cash-r">{TEXT.remain.en} {usd(remainUSD)} · {khr(remainUSD * 4000)}</div> : null}
                                {changeUSD > 0 ? <div className="cd-cash-c">{TEXT.change.en} {usd(changeUSD)} · {khr(changeUSD * 4000)}</div> : null}
                            </div>
                        ) : (
                            <div className="cd-chips">{TEXT.payChips.map((c) => <span key={c}>{c}</span>)}</div>
                        )}
                    </div>
                )}

                {pane === 'scan' && snap?.qr && (
                    <div className="cd-pane" key="scan">
                        <div className="cd-qrcard">
                            <div className="cd-qrtop"><i>៛</i><Bi t={TEXT.scan} /></div>
                            <div className="cd-qrwrap">
                                {snap.qr.img
                                    // eslint-disable-next-line @next/next/no-img-element
                                    ? <img src={snap.qr.img} alt="Bakong QR" />
                                    : <div className="cd-qrmissing">QR</div>}
                                <div className="cd-scanline" />
                            </div>
                            <div className="cd-amt">{usd(snap.qr.amount || snap.total)}</div>
                            <div className="cd-ring">
                                <svg viewBox="0 0 36 36">
                                    <circle className="bg" cx="18" cy="18" r="15.9" pathLength="100" />
                                    <circle className="fg" cx="18" cy="18" r="15.9" pathLength="100"
                                        style={{ strokeDashoffset: 100 - Math.min(100, (left / expireSec) * 100) }} />
                                </svg>
                                {TEXT.expiresIn.en} {mmss(left)}
                            </div>
                        </div>

                        {!waiting ? (
                            <div className="cd-steps">
                                <span><b>1</b>{TEXT.step1.en}</span>
                                <span><b>2</b>{TEXT.step2.en}</span>
                                <span><b>3</b>{TEXT.step3.en}</span>
                            </div>
                        ) : (
                            <div className="cd-wait">
                                <div className="cd-pulse"><i /><i /></div>
                                <div>
                                    <strong>{TEXT.waiting.en}</strong>
                                    <span className="cd-kh">{TEXT.waiting.kh}</span>
                                    <span className="cd-helpline">🙋 {TEXT.help.en}</span>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {pane === 'expired' && (
                    <div className="cd-pane" key="expired">
                        <div className="cd-poster cd-amber">
                            <div className="cd-ico">⚠️</div>
                            <h2><Bi t={TEXT.expiredT} /></h2>
                            <p>{TEXT.expiredP.en}<br /><b>{TEXT.notCharged.en}</b></p>
                            <p className="cd-kh">{TEXT.notCharged.kh}</p>
                            <div className="cd-opts">
                                <span className="pri">{TEXT.optCash.en}<small>{TEXT.optCash.kh}</small></span>
                                <span>{TEXT.optQr.en}<small>{TEXT.optQr.kh}</small></span>
                            </div>
                            <div className="cd-staff">🙋 {TEXT.help.en}</div>
                        </div>
                    </div>
                )}

                {pane === 'paid' && snap && (
                    <div className="cd-pane" key={'paid' + snap.seq}>
                        <div className="cd-confetti">
                            {Array.from({ length: 26 }, (_, i) => (
                                <i key={i} style={{
                                    left: ((i * 37) % 100) + '%',
                                    background: ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#a78bfa'][i % 5],
                                    animationDelay: (i % 9) * 0.25 + 's',
                                    animationDuration: 2.2 + (i % 5) * 0.3 + 's',
                                }} />
                            ))}
                        </div>
                        <div className="cd-poster cd-green">
                            <div className="cd-ico">✅</div>
                            <h2><Bi t={TEXT.paidT} /></h2>
                            <p>{TEXT.paidP.en}</p>
                            <div className="cd-paid-amt">{usd(snap.total)}</div>
                            {snap.method === 'cash' && snap.changeUSD && snap.changeUSD > 0 ? (
                                <p className="cd-change">{TEXT.change.en}: {usd(snap.changeUSD)} · {khr(snap.changeKH || 0)}</p>
                            ) : null}
                            <p className="cd-kh">{TEXT.paidP.kh}</p>
                        </div>
                    </div>
                )}
            </section>

            </>)}

            {/* tiny status dot (bottom-left) and full-screen button (top-right while moving the mouse) */}
            <div className={'cd-link cd-link-' + link} title={link === 'relay' ? 'Connected to the cashier (network)' : link === 'tab' ? 'Connected to the cashier (same browser)' : 'Waiting for the cashier screen'} />
            <button type="button" className={'cd-full' + (showBtn ? ' on' : '')} onClick={goFull}>⛶ Full screen</button>
        </main>
    );
}