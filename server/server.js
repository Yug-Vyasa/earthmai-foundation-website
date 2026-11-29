/**
 * Earthmai Foundation — Razorpay Payment Backend
 *
 * Endpoints:
 *   POST /api/create-order   → creates a Razorpay order and returns order_id
 *   POST /api/verify-payment → verifies the payment signature
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Serve the static website files from the parent directory
app.use(express.static(path.join(__dirname, "..")));

// ─── Razorpay instance ─────────────────────────────────────
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// ─── 1. Create Order ───────────────────────────────────────
app.post("/api/create-order", async (req, res) => {
  try {
    const { amount, name, email, phone, pan } = req.body;

    // Basic validation
    if (!amount || amount < 100) {
      return res.status(400).json({ error: "Minimum donation is ₹100." });
    }

    const options = {
      amount: Math.round(amount * 100), // Razorpay expects amount in paise
      currency: "INR",
      receipt: `emf_${Date.now()}`,
      notes: {
        donor_name: name || "",
        donor_email: email || "",
        donor_phone: phone || "",
        donor_pan: pan || "",
        purpose: "Donation to Earthmai Foundation",
      },
    };

    const order = await razorpay.orders.create(options);

    res.json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.RAZORPAY_KEY_ID, // frontend needs this to open Checkout
    });
  } catch (err) {
    console.error("Order creation failed:", err);
    res.status(500).json({ error: "Could not create order. Please try again." });
  }
});

// ─── 2. Verify Payment ────────────────────────────────────
app.post("/api/verify-payment", (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    // Create the expected signature
    const body = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      // ✅ Payment is verified
      // In production: save donation to your database here
      console.log("✅ Payment verified:", {
        order_id: razorpay_order_id,
        payment_id: razorpay_payment_id,
      });

      res.json({
        success: true,
        payment_id: razorpay_payment_id,
        order_id: razorpay_order_id,
      });
    } else {
      // ❌ Signature mismatch — possible tampering
      console.warn("❌ Signature mismatch for order:", razorpay_order_id);
      res.status(400).json({ success: false, error: "Payment verification failed." });
    }
  } catch (err) {
    console.error("Verification error:", err);
    res.status(500).json({ success: false, error: "Verification error." });
  }
});

// ─── Start server ──────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌱 Earthmai Razorpay server running at http://localhost:${PORT}`);
  console.log(`   Open http://localhost:${PORT}/events.html to test donations.\n`);
});
