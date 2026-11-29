/**
 * Vercel Serverless Function — POST /api/verify-payment
 * Verifies the Razorpay payment signature (HMAC-SHA256).
 * Mirrors server/server.js (used for local development).
 */
const crypto = require("crypto");

module.exports = (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, error: "Method not allowed" });
  }

  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, error: "Missing payment details." });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    if (expectedSignature === razorpay_signature) {
      console.log("Payment verified:", { order_id: razorpay_order_id, payment_id: razorpay_payment_id });
      return res.status(200).json({
        success: true,
        payment_id: razorpay_payment_id,
        order_id: razorpay_order_id,
      });
    }

    console.warn("Signature mismatch for order:", razorpay_order_id);
    return res.status(400).json({ success: false, error: "Payment verification failed." });
  } catch (err) {
    console.error("Verification error:", err);
    return res.status(500).json({ success: false, error: "Verification error." });
  }
};
