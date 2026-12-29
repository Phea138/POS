'use client';
/*
  Full-page banner for the customer screen

  Shown on the whole customer screen while there is no order to show (the cashier is not on
  New Order, or the order is empty). The posters swipe one after the other.
  The pictures are the ones uploaded in  Settings -> Banner  for THIS store (db id) (stored by src/app/banner-store).
  The list is re-read every REFRESH_SECONDS, so a new upload appears without reloading this screen.
  No picture uploaded yet: a clean "Welcome to <store>" page is shown.
*/
import { useEffect, useMemo, useRef, useState } from 'react';
import './customer-banner.css';

interface Banner {
    src: string;                      /* '/banner-store/<id>' */
    title?: string;                   /* optional big line on the poster */
    text?: string;                    /* optional small line under the title */
    seconds?: number;                 /* optional: how long this poster stays (default BANNER_SECONDS) */
    fit?: 'contain' | 'cover';        /* 'contain' = whole poster visible (default) · 'cover' = fills the screen, edges may be cut */
}

const BANNER_SECONDS = 5;      /* each poster stays 5 seconds, then swipes to the next one */
const SWIPE_MS = 800;          /* speed of the swipe */
const SHOW_DOTS = true;        /* the small dots at the bottom */
const REFRESH_SECONDS = 15;    /* how often the uploaded list is checked */

export default function CustomerBanner({ store, db }: { store: string; db: string }) {
    /* draw the posters only in the browser (an image that fails during the server render
       would fail before React can listen to it, and a missing poster must be skipped) */
    const [mounted, setMounted] = useState(false);
    const [list, setList] = useState<Banner[]>([]);
    const [broken, setBroken] = useState<string[]>([]);
    const [idx, setIdx] = useState(0);
    const [prev, setPrev] = useState<number | null>(null);
    const lastIdx = useRef(0);

    const posters = useMemo(() => list.filter((b) => !broken.includes(b.src)), [list, broken]);
    const n = posters.length;
    const at = n ? idx % n : 0;
    const cur = n ? posters[at] : null;
    const secs = cur?.seconds || BANNER_SECONDS;

    useEffect(() => { setMounted(true); }, []);

    /* read the uploaded banners now and then (only active ones, already in the order set in Settings) */
    useEffect(() => {
        let alive = true;
        let sig = '\u0000';
        if (!db) { setList([]); return; }          /* store not known yet: welcome page */
        const load = async () => {
            try {
                const r = await fetch('/banner-store?db=' + encodeURIComponent(db), { cache: 'no-store' });
                if (!r.ok) return;
                const d = await r.json();
                const next: Banner[] = (Array.isArray(d.banners) ? d.banners : [])
                    .filter((b: { active?: boolean }) => b.active)
                    .map((b: { id: string }) => ({ src: '/banner-store/' + b.id + '?db=' + encodeURIComponent(db) }));
                const s2 = next.map((b) => b.src).join(',');
                if (alive && s2 !== sig) { sig = s2; setList(next); }      /* unchanged list: nothing restarts */
            } catch { /* server busy: keep what is on screen */ }
        };
        load();
        const t = setInterval(load, REFRESH_SECONDS * 1000);
        return () => { alive = false; clearInterval(t); };
    }, [db]);

    /* next poster every <secs> seconds */
    useEffect(() => {
        if (n < 2) return;
        const t = setTimeout(() => {
            setPrev(lastIdx.current % n);
            lastIdx.current = lastIdx.current + 1;
            setIdx(lastIdx.current);
        }, secs * 1000);
        return () => clearTimeout(t);
    }, [idx, n, secs]);

    /* the poster that swiped out is removed after the swipe */
    useEffect(() => {
        if (prev === null) return;
        const t = setTimeout(() => setPrev(null), SWIPE_MS + 100);
        return () => clearTimeout(t);
    }, [prev, idx]);

    const slide = (b: Banner, cls: string, key: string) => (
        <div key={key} className={'cd-bslide ' + cls} style={{ ['--swipe' as string]: SWIPE_MS + 'ms', ['--secs' as string]: (b.seconds || BANNER_SECONDS) + 's' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="cd-bslide-bg" src={b.src} alt="" aria-hidden="true" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={'cd-bslide-img ' + (b.fit === 'cover' ? 'cover' : 'contain')} src={b.src} alt={b.title || 'poster'}
                onError={() => setBroken((x) => (x.includes(b.src) ? x : [...x, b.src]))} />
            {(b.title || b.text) && (
                <div className="cd-bslide-cap">
                    {b.title ? <strong>{b.title}</strong> : null}
                    {b.text ? <span>{b.text}</span> : null}
                </div>
            )}
        </div>
    );

    if (!mounted) return <div className="cd-banner" />;

    /* no poster at all (list empty or every file missing): a clean "Welcome to <store>" page */
    if (!cur) {
        return (
            <div className="cd-banner cd-banner-welcome">
                <div className="cd-glow" />
                <div className="cd-bw-inner">
                    <div className="cd-bw-cup">☕</div>
                    <div className="cd-bw-small">Welcome to</div>
                    <h2 className="cd-bw-store">{store}</h2>
                    <div className="cd-bw-kh">សូមស្វាគមន៍មកកាន់ {store}</div>
                </div>
            </div>
        );
    }

    return (
        <div className="cd-banner">
            {prev !== null && prev !== at && posters[prev] ? slide(posters[prev], 'out', 'o' + prev + '-' + idx) : null}
            {slide(cur, idx === 0 ? 'first' : 'in', 'c' + at + '-' + idx)}

            {SHOW_DOTS && n > 1 && (
                <div className="cd-bdots">
                    {posters.map((p, i) => <span key={p.src} className={i === at ? 'on' : ''} />)}
                </div>
            )}
        </div>
    );
}