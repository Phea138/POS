/*
  /banner-store/<id>?db=<store id>
    GET     -> the picture itself (what the customer screen draws)
    PATCH   -> { active?: boolean, index?: number }
    DELETE  -> remove the banner and its file
*/
import { promises as fs } from 'node:fs';
import { filePath, locked, readList, removeFile, storeOf, writeList } from '../store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };
const okId = (id: string) => /^[a-f0-9]{16}$/.test(id);

export async function GET(req: Request, { params }: Ctx) {
    const { id } = await params;
    const db = storeOf(req);
    if (!db || !okId(id)) return new Response('not found', { status: 404 });
    const b = (await readList(db)).find((x) => x.id === id);
    if (!b) return new Response('not found', { status: 404 });
    try {
        const data = await fs.readFile(filePath(db, b));
        return new Response(new Uint8Array(data), {
            headers: { 'Content-Type': b.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
        });
    } catch {
        return new Response('not found', { status: 404 });
    }
}

export async function PATCH(request: Request, { params }: Ctx) {
    const { id } = await params;
    const db = storeOf(request);
    if (!db || !okId(id)) return Response.json({ error: 'Not found.' }, { status: 404 });
    let body: { active?: unknown; index?: unknown };
    try { body = await request.json(); } catch { return Response.json({ error: 'Bad request.' }, { status: 400 }); }

    const banner = await locked(async () => {
        const list = await readList(db);
        const b = list.find((x) => x.id === id);
        if (!b) return null;
        if (typeof body.active === 'boolean') b.active = body.active;
        const n = Number(body.index);
        if (body.index !== undefined && Number.isFinite(n) && n > 0) b.index = Math.floor(n);
        await writeList(db, list);
        return b;
    });
    return banner ? Response.json({ banner }) : Response.json({ error: 'Not found.' }, { status: 404 });
}

export async function DELETE(req: Request, { params }: Ctx) {
    const { id } = await params;
    const db = storeOf(req);
    if (!db || !okId(id)) return Response.json({ error: 'Not found.' }, { status: 404 });
    const found = await locked(async () => {
        const list = await readList(db);
        const b = list.find((x) => x.id === id);
        if (!b) return false;
        await writeList(db, list.filter((x) => x.id !== id));
        await removeFile(db, b);
        return true;
    });
    return found ? Response.json({ ok: true }) : Response.json({ error: 'Not found.' }, { status: 404 });
}
