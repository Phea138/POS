'use client';
/* replaces invoice/invoice.html
   The markup below is generated from your file: same ids, same classes, same inline styles.
   - CSS : public/invoice/invoiceStyle.css  (your file, copied unchanged, linked below)
   - JS  : public/invoice/invoiceScript.js  (your file, copied unchanged, loaded by LegacyScripts) */
import LegacyScripts from '../components/LegacyScripts';

export default function InvoicePage() {
    return (
        <>
            <link rel="stylesheet" href="/invoice/invoiceStyle.css" />
            <div className="receipt" id="receiptContent">

                {/* ===== HEADER ===== */}

                <div className="header">
                    <h1>COFFEE SHOP</h1>
                    <div className="invoice-Kh">វិក្កយបិត្រ/Invoice</div>
                </div>

                {/* ===== INFO ===== */}

                <div className="info">
                    <p>Invoice ID &nbsp;&nbsp; :  <span id="invoiceID"></span></p>
                    <p>Table Number: <span id="tableNumber"></span></p>
                    {/* <p>Order Type &nbsp;&nbsp; : Dince in/Takeaway</p> */}
                     <p>Order Type &nbsp;&nbsp; :{" "}
                     <span id="orderTypeDisplay"></span>
                     </p>
                    <div className="date-time">
                        <span id="orderDate"></span>{" "}<span id="orderTime"></span>
                    </div>
                </div>

                {/* ===== SUMMARY ORDER ===== */}

                <p className="section-title">Summary Order</p>

                <table className="item-table">
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th>QTY</th>
                            <th>Unit Price</th>
                            <th>Discount</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody id="receiptItems">
                        {/* filled by JS */}
                    </tbody>
                </table>

                {/* ===== TOTALS ===== */}

                <div className="totals">
                    <div className="totals-row">
                        <span>Grand Total ($)</span>{" "}<span id="grandTotalUSD"></span>
                    </div>
                    <div className="totals-row">
                        <span>Grand Toltal (R)</span>{" "}<span id="grandTotalKH"></span>
                    </div>
                    <div className="totals-row exchange">
                        <span>Exchange Rate:</span>{" "}<span>1$=4,000R</span>
                    </div>
                </div>

                {/* ===== PAYMENT METHOD ===== */}

                <div className="payment-section">
                    <span className="pay-label">Payment Method</span>{" "}<span className="pay-method" id="payMethod"></span>{" "}<span className="pay-amount" id="payAmount"></span>
                </div>

                {/* ===== FOOTER ===== */}

                <div className="footer">
                <p>Location: No.12, St213, Koh Norea Village, Niroth</p>
                <p>Commune, Chbar Ampov District, Phnom Penh</p>
                <br />
                <p>Coffee Shop</p>
                <p>Wi-Fi: 12345678</p>
                <p className="thank-you">Thanks You!</p>
            </div>
            </div>
            {/* Print button */}

            <button className="print-btn" onClick={() => { window.print(); }}>🖨 Print Receipt</button>


            <LegacyScripts scripts={[
                '/invoice/invoiceScript.js',
            ]} />
        </>
    );
}
