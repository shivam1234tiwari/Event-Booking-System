
const Razorpay = require("razorpay");

const keyId = process.env.RAZORPAY_KEY_ID?.trim();
const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

if (!keyId || !keySecret) {
  console.error("Razorpay credentials are missing!");
} else {
  console.log("Razorpay Key ID prefix:", keyId.substring(0, 9));
  console.log("Razorpay Secret configured:", true);
}

const razorpay = new Razorpay({
  key_id: keyId,
  key_secret: keySecret,
});

module.exports = razorpay;
