'use client';
/* replaces StartOrder/New.html
   The markup below is generated from your New.html: same ids, same classes, same inline styles.
   Your JS files are NOT converted - LegacyScripts loads them exactly as they are. */
/* functions that live in your unchanged NewScript.js / ManagerApprovel.js */
declare function backToSettingPage1(...args: unknown[]): void;
declare function cancelBakongPayment(...args: unknown[]): void;
declare function cancelBankCardPayment(...args: unknown[]): void;
declare function cancelCloseShift(...args: unknown[]): void;
declare function cancelRemoveTransaction(...args: unknown[]): void;
declare function closeReturnModal(...args: unknown[]): void;
declare function closeSplitBill(...args: unknown[]): void;
declare function confirmBankCardPayment(...args: unknown[]): void;
declare function confirmCloseShift(...args: unknown[]): void;
declare function confirmRemoveTransaction(...args: unknown[]): void;
declare function confirmReturn(...args: unknown[]): void;
declare function confirmSplitBill(...args: unknown[]): void;
declare function goBackPage(...args: unknown[]): void;
declare function goToTransactionRecord(...args: unknown[]): void;
declare function handleBankPayment(...args: unknown[]): void;
declare function handleComment(...args: unknown[]): void;
declare function handleReturnPayment(...args: unknown[]): void;
declare function openCloseShiftConfirm(...args: unknown[]): void;
declare function openManagerModal(...args: unknown[]): void;
declare function openPromo(...args: unknown[]): void;
declare function openRemoveTransactionModal(...args: unknown[]): void;
declare function openSplitBill(...args: unknown[]): void;
declare function splitMoveToB1(...args: unknown[]): void;
declare function splitMoveToB2(...args: unknown[]): void;

import LegacyScripts from '../components/LegacyScripts';

