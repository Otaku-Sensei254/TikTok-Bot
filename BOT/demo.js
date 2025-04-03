const axios = require("axios");

const API_KEY = "a8f1419bef39b3f45a26db74bc7752bc";
const SITE_KEY = "https://www.tiktok.com"; // The site's CAPTCHA key
const PAGE_URL = "https://www.tiktok.com/login/phone-or-email/email";

async function solveCaptcha() {
  try {
    // Step 1: Submit CAPTCHA request
    const response = await axios.post(
      `http://2captcha.com/in.php?key=${API_KEY}&method=userrecaptcha&googlekey=${SITE_KEY}&pageurl=${PAGE_URL}&json=1`
    );

    if (response.data.status !== 1) {
      console.log("Error submitting CAPTCHA:", response.data);
      return;
    }

    const requestId = response.data.request;
    console.log("CAPTCHA request ID:", requestId);

    // Step 2: Wait for solution
    await new Promise((resolve) => setTimeout(resolve, 20000)); // Wait 20 seconds

    let result;
    do {
      result = await axios.get(
        `http://2captcha.com/res.php?key=${API_KEY}&action=get&id=${requestId}&json=1`
      );

      if (result.data.status === 1) {
        console.log("CAPTCHA Solved:", result.data.request);
        return result.data.request; // Returns the CAPTCHA token
      }

      console.log("Waiting for CAPTCHA solution...");
      await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
    } while (true);
  } catch (error) {
    console.error("Error:", error);
  }
}

solveCaptcha();
