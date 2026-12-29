/*
  /banner-store?db=<store id>        (NOT under /api/, so the /api/* rewrite to Express does not catch it)
    GET   -> the list of banners, in display order
    POST  -> upload one picture  (multipart form: "file" + "index")
*/
import { MAX_BYTES, MIME_EXT, locked, newId, readList, removeFile, saveFile, sorted, storeOf, writeList, type BannerMeta } from './store';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const noCache = { 'Cache-Control': 'no-store' };

const noStore = () => Response.json({ error: 'No store selected - please log in first.' }, { status: 400 });

export async function GET(request: Request) {
    const db = storeOf(request);
    if (!db) return Response.json({ banners: [] }, { headers: noCache });      /* unknown store: nothing to show */
    return Response.json({ banners: sorted(await readList(db)) }, { headers: noCache });
}

export async function POST(request: Request) {
    const db = storeOf(request);
    if (!db) return noStore();
    let form: FormData;
    try { form = await request.formData(); } catch { return Response.json({ error: 'Bad upload.' }, { status: 400 }); }

    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) return Response.json({ error: 'Please choose an image.' }, { status: 400 });
    const ext = MIME_EXT[file.type];
    if (!ext) return Response.json({ error: 'Only PNG, JPG, WEBP or GIF images are allowed.' }, { status: 415 });
    if (file.size > MAX_BYTES) return Response.json({ error: 'Image is too big (max 5 MB).' }, { status: 413 });

    const idx = parseInt(String(form.get('index') ?? ''), 10);

    try {
        const banner = await locked(async () => {
            const list = await readList(db);
            const b: BannerMeta = {
                id: newId(),
                name: file.name.slice(0, 120) || 'banner.' + ext,
                ext, mime: file.type,
                index: Number.isFinite(idx) && idx > 0 ? idx : list.reduce((m, x) => Math.max(m, x.index), 0) + 1,
                active: true,
                createdAt: Date.now(),
            };
            await saveFile(db, b, Buffer.from(await file.arrayBuffer()));
            try { await writeList(db, [...list, b]); } catch (e) { await removeFile(db, b); throw e; }
            return b;
        });
        return Response.json({ banner }, { status: 201 });
    } catch (e) {
        console.error('banner upload failed:', e);
        return Response.json({ error: 'Could not save the image on the server.' }, { status: 500 });
    }
}
