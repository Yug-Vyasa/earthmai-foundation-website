/**
 * Vercel Serverless Function — POST /api/create-order
 * Creates a Razorpay order and returns order_id + public key for Checkout.
 * Mirrors server/server.js (used for local development).
 */
const Razorpay = require("razorpay");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    console.error("Razorpay keys are not configured.");
    return res.status(500).json({ error: "Payment gateway is not configured." });
  }

  try {
    const { amount, name, email, phone, pan } = req.body || {};

    if (!amount || amount < 100) {
      return res.status(400).json({ error: "Minimum donation is ₹100." });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100), // paise
      currency: "INR",
      receipt: `emf_${Date.now()}`,
      notes: {
        donor_name: name || "",
        donor_email: email || "",
        donor_phone: phone || "",
        donor_pan: pan || "",
        purpose: "Donation to Earthmai Foundation",
      },
    });

    return res.status(200).json({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    console.error("Order creation failed:", err);
    return res.status(500).json({ error: "Could not create order. Please try again." });
  }
};
