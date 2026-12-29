/*
  customer-link  (NEW file)

  A tiny relay between the cashier screen and the customer screen.
    POST /customer-link   the cashier screen sends the latest snapshot (items, totals, QR ...)
    GET  /customer-link   the customer screen opens this as a live stream (Server-Sent Events)

  Why it exists: two TABS of the same browser talk directly (BroadcastChannel), but a tablet or
  another laptop cannot. This relay keeps the newest snapshot in memory and pushes it to every
  customer screen that is connected. Nothing is written to disk or to a database.

  Your Express server.js (port 3000) is NOT touched. The path is not under /api/, so the
  /api/* rewrite in next.config.ts does not catch it.

  Safety: the first publisher after the server starts "claims" the link with a random key
  (made by CustomerDisplayPublisher.js). Later POSTs must send the same key, so another device on
  the Wi-Fi cannot replace the QR that the customer sees.
*/
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Snapshot = Record<string, unknown>;
type Client = (chunk: string) => void;

interface Hub {
    key: string | null;
    last: Snapshot | null;
    at: number;
    clients: Set<Client>;
}

/* ONE hub PER STORE (store db id). Before, all stores shared a single hub, so the customer screen of
   store 2 / 3 received store 1's snapshot (db = store_1) and showed store 1's banners.
   globalThis: survives hot reloads in `next dev` */
const g = globalThis as unknown as { __customerHubs?: Map<string, Hub> };
const hubs: Map<string, Hub> = g.__customerHubs || (g.__customerHubs = new Map());

const cleanDb = (v: unknown) => (typeof v === 'string' && /^[a-zA-Z0-9_]{1,64}$/.test(v) ? v : 'default');
function hubOf(db: string): Hub {
    let h = hubs.get(db);
    if (!h) { h = { key: null, last: null, at: 0, clients: new Set() }; hubs.set(db, h); }
    return h;
}

const MAX_BYTES = 400_000;      /* a snapshot with a QR picture is ~20 KB */

function payload(hub: Hub): string | null {
    if (!hub.last) return null;
    const age = Date.now() - hub.at;
    /* do not replay old news to a screen that has just connected: a "paid" screen from last hour,
       or a QR from a cashier screen that was closed without saying goodbye */
    if (age > 30 * 60 * 1000) return null;
    if (hub.last.state === 'paid' && age > 10 * 1000) return null;
    /* ageMs lets the screen continue timers (QR countdown) without trusting its own clock vs the cashier's */
    return 'data: ' + JSON.stringify({ ...hub.last, ageMs: age }) + '\n\n';
}

export async function POST(request: Request) {
    const text = await request.text();
    if (text.length > MAX_BYTES) return new Response('too large', { status: 413 });

    let body: { key?: unknown; snapshot?: unknown; db?: unknown };
    try { body = JSON.parse(text); } catch { return new Response('bad json', { status: 400 }); }

    const key = typeof body.key === 'string' ? body.key : '';
    if (key.length < 16 || key.length > 128) return new Response('bad key', { status: 400 });

    const snapDb = body.snapshot && typeof body.snapshot === 'object' ? (body.snapshot as Snapshot).db : undefined;
    const hub = hubOf(cleanDb(body.db ?? snapDb));

    /* first publisher of THIS store claims the link; if the owner has been silent for 10 minutes (browser data cleared,
       login again ...) a new cashier screen may take over */
    const idle = Date.now() - hub.at > 10 * 60 * 1000;
    if (hub.key === null || idle) hub.key = key;
    else if (hub.key !== key) return new Response('link already claimed by another cashier screen', { status: 403 });

    if (!body.snapshot || typeof body.snapshot !== 'object') return new Response('bad snapshot', { status: 400 });

    hub.last = body.snapshot as Snapshot;
    hub.at = Date.now();

    const msg = payload(hub);
    if (msg) hub.clients.forEach((send) => { try { send(msg); } catch { /* client gone */ } });

    return Response.json({ ok: true, viewers: hub.clients.size });
}

export async function GET(request: Request) {
    const hub = hubOf(cleanDb(new URL(request.url).searchParams.get('db')));
    const enc = new TextEncoder();
    let send: Client | null = null;
    let beat: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
        start(controller) {
            send = (chunk: string) => controller.enqueue(enc.encode(chunk));
            hub.clients.add(send);

            controller.enqueue(enc.encode('retry: 1500\n\n'));          /* browser reconnects after 1.5 s */
            const first = payload(hub);
            if (first) controller.enqueue(enc.encode(first));           /* show the current state at once */

            beat = setInterval(() => {                                   /* keeps tablets / proxies from closing it */
                try { controller.enqueue(enc.encode(': beat\n\n')); } catch { /* closed */ }
            }, 15000);

            request.signal.addEventListener('abort', () => {
                if (beat) clearInterval(beat);
                if (send) hub.clients.delete(send);
                try { controller.close(); } catch { /* already closed */ }
            });
        },
        cancel() {
            if (beat) clearInterval(beat);
            if (send) hub.clients.delete(send);
        },
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream; charset=utf-8',
            'Cache-Control': 'no-cache, no-transform',
            Connection: 'keep-alive',
            'X-Accel-Buffering': 'no',
        },
    });
}