(function () {
    'use strict';

var items = [];

function iso(d) {
    var z = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate());
}

async function loadItems() {
    if (!POS.requireStore()) return;
    try {
        var products = await POS.api('/api/products');

        items = products.map(function (p) {
            return {
                name:     p.name + (p.size ? ' (' + p.size + ')' : ''),  // size keeps duplicate names distinct
                category: p.category || 'Uncategorized',
                qty:      Number(p.product_amount) || 0,
                min:      POS.lowStock(),   // the level set on the Inventory page
                cost:     Number(p.price) || 0
            };
        });
    } catch (err) {
        console.error('Error loading inventory:', err);
        toast('Failed to load products: ' + err.message, true);
        items = [];
    }
}
    var $ = function (id) { return document.getElementById(id); };
    var money = function (n) { return '$' + Number(n).toFixed(2); };
    var dayOrders = [];     // the stock orders of the selected date
    var loadToken = 0;      // lets a slow answer be ignored when another date was picked meanwhile
    var lastInvoice = null;

    function toast(msg, isError) {
        var t = $('toast');
        t.textContent = msg;
        t.className = 'toast show' + (isError ? ' error' : '');
        setTimeout(function () { t.className = 'toast'; }, 2500);
    }
    function td(text, cls) {
        var c = document.createElement('td');
        c.textContent = text;
        if (cls) c.className = cls;
        return c;
    }
    function downloadCSV(name, lines) {
        var csv = lines.map(function (r) {
            return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
        }).join('\n');
        var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = name;
        a.click();
    }
    function doPrint(mode) {
        var oldTitle = document.title;
        document.title = mode === 'invoice' && lastInvoice ? lastInvoice.no
            : mode === 'report' ? 'Stock Orders ' + $('reportDate').value : 'Inventory Report';
        document.body.classList.add('printing-' + mode);
        window.print(); // blocks until the print dialog closes
        document.body.classList.remove('printing-' + mode);
        document.title = oldTitle;
    }

    /* ---------------- Tabs ---------------- */
    document.querySelectorAll('.tab-btn').forEach(function (b) {
        b.addEventListener('click', function () {
            document.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.toggle('active', x === b); });
            document.querySelectorAll('.tab-content').forEach(function (t) { t.classList.toggle('active', t.id === b.dataset.tab); });
        });
    });

    /* ---------------- Stock orders list (the saved order invoices of one date) ---------------- */
    function addDays(dateStr, n) {
        var p = dateStr.split('-');
        return iso(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + n));   // local date, no timezone shift
    }

    function orderCard(o) {
        var card = document.createElement('div');
        card.className = 'order-card';

        var head = document.createElement('div');
        head.className = 'order-card__head';
        var no = document.createElement('strong'); no.textContent = o.invoice_no;
        var sup = document.createElement('span'); sup.className = 'order-card__supplier'; sup.textContent = o.supplier || '-';
        var time = document.createElement('span'); time.className = 'order-card__time'; time.textContent = o.time ? 'Created ' + o.time : '';
        var tot = document.createElement('span'); tot.className = 'order-card__total'; tot.textContent = money(o.total);
        [no, sup, time, tot].forEach(function (x) { head.appendChild(x); });
        card.appendChild(head);

        var meta = [o.contact, o.note ? 'Note: ' + o.note : ''].filter(Boolean).join('   \u2022   ');
        if (meta) {
            var m = document.createElement('p'); m.className = 'order-card__meta'; m.textContent = meta;
            card.appendChild(m);
        }

        var wrap = document.createElement('div'); wrap.className = 'table-wrap';
        var tbl = document.createElement('table'); tbl.className = 'report-table';
        var thead = document.createElement('thead'), hr = document.createElement('tr');
        ['Product', 'Qty', 'Unit Cost', 'Total'].forEach(function (t, i) {
            var th = document.createElement('th'); th.textContent = t;
            if (i >= 1) th.className = 'num';
            hr.appendChild(th);
        });
        thead.appendChild(hr); tbl.appendChild(thead);
        var tb = document.createElement('tbody');
        o.lines.forEach(function (l) {
            var tr = document.createElement('tr');
            tr.appendChild(td(l.name));
            tr.appendChild(td(l.qty, 'num'));
            tr.appendChild(td(money(l.cost), 'num'));
            tr.appendChild(td(money(l.line_total), 'num'));
            tb.appendChild(tr);
        });
        tbl.appendChild(tb); wrap.appendChild(tbl); card.appendChild(wrap);
        return card;
    }

    function renderOrders(date) {
        var list = $('ordersList');
        list.innerHTML = '';
        var grand = 0, lineCount = 0;
        dayOrders.forEach(function (o) {
            grand += o.total;
            lineCount += o.lines.length;
            list.appendChild(orderCard(o));
        });
        $('ordersSummary').textContent = dayOrders.length
            ? dayOrders.length + (dayOrders.length === 1 ? ' order' : ' orders') + '  \u2022  ' + lineCount +
              (lineCount === 1 ? ' item' : ' items') + '  \u2022  Total ' + money(grand)
            : 'No stock was ordered on ' + date + '.';
    }

    async function loadOrders() {
        var date = $('reportDate').value;
        if (!date) return toast('Please select a date', true);
        if (!POS.requireStore()) return;
        var token = ++loadToken;
        $('reportTitle').textContent = 'Stock Orders \u2014 ' + date;
        $('ordersSummary').textContent = 'Loading...';
        try {
            var rows = await POS.api('/api/stock-orders', undefined, { date: date });
            if (token !== loadToken) return;            // another date was picked while this one loaded
            dayOrders = Array.isArray(rows) ? rows : [];
        } catch (err) {
            if (token !== loadToken) return;
            console.error('Error loading stock orders:', err);
            dayOrders = [];
            $('ordersList').innerHTML = '';
            $('ordersSummary').textContent = 'Could not load the orders for ' + date + '.';
            return toast('Failed to load stock orders: ' + err.message, true);
        }
        renderOrders(date);
    }

    function shiftDate(n) {
        var d = $('reportDate');
        if (!d.value) d.value = iso(new Date());
        d.value = addDays(d.value, n);
        loadOrders();
    }

    $('reportDate').value = iso(new Date());
    $('btnGenerateReport').addEventListener('click', loadOrders);
    $('reportDate').addEventListener('change', loadOrders);
    $('btnPrevDay').addEventListener('click', function () { shiftDate(-1); });
    $('btnNextDay').addEventListener('click', function () { shiftDate(1); });
    $('btnToday').addEventListener('click', function () { $('reportDate').value = iso(new Date()); loadOrders(); });
    $('btnPrintReport').addEventListener('click', function () {
        if (!dayOrders.length) return toast('No orders to print for this date', true);
        doPrint('report');
    });
    $('btnExportReport').addEventListener('click', function () {
        if (!dayOrders.length) return toast('No orders to export for this date', true);
        var date = $('reportDate').value;
        var grand = 0;
        var lines = [['Stock orders on', date], ['Invoice', 'Supplier', 'Product', 'Qty', 'Unit Cost', 'Total']];
        dayOrders.forEach(function (o) {
            grand += o.total;
            o.lines.forEach(function (l) {
                lines.push([o.invoice_no, o.supplier, l.name, l.qty, l.cost.toFixed(2), l.line_total.toFixed(2)]);
            });
        });
        lines.push(['', '', '', '', 'Grand Total', grand.toFixed(2)]);
        downloadCSV('stock_orders_' + date + '.csv', lines);
        toast('Orders exported');
    });

    /* ---------------- Order stock invoice ---------------- */
    function findItem(name) {
        for (var i = 0; i < items.length; i++) if (items[i].name === name) return items[i];
        return null;
    }

    function updateOrderTotal() {
        var total = 0;
        document.querySelectorAll('#orderBody tr').forEach(function (tr) {
            var qty = parseFloat(tr.querySelector('.o-qty').value) || 0;
            var cost = parseFloat(tr.querySelector('.o-cost').value) || 0;
            var line = qty * cost;
            tr.querySelector('.o-line').textContent = money(line);
            total += line;
        });
        $('orderTotal').textContent = money(total);
    }

    function addOrderRow(name, qty) {
        var tr = document.createElement('tr');

        var sel = document.createElement('select');
        items.forEach(function (it) {
            var o = document.createElement('option');
            o.value = it.name; o.textContent = it.name;
            sel.appendChild(o);
        });
        if (name) sel.value = name;
        var c1 = document.createElement('td'); c1.appendChild(sel); tr.appendChild(c1);

        var stock = td('', 'num o-stock'); tr.appendChild(stock);

        var q = document.createElement('input');
        q.type = 'number'; q.min = '1'; q.step = '1'; q.className = 'o-qty'; q.value = qty || 1;
        var c3 = document.createElement('td'); c3.className = 'num'; c3.appendChild(q); tr.appendChild(c3);

        var cost = document.createElement('input');
        cost.type = 'number'; cost.min = '0'; cost.step = '0.01'; cost.className = 'o-cost';
        var c4 = document.createElement('td'); c4.className = 'num'; c4.appendChild(cost); tr.appendChild(c4);

        tr.appendChild(td('$0.00', 'num o-line'));

        var del = document.createElement('button');
        del.type = 'button'; del.className = 'btn-remove'; del.title = 'Remove';
        del.innerHTML = '<span class="material-symbols-outlined">delete</span>';
        del.addEventListener('click', function () { tr.remove(); updateOrderTotal(); });
        var c6 = document.createElement('td'); c6.appendChild(del); tr.appendChild(c6);

        function syncProduct() {
            var it = findItem(sel.value);
            stock.textContent = it ? it.qty : '';
            cost.value = it ? it.cost.toFixed(2) : '';
            updateOrderTotal();
        }
        sel.addEventListener('change', syncProduct);
        q.addEventListener('input', updateOrderTotal);
        cost.addEventListener('input', updateOrderTotal);

        $('orderBody').appendChild(tr);
        syncProduct();
    }

    /* The invoice number only counts up after the order is really saved, so a failed save does not use up a number. */
    function peekInvoiceNo() {
        var n = 1;
        try { n = (parseInt(localStorage.getItem('invoice_counter'), 10) || 0) + 1; } catch (e) {}
        return 'PO-' + String(n).padStart(4, '0');
    }
    function useInvoiceNo() {
        try { localStorage.setItem('invoice_counter', (parseInt(localStorage.getItem('invoice_counter'), 10) || 0) + 1); } catch (e) {}
    }

    async function makeInvoice() {
        var supplier = $('supplierName').value.trim();
        if (!supplier) return toast('Enter the supplier name', true);

        var lines = [];
        document.querySelectorAll('#orderBody tr').forEach(function (tr) {
            var qty = parseFloat(tr.querySelector('.o-qty').value) || 0;
            var cost = parseFloat(tr.querySelector('.o-cost').value) || 0;
            if (qty > 0) lines.push({ name: tr.querySelector('select').value, qty: qty, cost: cost, total: qty * cost });
        });
        if (!lines.length) return toast('Add at least one item', true);

        var invoice = {
            no: peekInvoiceNo(),
            date: $('invoiceDate').value || iso(new Date()),
            supplier: supplier,
            contact: $('supplierContact').value.trim(),
            note: $('invoiceNote').value.trim(),
            lines: lines,
            total: lines.reduce(function (a, l) { return a + l.total; }, 0)
        };

        /* save the order, so it shows up in the Stock Orders list on its date */
        var btn = $('btnMakeInvoice');
        btn.disabled = true;
        try {
            await POS.api('/api/stock-orders', POS.json('POST', {
                no: invoice.no, date: invoice.date, supplier: invoice.supplier,
                contact: invoice.contact, note: invoice.note,
                lines: invoice.lines.map(function (l) { return { name: l.name, qty: l.qty, cost: l.cost }; })
            }));
        } catch (err) {
            console.error('Saving the stock order failed:', err);
            btn.disabled = false;
            return toast('Invoice NOT saved: ' + err.message, true);
        }
        btn.disabled = false;
        useInvoiceNo();

        lastInvoice = invoice;
        renderInvoice(lastInvoice);
        $('invoiceArea').style.display = 'block';
        $('invoiceArea').scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast('Invoice ' + lastInvoice.no + ' created and saved');
        loadOrders();   // keeps the Stock Orders list up to date
    }

    function renderInvoice(inv) {
        var sheet = $('invoiceSheet');
        sheet.innerHTML = '';

        var head = document.createElement('div'); head.className = 'inv-head';
        var left = document.createElement('div');
        var h = document.createElement('h3'); h.textContent = 'Stock Order Invoice'; left.appendChild(h);
        [['Supplier: ', inv.supplier], inv.contact ? ['', inv.contact] : null].forEach(function (x) {
            if (!x) return;
            var p = document.createElement('p'); p.textContent = x[0] + x[1]; left.appendChild(p);
        });
        var right = document.createElement('div'); right.className = 'right';
        ['Invoice No: ' + inv.no, 'Date: ' + inv.date].forEach(function (s) {
            var p = document.createElement('p'); p.textContent = s; right.appendChild(p);
        });
        head.appendChild(left); head.appendChild(right); sheet.appendChild(head);

        var wrap = document.createElement('div'); wrap.className = 'table-wrap';
        var tbl = document.createElement('table'); tbl.className = 'report-table';
        var thead = document.createElement('thead'), hr = document.createElement('tr');
        ['#', 'Product', 'Qty', 'Unit Cost', 'Total'].forEach(function (t, i) {
            var th = document.createElement('th'); th.textContent = t;
            if (i >= 2) th.className = 'num';
            hr.appendChild(th);
        });
        thead.appendChild(hr); tbl.appendChild(thead);

        var tb = document.createElement('tbody');
        inv.lines.forEach(function (l, i) {
            var tr = document.createElement('tr');
            tr.appendChild(td(i + 1)); tr.appendChild(td(l.name));
            tr.appendChild(td(l.qty, 'num')); tr.appendChild(td(money(l.cost), 'num')); tr.appendChild(td(money(l.total), 'num'));
            tb.appendChild(tr);
        });
        tbl.appendChild(tb);

        var tf = document.createElement('tfoot'), fr = document.createElement('tr');
        var lab = td('Grand Total', 'num'); lab.colSpan = 4; lab.style.fontWeight = '700';
        var val = td(money(inv.total), 'num'); val.style.fontWeight = '700';
        fr.appendChild(lab); fr.appendChild(val); tf.appendChild(fr); tbl.appendChild(tf);
        wrap.appendChild(tbl); sheet.appendChild(wrap);

        if (inv.note) {
            var n = document.createElement('p');
            n.style.cssText = 'margin-top:16px;font-size:13px;color:var(--gray-600);';
            n.textContent = 'Note: ' + inv.note;
            sheet.appendChild(n);
        }
    }

    $('invoiceDate').value = iso(new Date());
    $('btnAddRow').addEventListener('click', function () { addOrderRow(); });
    $('btnAddLow').addEventListener('click', function () {
        var low = items.filter(function (i) { return i.qty <= i.min; });
        if (!low.length) return toast('No low stock items');
        $('orderBody').innerHTML = '';
        low.forEach(function (i) { addOrderRow(i.name, Math.max(1, i.min * 2 - i.qty)); });
    });
    $('btnMakeInvoice').addEventListener('click', makeInvoice);
    $('btnPrintInvoice').addEventListener('click', function () { doPrint('invoice'); });

    /* Send the invoice to the store's Telegram bot. The server reads the bot token / chat id
       of this store itself and builds the message from the invoice lines. */
    $('btnTelegramInvoice').addEventListener('click', async function () {
        if (!lastInvoice) return toast('Generate an invoice first', true);
        var btn = this;
        var label = btn.innerHTML;
        btn.disabled = true;
        btn.textContent = 'Sending...';
        try {
            await POS.api('/api/send-stock-invoice', POS.json('POST', {
                invoice: {
                    no: lastInvoice.no, date: lastInvoice.date, supplier: lastInvoice.supplier,
                    contact: lastInvoice.contact, note: lastInvoice.note,
                    lines: lastInvoice.lines.map(function (l) { return { name: l.name, qty: l.qty, cost: l.cost }; })
                }
            }));
            toast('Invoice ' + lastInvoice.no + ' sent to Telegram');
        } catch (err) {
            console.error('Telegram send failed:', err);
            toast(err.message || 'Could not send to Telegram', true);
        } finally {
            btn.innerHTML = label;
            btn.disabled = false;
        }
    });
    $('btnExportInvoice').addEventListener('click', function () {
        if (!lastInvoice) return;
        var lines = [['Invoice', lastInvoice.no], ['Date', lastInvoice.date], ['Supplier', lastInvoice.supplier], ['Product', 'Qty', 'Unit Cost', 'Total']];
        lastInvoice.lines.forEach(function (l) { lines.push([l.name, l.qty, l.cost.toFixed(2), l.total.toFixed(2)]); });
        lines.push(['', '', 'Grand Total', lastInvoice.total.toFixed(2)]);
        downloadCSV(lastInvoice.no + '.csv', lines);
    });

loadItems().then(function () {
    addOrderRow();
    loadOrders();
});
})();