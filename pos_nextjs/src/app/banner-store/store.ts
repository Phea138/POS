/*
  Banner storage (server side only).
  Every store has its own folder (the store database id, e.g. "pos_db"):
    pictures  <pos_nextjs>/data/banners/<store>/<id>.<ext>
    the list  <pos_nextjs>/data/banners/<store>/banners.json
  (Not in /public: Next.js does not serve files that are added to /public while the server is running.)
*/
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export interface BannerMeta {
    id: string;
    name: string;        /* original file name */
    ext: string;         /* png | jpg | webp | gif */
    mime: string;
    index: number;       /* display order (1 = first) */
    active: boolean;     /* false = not shown on the customer screen */
    createdAt: number;
}

export const MAX_BYTES = 5 * 1024 * 1024;
export const MIME_EXT: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
};

const ROOT = path.join(process.cwd(), 'data', 'banners');

/* the store id comes from the address (?db=...): letters, digits and _ only, same rule as pos_backend */
export function storeOf(request: Request): string | null {
    const db = new URL(request.url).searchParams.get('db') || '';
    return /^[a-zA-Z0-9_]{1,64}$/.test(db) ? db : null;
}
const dirOf = (db: string) => path.join(ROOT, db);
const listOf = (db: string) => path.join(dirOf(db), 'banners.json');

export const filePath = (db: string, b: Pick<BannerMeta, 'id' | 'ext'>) => path.join(dirOf(db), b.id + '.' + b.ext);

/* one write at a time, so two quick uploads cannot overwrite each other's list */
let chain: Promise<unknown> = Promise.resolve();
export function locked<T>(fn: () => Promise<T>): Promise<T> {
    const run = chain.then(fn, fn);
    chain = run.catch(() => undefined);
    return run;
}

export async function readList(db: string): Promise<BannerMeta[]> {
    try {
        const arr = JSON.parse(await fs.readFile(listOf(db), 'utf8'));
        return Array.isArray(arr) ? arr : [];
    } catch {
        return [];
    }
}

export async function writeList(db: string, list: BannerMeta[]) {
    await fs.mkdir(dirOf(db), { recursive: true });
    const tmp = listOf(db) + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(list, null, 2));
    await fs.rename(tmp, listOf(db));
}

export const sorted = (l: BannerMeta[]) => [...l].sort((a, b) => a.index - b.index || a.createdAt - b.createdAt);
export const newId = () => crypto.randomBytes(8).toString('hex');
export async function saveFile(db: string, b: BannerMeta, data: Buffer) {
    await fs.mkdir(dirOf(db), { recursive: true });
    await fs.writeFile(filePath(db, b), data);
}
export async function removeFile(db: string, b: BannerMeta) {
    await fs.unlink(filePath(db, b)).catch(() => undefined);
}
