/**
 * Razorpay Demo Checkout — realistic Sandbox / Test Mode Razorpay Checkout UI
 * Supports UPI, Credit/Debit Card, Netbanking & Wallet payment method selection
 * Works completely offline/client-side without requiring Node.js or live API keys
 */
(function () {
  "use strict";

  // ─── Inject CSS ─────────────────────────────────────────────
  const css = document.createElement("style");
  css.textContent = `
    /* ============ RAZORPAY DEMO CHECKOUT OVERLAY ============ */
    .rzp-overlay{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:flex-end;background:rgba(12,20,38,.6);backdrop-filter:blur(3px);opacity:0;transition:opacity .25s ease;font-family:"Rubik",system-ui,-apple-system,sans-serif}
    .rzp-overlay.show{opacity:1}
    .rzp-overlay[hidden]{display:none}

    .rzp-frame{position:relative;width:min(430px,100%);height:100vh;background:#fff;box-shadow:-8px 0 40px rgba(0,0,0,.35);display:flex;flex-direction:column;transform:translateX(100%);transition:transform .32s cubic-bezier(.22,.8,.24,1)}
    .rzp-overlay.show .rzp-frame{transform:none}

    /* header */
    .rzp-head{position:relative;display:flex;align-items:center;gap:12px;padding:16px 50px 16px 20px;background:#1a1a2e;color:#fff}
    .rzp-head-logo{width:40px;height:40px;border-radius:8px;background:#e5841f;display:grid;place-items:center;font-size:20px;flex-shrink:0;overflow:hidden}
    .rzp-head-logo img{width:100%;height:100%;object-fit:cover}
    .rzp-head-info{flex:1;min-width:0}
    .rzp-head-info h4{margin:0;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rzp-head-info p{margin:2px 0 0;font-size:11px;opacity:.78;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .rzp-head-amt{text-align:right;font-size:19px;font-weight:800;letter-spacing:-.4px;flex-shrink:0}
    .rzp-head-close{position:absolute;top:14px;right:12px;width:28px;height:28px;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:15px;cursor:pointer;display:grid;place-items:center;transition:background .2s}
    .rzp-head-close:hover{background:rgba(255,255,255,.3)}

    /* sandbox account bar */
    .rzp-sandbox{padding:7px 16px;background:#fff8dc;text-align:center;font-size:11px;font-weight:600;color:#7a5800;border-bottom:1px solid #f0d78c;line-height:1.35}
    .rzp-sandbox code{background:rgba(0,0,0,.06);padding:1px 5px;border-radius:3px;font-family:monospace;font-size:10.5px}

    /* body */
    .rzp-body{flex:1;overflow-y:auto;padding:0;background:#fff}

    /* method tabs */
    .rzp-tabs{display:flex;flex-direction:column;border-bottom:1px solid #e8e8e8}
    .rzp-tab{display:flex;align-items:center;gap:14px;padding:13px 20px;border:0;border-left:3px solid transparent;background:#fff;text-align:left;cursor:pointer;transition:all .2s;font-family:inherit;font-size:14px;color:#333;border-bottom:1px solid #f0f0f0}
    .rzp-tab:hover{background:#f7f9ff}
    .rzp-tab.active{background:#f0f4ff;border-left-color:#2962ff;color:#2962ff;font-weight:600}
    .rzp-tab-icon{width:36px;height:36px;border-radius:8px;display:grid;place-items:center;font-size:18px;flex-shrink:0}
    .rzp-tab-icon.upi{background:#e8f5e9;color:#2e7d32}
    .rzp-tab-icon.card{background:#e3f2fd;color:#1565c0}
    .rzp-tab-icon.nb{background:#fff3e0;color:#e65100}
    .rzp-tab-icon.wallet{background:#f3e5f5;color:#7b1fa2}
    .rzp-tab-info{flex:1}
    .rzp-tab-info span{display:block;font-size:11px;color:#777;font-weight:400;margin-top:2px}
    .rzp-tab-arrow{color:#bbb;font-size:18px;transition:transform .2s}
    .rzp-tab.active .rzp-tab-arrow{transform:rotate(90deg);color:#2962ff}

    /* method panels */
    .rzp-panel{display:none;padding:18px 20px 22px;animation:rzpSlide .25s ease}
    .rzp-panel.active{display:block}
    @keyframes rzpSlide{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

    .rzp-panel label{display:block;font-size:11.5px;font-weight:700;color:#555;margin:0 0 6px;text-transform:uppercase;letter-spacing:.5px}
    .rzp-panel input,.rzp-panel select{width:100%;padding:11px 13px;border:1.5px solid #ddd;border-radius:8px;font:inherit;font-size:14px;color:#222;background:#fafafa;transition:border-color .2s,box-shadow .2s;box-sizing:border-box}
    .rzp-panel input:focus,.rzp-panel select:focus{outline:none;border-color:#2962ff;box-shadow:0 0 0 3px rgba(41,98,255,.12);background:#fff}
    .rzp-panel input::placeholder{color:#aaa}
    .rzp-field{margin-bottom:14px}
    .rzp-row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .rzp-hint{font-size:11px;color:#777;margin:5px 0 0}
    .rzp-err{font-size:12px;color:#d23b30;font-weight:600;margin:0 0 10px;min-height:0}

    /* UPI */
    .rzp-upi-apps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
    .rzp-upi-app{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 6px;border:1.5px solid #e8e8e8;border-radius:10px;background:#fff;cursor:pointer;transition:all .2s;font-size:11px;font-weight:600;color:#444}
    .rzp-upi-app:hover{border-color:#2962ff;background:#f4f7ff}
    .rzp-upi-app.selected{border-color:#2962ff;background:#e8eeff;color:#2962ff}
    .rzp-upi-app-icon{width:38px;height:38px;border-radius:10px;display:grid;place-items:center}
    .rzp-or{display:flex;align-items:center;gap:10px;margin:14px 0;font-size:11px;color:#999;font-weight:600}
    .rzp-or::before,.rzp-or::after{content:'';flex:1;height:1px;background:#e8e8e8}

    /* Card */
    .rzp-card-icons{display:flex;gap:8px;margin-bottom:14px;flex-wrap:wrap}
    .rzp-card-brand{padding:4px 9px;border:1px solid #e0e0e0;border-radius:4px;font-size:10px;font-weight:800;color:#555;letter-spacing:.5px;background:#fafafa}

    /* Netbanking */
    .rzp-banks{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
    .rzp-bank{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 6px;border:1.5px solid #e8e8e8;border-radius:10px;background:#fff;cursor:pointer;transition:all .2s;font-size:10.5px;font-weight:600;color:#444}
    .rzp-bank:hover{border-color:#2962ff;background:#f4f7ff}
    .rzp-bank.selected{border-color:#2962ff;background:#e8eeff;color:#2962ff}
    .rzp-bank-icon{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;color:#fff}

    /* pay button */
    .rzp-pay-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:13px 16px;border:0;border-radius:8px;background:#2962ff;color:#fff;font:inherit;font-size:15px;font-weight:700;cursor:pointer;transition:background .2s;margin-top:6px}
    .rzp-pay-btn:hover{background:#1e4fdb}
    .rzp-pay-btn:disabled{background:#90a4ae;cursor:not-allowed}

    /* processing & success */
    .rzp-processing,.rzp-success{display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:64px 24px;text-align:center}
    .rzp-processing.active,.rzp-success.active{display:flex}
    .rzp-spinner{width:46px;height:46px;border:4px solid #e8e8e8;border-top-color:#2962ff;border-radius:50%;animation:rzpSpin .8s linear infinite}
    @keyframes rzpSpin{to{transform:rotate(360deg)}}
    .rzp-processing h3{margin:0;font-size:18px;color:#222}
    .rzp-processing p{margin:0;font-size:13px;color:#777}

    .rzp-success-icon{width:62px;height:62px;border-radius:50%;background:#e8f5e9;color:#2e7d32;display:grid;place-items:center;font-size:30px;font-weight:800;animation:rzpPop .4s ease}
    @keyframes rzpPop{from{transform:scale(0)}50%{transform:scale(1.15)}to{transform:scale(1)}}
    .rzp-success h3{margin:0;font-size:20px;color:#2e7d32}
    .rzp-success p{margin:0;font-size:13.5px;color:#555}

    /* footer */
    .rzp-foot{padding:11px 16px;background:#fafafa;border-top:1px solid #eee;display:flex;align-items:center;justify-content:center;gap:6px;font-size:11px;color:#888}
    .rzp-foot svg{color:#2962ff}
    .rzp-foot b{color:#2962ff}

    @media(max-width:480px){
      .rzp-frame{width:100%}
      .rzp-upi-apps,.rzp-banks{grid-template-columns:repeat(2,1fr)}
    }
  `;
  document.head.appendChild(css);

  // ─── Build HTML ─────────────────────────────────────────────
  const overlay = document.createElement("div");
  overlay.className = "rzp-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Razorpay Sandbox Checkout");
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="rzp-frame">
      <div class="rzp-head">
        <div class="rzp-head-logo"><img src="Assets%20Folder/logo.png" alt="" onerror="this.remove()" />🌍</div>
        <div class="rzp-head-info">
          <h4>Earthmai Foundation</h4>
          <p id="rzpDonorLine">Donation · Sandbox</p>
        </div>
        <div class="rzp-head-amt" id="rzpAmt">₹1,000</div>
        <button type="button" class="rzp-head-close" id="rzpClose" aria-label="Close checkout">✕</button>
      </div>
      <div class="rzp-sandbox">SANDBOX ACCOUNT <code>rzp_test_earthmai_sandbox</code> · Test Mode (No real charge)</div>

      <div class="rzp-body">
        <!-- METHOD TABS -->
        <div class="rzp-tabs" id="rzpTabs">
          <button type="button" class="rzp-tab active" data-method="upi">
            <div class="rzp-tab-icon upi">📱</div>
            <div class="rzp-tab-info">UPI<span>Google Pay, PhonePe, Paytm, BHIM</span></div>
            <div class="rzp-tab-arrow">›</div>
          </button>
          <button type="button" class="rzp-tab" data-method="card">
            <div class="rzp-tab-icon card">💳</div>
            <div class="rzp-tab-info">Credit / Debit Card<span>Visa, Mastercard, RuPay, Amex</span></div>
            <div class="rzp-tab-arrow">›</div>
          </button>
          <button type="button" class="rzp-tab" data-method="netbanking">
            <div class="rzp-tab-icon nb">🏦</div>
            <div class="rzp-tab-info">Netbanking<span>All major Indian banks</span></div>
            <div class="rzp-tab-arrow">›</div>
          </button>
          <button type="button" class="rzp-tab" data-method="wallet">
            <div class="rzp-tab-icon wallet">👛</div>
            <div class="rzp-tab-info">Wallets<span>Paytm, Amazon Pay, Mobikwik</span></div>
            <div class="rzp-tab-arrow">›</div>
          </button>
        </div>

        <!-- UPI Panel -->
        <div class="rzp-panel active" id="rzpUpi">
          <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#444">Select UPI App</p>
          <div class="rzp-upi-apps">
            <button type="button" class="rzp-upi-app selected" data-app="gpay" data-upi="donor@okicici">
              <div class="rzp-upi-app-icon" style="background:#e8f5e9">
                <svg width="22" height="22" viewBox="0 0 24 24"><path d="M3.5 7.5l5 8.5 5-8.5" fill="none" stroke="#4285F4" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.5 12l5 8.5 5-8.5" fill="none" stroke="#34A853" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              Google Pay
            </button>
            <button type="button" class="rzp-upi-app" data-app="phonepe" data-upi="donor@ybl">
              <div class="rzp-upi-app-icon" style="background:#ede7f6">
                <svg width="20" height="20" viewBox="0 0 24 24"><rect x="3" y="1" width="18" height="22" rx="3" fill="#5f259f"/><path d="M9 7v10M9 7l5 4-5 4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </div>
              PhonePe
            </button>
            <button type="button" class="rzp-upi-app" data-app="paytm" data-upi="donor@paytm">
              <div class="rzp-upi-app-icon" style="background:#e3f2fd">
                <svg width="20" height="20" viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="2" fill="#00baf2"/><text x="12" y="14" text-anchor="middle" font-size="6" font-weight="800" fill="#fff">Pay</text></svg>
              </div>
              Paytm
            </button>
            <button type="button" class="rzp-upi-app" data-app="bhim" data-upi="donor@upi">
              <div class="rzp-upi-app-icon" style="background:#e8eaf6">
                <svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#00695c"/><text x="12" y="15" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">B</text></svg>
              </div>
              BHIM
            </button>
          </div>
          <div class="rzp-or">OR ENTER UPI ID</div>
          <div class="rzp-field">
            <label for="rzpUpiId">UPI ID / VPA</label>
            <input type="text" id="rzpUpiId" placeholder="yourname@upi" value="success@razorpay"/>
            <p class="rzp-hint">Sandbox tip: use <code>success@razorpay</code> (or <code>failure@razorpay</code> to test failure)</p>
          </div>
          <p class="rzp-err" id="rzpUpiErr"></p>
          <button type="button" class="rzp-pay-btn" id="rzpPayUpi">Pay ₹<span class="rzp-btn-amt">1,000</span> via UPI</button>
        </div>

        <!-- Card Panel -->
        <div class="rzp-panel" id="rzpCard">
          <div class="rzp-card-icons">
            <span class="rzp-card-brand">VISA</span>
            <span class="rzp-card-brand">MASTERCARD</span>
            <span class="rzp-card-brand">RUPAY</span>
            <span class="rzp-card-brand">AMEX</span>
          </div>
          <div class="rzp-field">
            <label for="rzpCardNum">Card Number</label>
            <input type="text" id="rzpCardNum" inputmode="numeric" placeholder="4111 1111 1111 1111" maxlength="19" value="4111 1111 1111 1111"/>
          </div>
          <div class="rzp-row">
            <div class="rzp-field">
              <label for="rzpExpiry">Expiry</label>
              <input type="text" id="rzpExpiry" inputmode="numeric" placeholder="MM/YY" maxlength="5" value="12/28"/>
            </div>
            <div class="rzp-field">
              <label for="rzpCvv">CVV</label>
              <input type="password" id="rzpCvv" inputmode="numeric" placeholder="•••" maxlength="4" value="123"/>
            </div>
          </div>
          <div class="rzp-field">
            <label for="rzpCardName">Cardholder Name</label>
            <input type="text" id="rzpCardName" placeholder="Full name"/>
          </div>
          <p class="rzp-err" id="rzpCardErr"></p>
          <button type="button" class="rzp-pay-btn" id="rzpPayCard">Pay ₹<span class="rzp-btn-amt">1,000</span> via Card</button>
        </div>

        <!-- Netbanking Panel -->
        <div class="rzp-panel" id="rzpNb">
          <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#444">Popular Banks</p>
          <div class="rzp-banks" id="rzpBankGrid">
            <button type="button" class="rzp-bank selected" data-bank="sbi">
              <div class="rzp-bank-icon" style="background:#1a237e">SBI</div>
              SBI
            </button>
            <button type="button" class="rzp-bank" data-bank="hdfc">
              <div class="rzp-bank-icon" style="background:#004c8c">HD</div>
              HDFC
            </button>
            <button type="button" class="rzp-bank" data-bank="icici">
              <div class="rzp-bank-icon" style="background:#f57c00">IC</div>
              ICICI
            </button>
            <button type="button" class="rzp-bank" data-bank="axis">
              <div class="rzp-bank-icon" style="background:#880e4f">AX</div>
              Axis
            </button>
            <button type="button" class="rzp-bank" data-bank="kotak">
              <div class="rzp-bank-icon" style="background:#d32f2f">KO</div>
              Kotak
            </button>
            <button type="button" class="rzp-bank" data-bank="bob">
              <div class="rzp-bank-icon" style="background:#e65100">BO</div>
              BOB
            </button>
            <button type="button" class="rzp-bank" data-bank="pnb">
              <div class="rzp-bank-icon" style="background:#1b5e20">PN</div>
              PNB
            </button>
            <button type="button" class="rzp-bank" data-bank="canara">
              <div class="rzp-bank-icon" style="background:#0d47a1">CA</div>
              Canara
            </button>
          </div>
          <div class="rzp-or">OR SELECT ANOTHER BANK</div>
          <div class="rzp-field">
            <select id="rzpBankSelect" aria-label="Select bank">
              <option value="sbi" selected>State Bank of India</option>
              <option value="hdfc">HDFC Bank</option>
              <option value="icici">ICICI Bank</option>
              <option value="axis">Axis Bank</option>
              <option value="kotak">Kotak Mahindra Bank</option>
              <option value="bob">Bank of Baroda</option>
              <option value="pnb">Punjab National Bank</option>
              <option value="canara">Canara Bank</option>
              <option value="union">Union Bank of India</option>
              <option value="idbi">IDBI Bank</option>
              <option value="yes">Yes Bank</option>
              <option value="indusind">IndusInd Bank</option>
            </select>
          </div>
          <button type="button" class="rzp-pay-btn" id="rzpPayNb">Pay ₹<span class="rzp-btn-amt">1,000</span> via Netbanking</button>
        </div>

        <!-- Wallet Panel -->
        <div class="rzp-panel" id="rzpWallet">
          <p style="margin:0 0 10px;font-size:13px;font-weight:600;color:#444">Select Wallet</p>
          <div class="rzp-banks" id="rzpWalletGrid">
            <button type="button" class="rzp-bank selected" data-wallet="Paytm">
              <div class="rzp-bank-icon" style="background:#00baf2">₹</div>
              Paytm
            </button>
            <button type="button" class="rzp-bank" data-wallet="Amazon Pay">
              <div class="rzp-bank-icon" style="background:#ff9900">A</div>
              Amazon
            </button>
            <button type="button" class="rzp-bank" data-wallet="Mobikwik">
              <div class="rzp-bank-icon" style="background:#2196f3">M</div>
              Mobikwik
            </button>
            <button type="button" class="rzp-bank" data-wallet="Freecharge">
              <div class="rzp-bank-icon" style="background:#7cb342">F</div>
              Freecharge
            </button>
          </div>
          <button type="button" class="rzp-pay-btn" id="rzpPayWallet">Pay ₹<span class="rzp-btn-amt">1,000</span> via Wallet</button>
        </div>

        <!-- Processing -->
        <div class="rzp-processing" id="rzpProcessing">
          <div class="rzp-spinner"></div>
          <h3>Processing Sandbox Payment</h3>
          <p>Verifying with Razorpay Sandbox…</p>
          <p style="font-size:12px;color:#555;margin-top:4px" id="rzpProcessMethod"></p>
        </div>

        <!-- Success -->
        <div class="rzp-success" id="rzpSuccess">
          <div class="rzp-success-icon">✓</div>
          <h3>Payment Successful!</h3>
          <p id="rzpSuccessAmt"></p>
          <p style="font-size:12px;color:#777;margin-top:2px" id="rzpTxnId"></p>
        </div>
      </div>

      <div class="rzp-foot">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M18 8h-1V6a5 5 0 0 0-10 0v2H6a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2zM12 17a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2z"/></svg>
        Secured by <b>Razorpay</b> · Sandbox Mode
      </div>
    </div>
  `;
  document.body.appendChild(overlay);

  // ─── References ─────────────────────────────────────────────
  const $ = (s) => overlay.querySelector(s);
  const $$ = (s) => [...overlay.querySelectorAll(s)];
  const tabs = $$("#rzpTabs .rzp-tab");
  const panels = { upi: $("#rzpUpi"), card: $("#rzpCard"), netbanking: $("#rzpNb"), wallet: $("#rzpWallet") };
  const processing = $("#rzpProcessing");
  const success = $("#rzpSuccess");
  let resolvePayment = null;
  let rejectPayment = null;

  // ─── Tab switching ──────────────────────────────────────────
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      Object.values(panels).forEach((p) => p.classList.remove("active"));
      panels[tab.dataset.method].classList.add("active");
    });
  });

  // ─── UPI app selection ──────────────────────────────────────
  $$(".rzp-upi-app").forEach((app) => {
    app.addEventListener("click", () => {
      $$(".rzp-upi-app").forEach((a) => a.classList.remove("selected"));
      app.classList.add("selected");
      $("#rzpUpiErr").textContent = "";
    });
  });

  // ─── Bank & Wallet selection + sync ─────────────────────────
  const bankGrid = $("#rzpBankGrid");
  const bankSelect = $("#rzpBankSelect");

  bankGrid.querySelectorAll(".rzp-bank").forEach((bank) => {
    bank.addEventListener("click", () => {
      bankGrid.querySelectorAll(".rzp-bank").forEach((b) => b.classList.remove("selected"));
      bank.classList.add("selected");
      bankSelect.value = bank.dataset.bank;
    });
  });

  bankSelect.addEventListener("change", () => {
    bankGrid.querySelectorAll(".rzp-bank").forEach((b) => {
      b.classList.toggle("selected", b.dataset.bank === bankSelect.value);
    });
  });

  $("#rzpWalletGrid").querySelectorAll(".rzp-bank").forEach((w) => {
    w.addEventListener("click", () => {
      $("#rzpWalletGrid").querySelectorAll(".rzp-bank").forEach((x) => x.classList.remove("selected"));
      w.classList.add("selected");
    });
  });

  // ─── Card input formatting ──────────────────────────────────
  $("#rzpCardNum").addEventListener("input", (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 16);
    e.target.value = digits.replace(/(.{4})/g, "$1 ").trim();
  });
  $("#rzpExpiry").addEventListener("input", (e) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
    e.target.value = digits.length > 2 ? digits.slice(0, 2) + "/" + digits.slice(2) : digits;
  });

  // ─── Close ──────────────────────────────────────────────────
  function closeCheckout(reasonErr) {
    overlay.classList.remove("show");
    setTimeout(() => {
      overlay.hidden = true;
      resetUI();
      if (reasonErr && rejectPayment) {
        rejectPayment(reasonErr);
        rejectPayment = null;
        resolvePayment = null;
      }
    }, 280);
  }

  $("#rzpClose").addEventListener("click", () => closeCheckout(new Error("Payment was cancelled.")));
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) closeCheckout(new Error("Payment was cancelled."));
  });
  document.addEventListener(
    "keydown",
    (e) => {
      if (!overlay.hidden && e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeCheckout(new Error("Payment was cancelled."));
      }
    },
    true,
  );

  function resetUI() {
    Object.values(panels).forEach((p) => p.classList.remove("active"));
    panels.upi.classList.add("active");
    tabs.forEach((t) => t.classList.remove("active"));
    tabs[0].classList.add("active");
    processing.classList.remove("active");
    success.classList.remove("active");
    $("#rzpTabs").style.display = "";
    $("#rzpUpiErr").textContent = "";
    $("#rzpCardErr").textContent = "";
  }

  // ─── Simulate payment ──────────────────────────────────────
  function simulatePayment(methodLabel, shouldFail) {
    $("#rzpTabs").style.display = "none";
    Object.values(panels).forEach((p) => p.classList.remove("active"));
    processing.classList.add("active");
    $("#rzpProcessMethod").textContent = `Method: ${methodLabel}`;

    setTimeout(() => {
      processing.classList.remove("active");

      if (shouldFail) {
        closeCheckout(new Error("Sandbox payment failed (test failure triggered). Please try again."));
        return;
      }

      success.classList.add("active");
      const txnId = "pay_EMF" + Math.floor(100000 + Math.random() * 900000);
      $("#rzpSuccessAmt").textContent = $("#rzpAmt").textContent + " paid via " + methodLabel;
      $("#rzpTxnId").textContent = "Sandbox Txn ID: " + txnId;

      setTimeout(() => {
        closeCheckout(null);
        if (resolvePayment) {
          resolvePayment({ id: txnId, method: methodLabel, demo: true });
          resolvePayment = null;
          rejectPayment = null;
        }
      }, 1200);
    }, 1400);
  }

  // ─── Pay button handlers ────────────────────────────────────
  $("#rzpPayUpi").addEventListener("click", () => {
    const vpa = $("#rzpUpiId").value.trim();
    if (!vpa || !vpa.includes("@")) {
      $("#rzpUpiErr").textContent = "Please enter a valid UPI ID (e.g. success@razorpay).";
      return;
    }
    $("#rzpUpiErr").textContent = "";
    const app = $(".rzp-upi-app.selected");
    const label = app ? `UPI (${app.textContent.trim()})` : "UPI";
    simulatePayment(label, vpa.toLowerCase() === "failure@razorpay");
  });

  $("#rzpPayCard").addEventListener("click", () => {
    const num = $("#rzpCardNum").value.replace(/\s+/g, "");
    const exp = $("#rzpExpiry").value.trim();
    const cvv = $("#rzpCvv").value.trim();
    if (num.length < 13 || !/^\d{2}\/\d{2}$/.test(exp) || cvv.length < 3) {
      $("#rzpCardErr").textContent = "Enter valid card number, MM/YY expiry, and CVV.";
      return;
    }
    $("#rzpCardErr").textContent = "";
    simulatePayment("Card •••• " + num.slice(-4), false);
  });

  $("#rzpPayNb").addEventListener("click", () => {
    const bankName = bankSelect.options[bankSelect.selectedIndex]?.text || "Netbanking";
    simulatePayment(`Netbanking (${bankName})`, false);
  });

  $("#rzpPayWallet").addEventListener("click", () => {
    const w = $("#rzpWalletGrid .rzp-bank.selected")?.dataset.wallet || "Wallet";
    simulatePayment(`Wallet (${w})`, false);
  });

  // ─── Public API: open the checkout ──────────────────────────
  window.openRazorpayDemo = function (amount, donorName, donorContact) {
    const formatted = "₹" + Number(amount).toLocaleString("en-IN");
    $("#rzpAmt").textContent = formatted;
    $$(".rzp-btn-amt").forEach((el) => (el.textContent = Number(amount).toLocaleString("en-IN")));
    $("#rzpCardName").value = donorName || "";
    $("#rzpDonorLine").textContent = donorContact ? `${donorContact} · Sandbox` : "Donation · Sandbox";

    resetUI();
    overlay.hidden = false;
    requestAnimationFrame(() => overlay.classList.add("show"));

    return new Promise((resolve, reject) => {
      resolvePayment = resolve;
      rejectPayment = reject;
    });
  };
})();