export default function NewOrderPage() {
    return (
        <>
            <link rel="stylesheet" href={"https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0&icon_names=backspace"} />
            <link rel="stylesheet" href="/StartOrder/NewStyle.css" />
            <link rel="stylesheet" href="/ManagerApprovel/logManager.css" />

            {/* ===== PAYMENT SUMMARY MODAL ===== */}
                <div className="summary-overlay" id="paymentSummaryModal">
                    <div className="summary-box">
                        <div className="summary-row">
                            <span className="summary-label">Cash in KH</span>
                            <span className="summary-value" id="sumCashKH">0 ៛</span>
                        </div>
                        <div className="summary-divider"></div>
                        <div className="summary-row">
                            <span className="summary-label">Cash in USD</span>
                            <span className="summary-value" id="sumCashUSD">$ 0.00</span>
                        </div>
                        <div className="summary-divider"></div>
                        <div className="summary-row">
                            <span className="summary-label">Change in KH</span>
                            <span className="summary-value green" id="sumChangeKH">0 ៛</span>
                        </div>
                        <div className="summary-divider"></div>
                        <div className="summary-row">
                            <span className="summary-label">Change in USD</span>
                            <span className="summary-value green" id="sumChangeUSD">$ 0.00</span>
                        </div>
                        <div className="summary-actions">
                            <button className="sum-confirm" id="summaryConfirm">Confirm</button>
                            <button className="sum-cancel" id="summaryCancel">Cancel</button>
                        </div>
                    </div>
                </div>

            {/* ===== RETURN PAYMENT MODAL ===== */}
            <div id="returnModal" className="modal" style={{ display: "none" }}>
                <div className="modal-box" style={{ width: "480px", height: "auto", maxHeight: "90vh", maxWidth: "96vw", overflowY: "auto" }}>
                    <div className="modal-header">
                        <div className="modal-header-icon">↩️</div>
                        <div className="modal-header-text">
                            <h2>Return Payment</h2>
                            <p>Select a transaction to return</p>
                        </div>
                    </div>
                    <div className="modal-body" style={{ padding: "18px 20px" }}>

                        {/* Transaction list */}
                        <div id="returnListBox" style={{ marginBottom: "14px" }}></div>

                        {/* Info box (shown after selecting) */}
                        <div id="returnInfoBox" style={{ display: "none", background: "#fff8f0", border: "1.5px solid #dbc8a8", borderRadius: "12px", padding: "16px 18px", marginBottom: "16px" }}>
                            <div style={{ fontSize: "13px", fontWeight: "700", color: "#6b4c2a", letterSpacing: ".5px", marginBottom: "10px" }}>Transaction Info:</div>
                            <table style={{ width: "100%", fontSize: "14px", borderCollapse: "collapse" }}><tbody>
                                <tr><td style={{ color: "#a08060", padding: "3px 0", width: "120px" }}>Invoice</td>
                                    <td style={{ fontWeight: "600", color: "#1a1108" }} id="retInvoiceID"></td></tr>
                                <tr><td style={{ color: "#a08060", padding: "3px 0" }}>Table</td>
                                    <td style={{ fontWeight: "600", color: "#1a1108" }} id="retTable"></td></tr>
                                <tr><td style={{ color: "#a08060", padding: "3px 0" }}>Total Price</td>
                                    <td style={{ fontWeight: "600", color: "#1a1108" }} id="retTotal"></td></tr>
                                <tr><td style={{ color: "#a08060", padding: "3px 0" }}>Payment</td>
                                    <td style={{ fontWeight: "700" }} id="retPayment"></td></tr>
                            </tbody></table>
                            <div style={{ marginTop: "14px", fontSize: "14px", fontWeight: "600", color: "#1a1108", textAlign: "center" }}>
                                Are you sure to Return This Transaction?
                            </div>
                        </div>
                        {/* Error */}
                        <div id="returnSearchError" style={{ display: "none", color: "#c0392b", fontSize: "13px", marginBottom: "10px" }}></div>
                        {/* Actions */}
                        <div className="modal-actions">
                            <button id="returnConfirmBtn" className="btn-confirm" onClick={() => confirmReturn()} style={{ display: "none", background: "linear-gradient(135deg,#27ae60,#1e8449)" }}>
                                ✓ Yes, Return
                            </button>
                            <button className="btn-cancel" onClick={() => closeReturnModal()}>✕ Cancel</button>
                        </div>
                    </div>
                </div>
            </div>


                {/* ===== COMMENT MODAL — sized for new coffee-theme keyboard ===== */}
                <div id="commentModal" className="modal" style={{ display: "none" }}>
                    <div className="modal-box" style={{ width: "740px", height: "365px", maxWidth: "96vw", borderRadius: "18px", background: "transparent", border: "1.5px solid rgba(184,130,26,0.28)", boxShadow: "0 28px 70px rgba(0,0,0,0.55), 0 0 0 1px rgba(184,130,26,0.12)" }}>
                        <iframe src="/keyboard-comment" style={{ width: "100%", height: "100%", border: "none", borderRadius: "16px", display: "block" }} id="commentFrame">
                        </iframe>
                    </div>
                </div>

                {/* ===== CLOSE SHIFT CONFIRM POPUP ===== */}
                <div id="closeShiftModal">
                    <div className="cs-box">
                        <h2>Are you sure to close shift?</h2>
                        <div className="cs-actions">
                            <button className="cs-yes" onClick={() => confirmCloseShift()}>Yes</button>
                            <button className="cs-no" onClick={() => cancelCloseShift()}>No</button>
                        </div>
                    </div>
                </div>

                {/* ===== SHIFT TOAST ===== */}
                <div id="shiftToast">✅ Shift closed. Transaction record reset to 0.</div>

                {/* ===== MANAGER PASSWORD MODAL ===== */}
                <div id="managerModal" className="modal">
                    <div className="modal-box">
                        <div className="modal-header">
                            <div className="modal-header-icon">🔐</div>
                            <div className="modal-header-text">
                                <h2>Manager Approval</h2>
                                <p>Enter your password to continue</p>
                            </div>
                        </div>
                        <div className="modal-body">
                            <div className="pwd-display" id="pwdDisplay">
                                <div className="pwd-dots">
                                    <span className="pwd-dot"></span>
                                    <span className="pwd-dot"></span>
                                    <span className="pwd-dot"></span>
                                    <span className="pwd-dot"></span>
                                    <span className="pwd-dot"></span>
                                    <span className="pwd-dot"></span>
                                </div>
                                <button className="pwd-del-btn" id="delBtn" aria-label="Delete">
                                <span className="material-symbols-outlined">backspace</span>
                            </button>
                            </div>
                            <div className="numpad">
                                <button className="num-btn" data-val="1">1</button>
                                <button className="num-btn" data-val="2">2</button>
                                <button className="num-btn" data-val="3">3</button>
                                <button className="num-btn" data-val="4">4</button>
                                <button className="num-btn" data-val="5">5</button>
                                <button className="num-btn" data-val="6">6</button>
                                <button className="num-btn" data-val="7">7</button>
                                <button className="num-btn" data-val="8">8</button>
                                <button className="num-btn" data-val="9">9</button>
                                <button className="num-btn" data-val="0">0</button>
                                <span></span>

                            </div>
                            <div className="modal-actions">
                                <button className="btn-confirm" id="loginConfirm">✓ Confirm</button>
                                <button className="btn-cancel" id="loginCancel">✕ Cancel</button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* ===== TOP NAVBAR ===== */}
                <div className="topbar">
                    <div className="back">
                        <a href="#" onClick={(e) => { goBackPage(); e.preventDefault(); }}>
                            <img src="/img/arrow_back_ios_24dp_1F1F1F_FILL0_wght400_GRAD0_opsz24.png" alt="Back" />
                        </a>
                    </div>
                    <div className="table-label">
                        🍽 Table: <span id="showTable"></span>
                    </div>

                    <div className="category" id="categoryButtons">
                    {/* loaded dynamically from DB */}
                    </div>
                </div>

                {/* ===== KEYPAD MODAL ===== */}
                <div className="keypad" id="keypad">
                    <div className="keypad-box">
                        <div className="display" id="display">0</div>
                        <div className="keys">
                            <div className="key">1</div><div className="key">2</div><div className="key">3</div>
                            <div className="key">4</div><div className="key">5</div><div className="key">6</div>
                            <div className="key">7</div><div className="key">8</div><div className="key">9</div>
                            <div className="key">.</div><div className="key">0</div><div className="key del">Del</div>
                        </div>
                        <div className="actions">
                            <button id="ok">OK</button>
                            <button id="cancel">Cancel</button>
                        </div>
                    </div>
                </div>

                {/* ===== MAIN CONTENT ===== */}
                <div className="container" id="orderContainer">
                    <section>
                        <div className="item-list">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Name</th><th>Size</th><th>Qty</th>
                                        <th>Price</th><th>Discount</th><th>Unit Price</th><th></th>
                                    </tr>
                                </thead>
                                <tbody id="table-item"></tbody>
                            </table>
                        </div>
                    </section>
                    <aside>
                        <div className="item" id="itemGrid"></div>
                    </aside>
                </div>

                {/* ===== PROMO MODAL ===== */}
            <div id="promoModal" className="modal" style={{ display: "none" }}>
                <div className="modal-box" style={{ width: "740px", height: "365px", maxWidth: "96vw", borderRadius: "18px", background: "transparent", border: "1.5px solid rgba(184,130,26,0.28)", boxShadow: "0 28px 70px rgba(0,0,0,.55),0 0 0 1px rgba(184,130,26,.12)" }}>

                    <iframe src="/promo-keyboard" id="promoFrame" style={{ width: "100%", height: "100%", border: "none", borderRadius: "16px" }}>
                    </iframe>

                </div>
            </div>


               {/* ===== FOOTER ===== */}
                <footer>

                    <div className="total-amount">
                        <table><tbody>
                            <tr><td>Sub Total:</td><td id="subTotal"></td></tr>
                            <tr><td>Discount:</td><td id="discount"></td></tr>
                            <tr><td>Total in USD:</td><td id="totalPriceUSD"></td></tr>
                            <tr><td>Total in Riel:</td><td id="totalPriceKh"></td></tr>
                            <tr><td>Change in KH:</td><td id="changeKH"></td></tr>
                            <tr><td>Change in USD:</td><td id="changeUSD"></td></tr>
                        </tbody></table>
                    </div>

                    <div className="payment">
                        <div className="section-title">Payment Method</div>
                        <div className="payment-setting">
                            <button id="cashKHPayment" type="button">Cash KH</button>
                            <button id="cashUSDPayment" type="button">Cash USD</button>
                            <button id="bankQRPayment" type="button" onClick={() => handleBankPayment('Bank QR')}>Bank QR</button>
                            <button id="bankCardPayment" type="button" onClick={() => handleBankPayment('Bank Card')}>Bank Card</button> 
                        </div>
                    </div>

                 {/* ===== ABA CARD PAYMENT CONFIRMATION MODAL ===== */}
                 {/*
                 Seller processes the card on the physical ABA machine first.
                 This popup only confirms the result.
                 It does NOT connect to the ABA machine yet.
                 */}
                <div id="bankCardModal" className="summary-overlay" style={{ display: "none", zIndex: "100000" }}>

                <div className="summary-box" style={{ maxWidth: "700px" }}>

                    <div style={{ textAlign: "center", marginBottom: "22px" }}>

                        <div style={{ fontSize: "30px", marginBottom: "6px" }}>
                            💳
                        </div>

                        <div style={{ fontSize: "28px", fontWeight: "700", color: "#24436d" }}>
                            ABA Card Payment
                        </div>

                        <div style={{ fontSize: "15px", color: "#6b7b90", marginTop: "6px" }}>
                            Process the payment on the ABA machine,
                            then confirm here.
                        </div>

                    </div>

                    {/* TOTAL AMOUNT */}
                    <div className="summary-row">

                        <span className="summary-label">
                            Amount to Charge
                        </span>

                        <span className="summary-value" id="bankCardTotal">
                            $ 0.00
                        </span>

                    </div>

                    <div className="summary-divider"></div>

                    {/* STATUS MESSAGE */}
                    <div id="bankCardStatus" style={{ textAlign: "center", fontSize: "15px", color: "#55708f", lineHeight: "1.5", margin: "20px 0" }}>

                        Process the payment on the ABA
                        card machine, then press Confirm.

                    </div>

                    {/* BUTTONS */}
                    <div className="summary-actions">

                        <button className="sum-confirm" id="bankCardConfirm" type="button" onClick={() => confirmBankCardPayment()}>

                            Confirm

                        </button>

                        <button className="sum-cancel" id="bankCardCancel" type="button" onClick={() => cancelBankCardPayment()}>

                            Cancel

                        </button>
                       </div>
                      </div>
                    </div>


                    <div className="setting">
                        <div className="section-title">Setting</div>

                        {/* Page 1 */}
                        <div className="button-setting" id="settingPage1">
                            <button onClick={() => handleComment()}>Comment</button>

                            {/* <button onclick="handlePromoCode()">Promo Code</button> */}
                             <button onClick={() => openPromo()}>
                               Promo Code
                              </button>

                            <button onClick={() => openSplitBill()}>Split Bill</button>

                            <button id="ManagerApproveButton" onClick={() => openManagerModal()}>Manager Approval</button>
                        </div>

                        {/* Page 2: Manager-only */}
                        <div className="button-setting" id="settingPage2" style={{ display: "none" }}>
                            <button onClick={() => goToTransactionRecord()}>Transaction Record</button>
                            <button onClick={() => handleReturnPayment()}>Return Payment</button>
                            <button onClick={() => openCloseShiftConfirm()}>Close Shift</button>

                            {/* this for removetransation alert for comfirm remove */}
                            {/* <button id="removeTransaction" onclick="cancelTransaction()">Remove Transaction</button> */}
                             <button id="removeTransaction" onClick={() => openRemoveTransactionModal()}>Remove Transaction</button>
                            <button onClick={() => backToSettingPage1()}>Back</button>
                        </div>
                    </div>


                    {/* ===== SPLIT BILL MODAL ===== */}
            <div id="splitBillModal" style={{ display: "none", position: "fixed", inset: "0", background: "rgba(0,0,0,0.5)", zIndex: "99000", justifyContent: "center", alignItems: "center" }}>
                <div style={{ background: "white", borderRadius: "16px", padding: "24px", width: "540px", maxWidth: "95vw", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>

                    {/* header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                        <h2 style={{ fontSize: "17px", fontWeight: "700", color: "#1a1108" }}>
                            Split Bill (Select Items)
                        </h2>
                        <span onClick={() => closeSplitBill()} style={{ cursor: "pointer", fontSize: "20px", color: "#888" }}>✕</span>
                    </div>

                    {/* two columns */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", gap: "10px", alignItems: "start" }}>

                        {/* Bill 1 */}
                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "13px", fontWeight: "600", color: "#333" }}>
                                    Bill 1 (Original)
                                </span>
                                <span id="split-bill1-total" style={{ fontSize: "13px", fontWeight: "700", color: "#2563eb" }}>
                                    $0.00
                                </span>
                            </div>
                            <div id="split-bill1-list" style={{ minHeight: "120px", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "8px", fontSize: "12px" }}>
                            </div>
                        </div>

                        {/* arrows */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", paddingTop: "36px" }}>
                            <button onClick={() => splitMoveToB2()} style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#2563eb", color: "white", border: "none", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
                            <button onClick={() => splitMoveToB1()} style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#e2e8f0", color: "#333", border: "none", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
                        </div>

                        {/* Bill 2 */}
                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                                <span style={{ fontSize: "13px", fontWeight: "600", color: "#333" }}>
                                    Bill 2 (New)
                                </span>
                                <span id="split-bill2-total" style={{ fontSize: "13px", fontWeight: "700", color: "#27ae60" }}>
                                    $0.00
                                </span>
                            </div>
                            <div id="split-bill2-list" style={{ minHeight: "120px", border: "1px dashed #cbd5e1", borderRadius: "10px", padding: "8px", fontSize: "12px", color: "#94a3b8" }}>
                                <div id="split-bill2-empty" style={{ textAlign: "center", padding: "30px 0", color: "#94a3b8" }}>
                                    <div style={{ fontSize: "24px", marginBottom: "8px" }}>🧾</div>
                                    Select items from Bill 1 to move here
                                </div>
                            </div>
                        </div>

                    </div>

                    {/* action buttons */}
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: "20px", gap: "12px" }}>
                        <button onClick={() => closeSplitBill()} style={{ padding: "10px 24px", border: "1px solid #e2e8f0", borderRadius: "8px", background: "white", color: "#333", fontSize: "14px", cursor: "pointer" }}>
                            Cancel
                        </button>
                        <button onClick={() => confirmSplitBill()} style={{ padding: "10px 24px", border: "none", borderRadius: "8px", background: "#2563eb", color: "white", fontSize: "14px", fontWeight: "700", cursor: "pointer" }}>
                            Done
                        </button>
                    </div>
                </div>
            </div>

                    {/* ===== REMOVE TRANSACTION CONFIRM POPUP ===== */}
                  <div id="removeTransactionModal" style={{ position: "fixed", inset: "0", background: "rgba(0,0,0,0.45)", display: "none", justifyContent: "center", alignItems: "center", zIndex: "99999" }}>
                  <div className="cs-box">
                    <h2>Are you sure to remove this transaction?</h2>
                    <div className="cs-actions">
                        <button className="cs-yes" onClick={() => confirmRemoveTransaction()}>Yes</button>
                        <button className="cs-no" onClick={() => cancelRemoveTransaction()}>No</button>
                    </div>
                  </div>
                 </div>

                  {/* BAKONG QR PAYMENT MODAL  */}
                <div id="bakongQRModal" className="modal" style={{ display: "none" }}>

                    <div className="modal-box" style={{ width: "420px", maxWidth: "95vw", textAlign: "center", padding: "25px" }}>

                    <h2>Scan to Pay</h2>

                    <div style={{ fontSize: "18px", fontWeight: "bold", margin: "10px 0" }}>
                        Amount:
                        <span id="bakongAmount">$0.00</span>
                    </div>

                    <div id="bakongQRContainer" style={{ display: "flex", justifyContent: "center", margin: "20px 0" }}>
                    </div>

                    <div id="bakongPaymentStatus" style={{ fontSize: "16px", fontWeight: "bold", margin: "15px 0" }}>
                        Waiting for payment...
                    </div>

                    <button type="button" onClick={() => cancelBakongPayment()} style={{ padding: "10px 25px", cursor: "pointer" }}>
                        Cancel
                    </button>

                  </div>
                 </div>

               </footer>

           {/* same <script> tags, same order, as the end of New.html */}
            <LegacyScripts scripts={[
                'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
                '/StartOrder/NewScript.js',
                '/StartOrder/AutoSaveOrderRefresh.js',
                '/ManagerApprovel/ManagerApprovel.js',
                '/StartOrder/CustomerDisplayPublisher.js',
            ]} />
        </>
    );
}
