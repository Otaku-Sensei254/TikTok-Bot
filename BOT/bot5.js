const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

puppeteer.use(StealthPlugin());

const account = {
  username: "dhuhuinc@gmail.com", // Enter your TikTok email
  password: "dhuhuinc@18!", // Enter your TikTok password
};

const messages = [
  "Hey! 🚀 I saw you’re into business and tech. Have you ever thought about creating an AI-powered service? Let's connect!",
  "Yo! Side hustles in automation are making serious money. Ever looked into SaaS or digital products? Would love to hear your thoughts!",
  "Hey there! What’s your biggest business goal this year? Let’s connect!",
  "Tech and automation are changing the game! Have you explored any AI tools for your business?",
  "If you could launch any business today, what would it be? Let’s brainstorm together!",
];

// Random delay function for human-like behavior
async function randomDelay(min = 3000, max = 7000) {
  const delay = Math.floor(Math.random() * (max - min + 1) + min);
  return new Promise((resolve) => setTimeout(resolve, delay));
}

// Login function
async function login(page) {
  console.log("🔵 Logging into TikTok...");

  try {
    await page.goto("https://www.tiktok.com/login/phone-or-email/email", {
      waitUntil: "networkidle2",
    });
    await page.waitForSelector('input[name="username"]', { timeout: 8000 });

    await page.type('input[name="username"]', account.username, { delay: 100 });
    await page.type('input[name="password"]', account.password);
    await page.click('button[type="submit"]');

    await randomDelay();
    await page.waitForSelector("img[alt*='Avatar']", { timeout: 20000 });

    console.log(`✅ Logged in as ${account.username}`);
    return true;
  } catch (error) {
    console.log("❌ Login failed:", error.message);
    return false;
  }
}

// Function to extract user profile links
async function getUserProfiles(page) {
  return await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a[href*="/@"]')).map(
      (a) => a.href
    );
  });
}

// Function to send a message
async function sendMessage(browser, user) {
  try {
    const userPage = await browser.newPage();
    await userPage.goto(user, { waitUntil: "networkidle2" });

    console.log(`🔵 Visiting profile: ${user}`);
    await randomDelay();

    const messageButton = await userPage.$('button[data-e2e="message-button"]');

    if (messageButton) {
      await messageButton.click();
      await randomDelay();

      // Wait for text area and send message
      await userPage.waitForSelector("textarea", { timeout: 5000 });
      const message = messages[Math.floor(Math.random() * messages.length)];
      await userPage.type("textarea", message);
      await userPage.keyboard.press("Enter");

      console.log(`✅ Sent message: "${message}" to ${user}`);
    } else {
      console.log(`⚠️ No message button for ${user}, skipping...`);
    }

    await userPage.close();
  } catch (error) {
    console.log(`❌ Error messaging ${user}:`, error.message);
  }
}

// Main function
(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
  });

  const page = await browser.newPage();

  if (!(await login(page))) {
    console.log("❌ Exiting script...");
    await browser.close();
    return;
  }

  console.log("🔄 Navigating to TikTok home...");
  await page.goto("https://www.tiktok.com/", { waitUntil: "networkidle2" });
  await randomDelay();

  // Scroll to load more users
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => window.scrollBy(0, window.innerHeight));
    await randomDelay();
  }

  // Get user profiles
  const userProfiles = await getUserProfiles(page);
  console.log("🔍 Found users:", userProfiles);

  for (const user of userProfiles) {
    await sendMessage(browser, user);
  }

  console.log("✅ Finished sending messages.");
  await browser.close();
})();

async function randomDelay(min = 5000, max = 10000) {
  const delay = Math.floor(Math.random() * (max - min + 1) + min);
  await new Promise((resolve) => setTimeout(resolve, delay));
}
