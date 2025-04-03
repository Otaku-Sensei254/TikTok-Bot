import { useState } from "react";
import axios from "axios";

const MpesaPayment = () => {
  const [phoneNumber, setPhoneNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handlePayment = async () => {
    if (!phoneNumber.startsWith("254") || phoneNumber.length !== 12) {
      setMessage("Enter a valid Safaricom number (e.g., 2547XXXXXXXX)");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const response = await axios.post("http://localhost:5000/api/stkpush", {
        phoneNumber,
      });
      setMessage(response.data.message);
    } catch (error) {
      setMessage("Payment failed. Try again.");
    }

    setLoading(false);
  };

  return (
    <div className="payment-container">
      <h2>Pay to Bank via M-Pesa</h2>
      <input
        type="text"
        placeholder="Enter M-Pesa Number (e.g., 2547XXXXXXXX)"
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
      />
      <button onClick={handlePayment} disabled={loading}>
        {loading ? "Processing..." : "Confirm Payment"}
      </button>
      {message && <p>{message}</p>}
    </div>
  );
};

export default MpesaPayment;
