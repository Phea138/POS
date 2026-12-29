'use client';
/*
  Loads your ORIGINAL .js files exactly as they are (no edits, no conversion).

  Why this file exists:
  NewScript.js (and the scripts of the Navbar pages) use  window.onload = ...  or
  document.addEventListener("DOMContentLoaded", ...)
  A normal <Script> tag in Next.js loads AFTER the page has already finished loading,
  so those events never happen and the page would not start.
  This loader loads your files in order, then fires both events once (only if the browser
  has already fired them), so your code starts exactly like it did in the old .html page.

  Rule: always open pages that use this loader with a FULL page load
  (<a href>, window.location.href), not router.push / <Link>.
  Your scripts use top-level `let`/`const`, which can only run once per page load.
*/
import { useEffect } from 'react';

declare global {
    interface Window {
        __legacyScripts?: Record<string, Promise<void>>;
        __legacyStarted?: boolean;
    }
}

function loadOnce(src: string): Promise<void> {
    window.__legacyScripts = window.__legacyScripts || {};
    if (!window.__legacyScripts[src]) {
        window.__legacyScripts[src] = new Promise<void>((resolve) => {
            const el = document.createElement('script');
            el.src = src;
            el.async = false;
            el.onload = () => resolve();
            /* like a browser: a script that fails to load does not stop the next ones */
            el.onerror = () => { console.error('Cannot load ' + src); resolve(); };
            document.body.appendChild(el);
        });
    }
    return window.__legacyScripts[src];
}

export default function LegacyScripts({ scripts }: { scripts: string[] }) {
    useEffect(() => {
        if (window.__legacyStarted) return;   /* dev mode runs effects twice */
        window.__legacyStarted = true;

        (async () => {
            for (const src of scripts) await loadOnce(src);   /* keep your order */
            /* Fire an event ourselves only if the browser has ALREADY fired the real one;
               otherwise the real one is still coming and your code receives it (never twice). */
            if (document.readyState !== 'loading') document.dispatchEvent(new Event('DOMContentLoaded'));
            if (document.readyState === 'complete') window.dispatchEvent(new Event('load'));
        })().catch(console.error);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return null;
}
