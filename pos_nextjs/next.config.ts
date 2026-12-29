import type { NextConfig } from 'next';
import path from 'node:path';

/*
  Your original JS files (NewScript.js, ManagerApprovel.js, the Navbar page scripts ...) stay UNCHANGED.
  Inside them there are hard-coded jumps to the old .html / .php pages, e.g.
      window.location.href = "../Navbar/DineIn.html"
      window.location.href = "/POS_SYSTEM/index.php"
  These redirects send those old addresses to the new Next.js pages
  (the ?query part, like ?view=123, is kept automatically).
*/
const LEGACY_TO_NEW: Record<string, string> = {
    '/index.php':                              '/',
    '/loginPage.html':                         '/login',
    '/logIn/logPage.html':                     '/login',
    '/Navbar/DineIn.html':                     '/dine-in',
    '/Navbar/TakeAway.html':                   '/takeaway',
    '/Navbar/TrackingProduct.html':            '/tracking-product',
    '/Navbar/ProductRecord/ProductRecord.php': '/product-record',
    '/StartOrder/New.html':                    '/new-order',
    '/StransactionRecord/stransaction.html':   '/transaction',
    '/setting/product/product.html':           '/setting/product',
    '/keyboardComment/keyboard.html':          '/keyboard-comment',
    '/keyboardComment/promokeyboard.html':     '/promo-keyboard',
    '/invoice/invoice.html':                   '/invoice',
    '/setting/category/category.html':         '/setting/category',
    '/setting/color/color.html':               '/setting/color',
    '/setting/inventory/inventory.html':       '/setting/inventory',
};

/* each old address worked with and without the /POS_SYSTEM prefix
   (letter case does not matter: /KeyboardComment/... and /keyboardComment/... both work) */
const legacyRedirects = Object.entries(LEGACY_TO_NEW).flatMap(([from, to]) => [
    { source: from,                 destination: to, permanent: false },
    { source: '/POS_SYSTEM' + from, destination: to, permanent: false },
]);

/*
  The two PHP data files of ProductRecord (fetchProduct.php, excel.php) are BACKEND and are NOT
  converted. They keep running on Apache/XAMPP. ProductRecordScript.js calls them with a relative
  address, so from the new page they arrive here; this proxies them to Apache.
  Change PHP_BASE if your folder is somewhere else (env var PHP_BASE).
*/
const PHP_BASE = process.env.PHP_BASE || 'http://localhost/POS_SYSTEM/Navbar/ProductRecord';

const nextConfig: NextConfig = {
    /* pos_nextjs sits INSIDE your POS_SYSTEM folder, next to pos_backend and bakong_backend, and that
       parent folder has its own package.json / package-lock.json. Without this line Next.js picks the
       parent folder as the project root (warning "detected multiple lockfiles") and scans everything
       in it, including bakong_backend/venv. This pins the root to pos_nextjs itself. */
    turbopack: { root: path.resolve(__dirname) },

    /* Only for `npm run dev`: Next blocks other addresses than localhost by default.
       If you open the dev site from a tablet / another PC (http://192.168.x.x:3001), add that address:
       allowedDevOrigins: ['192.168.1.20'],
       (`npm run build` + `npm start` is not affected.) */

    async redirects() {
        return legacyRedirects;
    },

    /* Your Express backend keeps running on port 3000 (unchanged).
       Next.js runs on 3001 (see package.json). */
    async rewrites() {
        return [
            { source: '/api/:path*',      destination: 'http://localhost:3000/api/:path*' },
            { source: '/checkPromo',      destination: 'http://localhost:3000/checkPromo' },
            { source: '/fetchProduct.php', destination: PHP_BASE + '/fetchProduct.php' },
            { source: '/excel.php',        destination: PHP_BASE + '/excel.php' },
        ];
    },
};

export default nextConfig;
