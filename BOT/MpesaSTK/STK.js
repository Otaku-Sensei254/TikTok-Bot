const express = require("express");
const axios = require("axios");
const cors = require("cors");
require("dotenv").config({ path: "./.env" });

const app = express();
const PORT = 5000;

// Enable CORS for frontend requests
app.use(cors({ origin: "http://localhost:5173", credentials: true }));
app.use(express.json());

// Check if .env variables are loaded
console.log({
  MPESA_CONSUMER_KEY: process.env.MPESA_CONSUMER_KEY,
  MPESA_CONSUMER_SECRET: process.env.MPESA_CONSUMER_SECRET,
  MPESA_PASSKEY: process.env.MPESA_PASSKEY,
  BANK_PAYBILL: process.env.BANK_PAYBILL,
  BANK_ACCOUNT: process.env.BANK_ACCOUNT,
  MPESA_CALLBACK_URL: process.env.MPESA_CALLBACK_URL,
});

// Function to get M-Pesa Access Token
const getAccessToken = async () => {
  try {
    const { data } = await axios.get(
      "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials",
      {
        auth: {
          username: process.env.MPESA_CONSUMER_KEY,
          password: process.env.MPESA_CONSUMER_SECRET,
        },
      }
    );
    console.log(data);
    return data.access_token;
  } catch (error) {
    console.error(
      "❌ Error fetching access token:",
      error.response ? error.response.data : error.message
    );
    throw new Error("Failed to get access token");
  }
};

// STK Push Route
app.post("/api/stkpush", async (req, res) => {
  const { phoneNumber } = req.body;
  const amount = 1000;
  const accountNumber = process.env.BANK_ACCOUNT;

  try {
    const token = await getAccessToken();
    const timestamp = new Date()
      .toISOString()
      .replace(/[-T:.Z]/g, "")
      .slice(0, 14);
    const password = Buffer.from(
      `${process.env.BANK_PAYBILL}${process.env.MPESA_PASSKEY}${timestamp}`
    ).toString("base64");

    const stkPushUrl =
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest";

    const data = {
      BusinessShortCode: process.env.BANK_PAYBILL,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phoneNumber,
      PartyB: process.env.BANK_PAYBILL,
      PhoneNumber: phoneNumber,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: accountNumber,
      TransactionDesc: "Deposit to Bank",
    };

    const response = await axios.post(stkPushUrl, data, {
      headers: { Authorization: `Bearer ${token}` },
    });

    res.json({
      message: "STK Push sent. Check your phone!",
      response: response.data,
    });
  } catch (error) {
    console.error(
      "❌ STK Push Error:",
      error.response ? error.response.data : error.message
    );
    res.status(500).json({
      message: "Payment failed.",
      error: error.response ? error.response.data : error.message,
    });
  }
});

// Callback Route
app.post("/api/callback", (req, res) => {
  const callbackData = req.body;

  if (!callbackData.Body || !callbackData.Body.stkCallback) {
    console.error("❌ Invalid M-Pesa Callback:", callbackData);
    return res.status(400).json({ error: "Invalid M-Pesa Callback" });
  }

  const { MerchantRequestID, CheckoutRequestID, ResultCode, ResultDesc } =
    callbackData.Body.stkCallback;

  if (ResultCode === 0) {
    console.log(
      "✅ Payment successful!",
      callbackData.Body.stkCallback.CallbackMetadata
    );
  } else {
    console.log("❌ Payment failed:", ResultDesc);
  }

  res.status(200).json({ message: "Callback received" });
});

// Start Server
app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
