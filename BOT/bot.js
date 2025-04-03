require("dotenv").config({ path: "./.env" });
const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const axios = require("axios");
puppeteer.use(StealthPlugin());

const account = {
  username: process.env.TIKTOK_EMAIL,
  password: process.env.TIKTOK_PASSWORD,
};

const CAPTCHA_API_KEY = "f16b8fc5e7630a88e65e42843038826d";
const fallbackComments = [
  "Check out this amazing business opportunity! 💼",
  "Building wealth one step at a time! 💸 #BusinessMindset",
  "Success is just a step away. Keep hustling! 💪 #MoneyMaking",
];

const randomDelay = async (min = 2000, max = 5000) => {
  await new Promise((resolve) =>
    setTimeout(resolve, Math.floor(Math.random() * (max - min + 1)) + min)
  );
};

async function solveCaptcha(page) {
  console.log("🔴 CAPTCHA detected. Attempting to solve...");
  const captchaElement = await page.$("img.captcha-image");
  if (!captchaElement) {
    console.log("⚠️ CAPTCHA image not found.");
    return false;
  }

  const captchaImage = await captchaElement.screenshot({ encoding: "base64" });

  try {
    const response = await axios.post("https://api.captchaai.com/solve", {
      apiKey: CAPTCHA_API_KEY,
      base64: captchaImage,
      type: "text", // Ensure text-based CAPTCHA solving
    });

    if (!response.data.success) {
      console.log("⚠️ CAPTCHA solving failed:", response.data.message);
      return false;
    }

    console.log("✅ CAPTCHA solved. Inserting solution...");
    const solution = response.data.solution;
    await page.type("input[name='captcha']", solution, { delay: 100 });
    await randomDelay(2000, 4000);
    await page.click("button[type='submit']");
    await randomDelay(3000, 5000);
    return true;
  } catch (error) {
    console.log("❌ Error solving CAPTCHA:", error.message);
    return false;
  }
}

async function login(page) {
  console.log("🔵 Logging into TikTok...");
  await page.goto("https://www.tiktok.com/login/phone-or-email/email", {
    waitUntil: "networkidle2",
  });

  try {
    console.log("✍️ Entering email...");
    await page.waitForSelector('input[name="username"]', { timeout: 5000 });
    await page.type('input[name="username"]', account.username, { delay: 100 });

    console.log("✍️ Entering password...");
    await page.waitForSelector('input[type="password"]', { timeout: 5000 });
    await page.type('input[type="password"]', account.password, { delay: 100 });

    await page.click('button[type="submit"]');
    await randomDelay(5000, 8000);

    console.log("🔍 Checking login status...");
    if (await page.$('button[data-e2e="profile-icon"]')) {
      console.log(`✅ Logged in as ${account.username}`);
      return true;
    }

    console.log("❌ Login failed. Checking for CAPTCHA...");
    if (await page.$("div[data-e2e='captcha-container']")) {
      const solved = await solveCaptcha(page);
      if (solved) {
        await randomDelay(3000, 5000);
        return await login(page);
      }
    }
    return false;
  } catch (error) {
    console.log("❌ Error during login:", error.message);
    return false;
  }
}

async function runBot() {
  console.log("🔵 Launching browser...");
  const browser = await puppeteer.launch({
    headless: false,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
    defaultViewport: null,
  });
  const page = await browser.newPage();
  await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64)");

  if (!(await login(page))) {
    console.log("❌ Login failed. Exiting bot.");
    await browser.close();
    return;
  }

  console.log("✅ Bot successfully logged in!");
}

runBot();
