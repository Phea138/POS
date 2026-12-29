public/  = your ORIGINAL css / js, served as they are (never converted).

ALREADY HERE (your files, same content):
  style.css                              <- home page (index.php)
  logIn/login.css                        <- the <style> block of logPage.html
  StartOrder/NewStyle.css, NewScript.js  <- your NewStyle.css / NewScript.js
  Navbar/DineIn.css + .js                <- <style> and <script> of DineIn.html
  Navbar/TakeAway.css + .js              <- <style> and <script> of TakeAway.html
  Navbar/TrackingProduct.css + .js       <- <style> and <script> of TrackingProduct.html
  Navbar/ProductRecord/ProductRecordstyle.css, ProductRecordScript.js
  Navbar/NavbarStyle.css                 <- no page uses it; kept for you
  keyboardComment/keyboard.css           <- shared by both keyboards
  keyboardComment/keyboard.js            <- <script> of keyboard.html
  keyboardComment/promokeyboard.js       <- <script> of promokeyboard.html
  invoice/invoiceStyle.css, invoiceScript.js
  StransactionRecord/transactionStyle.css, stransaction.js

COPY THESE IN YOURSELF (unchanged):
  ManagerApprovel/ManagerApprovel.js
  ManagerApprovel/logManager.css
  img/                                   <- your whole img folder (logo, nav icons, arrow_back_ios...png, delete icon ...)

NOT HERE ON PURPOSE (backend - keep them in XAMPP / Apache exactly as they are):
  Navbar/ProductRecord/db.php, fetchProduct.php, excel.php
  next.config.ts forwards /fetchProduct.php and /excel.php to
  http://localhost/POS_SYSTEM/Navbar/ProductRecord  (change it with the PHP_BASE environment variable).

NEEDS INTERNET (same as your original page): the transaction page loads the Excel library from
  https://cdn.sheetjs.com/xlsx-0.20.3/...   and the pages load Google Fonts.

PAGES  ->  NEW ADDRESS                        (old addresses still work and are redirected)
  index.php                  /
  logPage.html               /login
  New.html                   /new-order
  DineIn.html / TakeAway.html / TrackingProduct.html   /dine-in  /takeaway  /tracking-product
  ProductRecord.php          /product-record
  keyboard.html / promokeyboard.html   /keyboard-comment  /promo-keyboard   (the iframes of the new-order page)
  invoice.html               /invoice
  stransaction.html          /transaction

NOT CONVERTED YET (so these buttons have no page yet): Settings -> /setting/product.


WHERE TO PUT IT / HOW TO RUN (inside your POS_SYSTEM folder)
-------------------------------------------------------------
POS_SYSTEM/
  pos_backend/      node server.js            -> http://localhost:3000   (unchanged)
  bakong_backend/   uvicorn ... --port 8000   -> http://127.0.0.1:8000   (unchanged)
  pos_nextjs/       npm install, then npm run dev (or: npm run build && npm start)  -> http://localhost:3001
  Apache (XAMPP)    keeps serving the PHP data files (fetchProduct.php, excel.php, db.php)

next.config.ts has turbopack.root pinned to this folder, so the package.json / node_modules that
already exist in POS_SYSTEM do not confuse Next.js.

The Bakong backend must allow the browser address http://localhost:3001 in its CORS settings
(the page calls http://127.0.0.1:8000/payment/create and /payment/check directly from the browser).

MANAGER LOGIN BEFORE SETTINGS
  src/app/components/ManagerGate.tsx  is placed on dine-in, takeaway and tracking-product. Clicking a
  /setting/... link opens the manager password popup first (store manager password from login).
  Approval lasts 30 minutes in that browser tab; the settings pages check it too (common.js).
  A new page with a Settings link only needs:  import ManagerGate ...  and  <ManagerGate />

