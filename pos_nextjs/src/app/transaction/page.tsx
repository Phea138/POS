'use client';
/* replaces StransactionRecord/stransaction.html
   The markup below is generated from your file: same ids, same classes, same inline styles.
   - CSS : public/StransactionRecord/transactionStyle.css  (your file, copied unchanged, linked below)
   - JS  : public/StransactionRecord/stransaction.js  (your file, copied unchanged, loaded by LegacyScripts) */
import LegacyScripts from '../components/LegacyScripts';

/* functions that live in public/StransactionRecord/stransaction.js */
declare function doExport(...args: unknown[]): void;
declare function filt(...args: unknown[]): void;
declare function onRangeChange(...args: unknown[]): void;
declare function show(...args: unknown[]): void;

export default function TransactionPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;900&family=Lora:ital,wght@0,400;0,500;0,600;1,400&display=swap"} />
            <link rel="stylesheet" href="/StransactionRecord/transactionStyle.css" />
        {/* ═══════════════ SIDEBAR ═══════════════ */}
        <aside className="sb">
          <div className="sb-top">
            <a className="back-btn" href="/new-order">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </a>
            <div className="sb-brand">
              <div className="sb-cup">☕</div>
              <div className="sb-title">Transaction<br />Record</div>
            </div>
            <div className="sb-divider"></div>
          </div>

          <nav className="sb-nav">
            <button className="nv on" id="nb-paid" onClick={() => show('paid')}>
              Transaction Paid <span className="np" id="pp">0</span>
            </button>{" "}<button className="nv" id="nb-deleted" onClick={() => show('deleted')}>
              Transaction Deleted <span className="np" id="pd">0</span>
            </button>{" "}<button className="nv" id="nb-export" onClick={() => show('export')}>
              Export Sale
            </button>
          </nav>
          <div className="sb-footer">Coffee Shop POS</div>
        </aside>

        {/* ═══════════════ MAIN ═══════════════ */}
        <main className="main">

          {/* ── PAGE: PAID ── */}
          <div className="page show" id="pg-paid">
            <div className="ph">
              <div className="ph-title">Transaction Paid</div>
              <div className="ph-line"></div>
            </div>

            <div className="stats">
              <div className="sc sg">
                <div className="sc-label">Total Revenue</div>
                <div className="sc-val" id="pr">$0.00</div>
                <div className="sc-stamp">$</div>
              </div>
              <div className="sc sb">
                <div className="sc-label">Total Transaction</div>
                <div className="sc-val" id="pc">0</div>
                <div className="sc-stamp">#</div>
              </div>
              <div className="sc sgold">
                <div className="sc-label">Average Transaction</div>
                <div className="sc-val" id="pa">$0.00</div>
                <div className="sc-stamp">≈</div>
              </div>
            </div>

            <div className="sr-row">
              <div className="search-wrap">
                <input type="text" placeholder="Enter Invoice ID…" onInput={(e) => filt('pb',e.currentTarget.value)} />{" "}<button>
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth="2">
                    <circle cx="11" cy="11" r="6" />
                    <path strokeLinecap="round" d="M21 21l-3.5-3.5" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="tbl-outer">
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Table Number</th>
                      <th>Date Time</th>
                      <th>Payment Method</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody id="pb"></tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ── PAGE: DELETED ── */}
          <div className="page" id="pg-deleted">
            <div className="ph">
              <div className="ph-title">Transaction Deleted</div>
              <div className="ph-line" style={{ background: "linear-gradient(90deg,var(--red),transparent)" }}></div>
            </div>

            <div className="stats">
              <div className="sc sr">
                <div className="sc-label">Total Deleted Transactions</div>
                <div className="sc-val" id="dc">0</div>
                <div className="sc-stamp">✕</div>
              </div>
              <div className="sc sr">
                <div className="sc-label">Total Amount Lost</div>
                <div className="sc-val" id="da">$0.00</div>
                <div className="sc-stamp">$</div>
              </div>
            </div>

            <div className="sr-row">
              <div className="search-wrap">
                <input type="text" placeholder="Enter Invoice ID…" onInput={(e) => filt('db',e.currentTarget.value)} />{" "}<button>
                  <svg fill="none" viewBox="0 0 24 24" strokeWidth="2">
                    <circle cx="11" cy="11" r="6" />
                    <path strokeLinecap="round" d="M21 21l-3.5-3.5" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="tbl-outer">
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Invoice ID</th>
                      <th>Table Number</th>
                      <th>Date Time</th>
                      <th>Status</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody id="db"></tbody>
                </table>
              </div>
            </div>
          </div>

          {/* ── PAGE: EXPORT ── */}
          <div className="page" id="pg-export">
            <div className="ph">
              <div className="ph-title">Export Sale</div>
              <div className="ph-line" style={{ background: "linear-gradient(90deg,var(--blue),transparent)" }}></div>
            </div>

            <div className="exp-body">

              {/* LEFT: config card only, no preview */}
              <div className="exp-left">
                <div className="exp-card">
                  <h3>Export Configuration</h3>

                  {/* ── Date row ── */}
                  <div className="cfg-label">Select Date</div>
                  <div className="cfg-row">
                    <div className="date-grp">
                      <label>Pick Start Date</label>{" "}<input type="date" id="ds" onChange={() => onRangeChange()} />
                    </div>
                    <span className="to-sep">To</span>
                    <div className="date-grp">
                      <label>Pick End Date</label>{" "}<input type="date" id="de" onChange={() => onRangeChange()} />
                    </div>
                  </div>

                  {/* ── Time row ── */}
                  <div className="cfg-label" style={{ marginTop: "20px" }}>Select Time</div>
                  <div className="cfg-row">
                    <div className="date-grp">
                      <label>Start Time</label>{" "}<input type="time" id="ts" onChange={() => onRangeChange()} />
                    </div>
                    <span className="to-sep">To</span>
                    <div className="date-grp">
                      <label>End Time</label>{" "}<input type="time" id="te" onChange={() => onRangeChange()} />
                    </div>
                  </div>

                  <button className="exp-btn" onClick={() => doExport()}>
                    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                    </svg>
                    Export as Excel
                  </button>
                </div>
              </div>

              {/* RIGHT: summary cards */}
              <div className="exp-right">
                <div className="sum-card sgold">
                  <div className="s-lbl">Total Amount Paid</div>
                  <div className="s-val" id="etp">$0.00</div>
                  <div className="wm">$</div>
                </div>
                <div className="sum-card sb">
                  <div className="s-lbl">Total Transactions</div>
                  <div className="s-val" id="etc">0</div>
                  <div className="wm">#</div>
                </div>
                <div className="sum-card sg">
                  <div className="s-lbl">Total Amount Filtered</div>
                  <div className="s-val" id="efa">$0.00</div>
                  <div className="wm">$</div>
                </div>
                <div className="sum-card sr">
                  <div className="s-lbl">Total Deleted Transactions</div>
                  <div className="s-val" id="ede">0</div>
                  <div className="wm">✕</div>
                </div>
              </div>

            </div>
          </div>

        </main>

            <LegacyScripts scripts={[
                'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
                '/StransactionRecord/stransaction.js',
            ]} />
        </>
    );
}
