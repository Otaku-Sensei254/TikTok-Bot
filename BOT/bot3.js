require("dotenv").config({ path: "./.env" });

const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const AdblockerPlugin = require("puppeteer-extra-plugin-adblocker");
const fs = require("fs");
const path = require("path");

puppeteer.use(StealthPlugin());
puppeteer.use(AdblockerPlugin({ blockTrackers: true }));

const account = {
  username: process.env.TIKTOK_EMAIL,
  password: process.env.TIKTOK_PASSWORD,
};

const SEARCH_KEYWORD = "Nails";
const DM_MESSAGE =
  "Hey! We have an amazing business opportunity in tech business. Let’s connect!";
const MESSAGED_USERS_FILE = path.resolve(__dirname, "messaged_users.json");

const randomDelay = async (min = 2000, max = 5000) => {
  await new Promise((resolve) =>
    setTimeout(resolve, Math.floor(Math.random() * (max - min + 1)) + min)
  );
};

let messagedUsers = new Set();
if (fs.existsSync(MESSAGED_USERS_FILE)) {
  try {
    const data = fs.readFileSync(MESSAGED_USERS_FILE, "utf8");
    messagedUsers = new Set(JSON.parse(data));
  } catch (error) {
    console.error("⚠️ Error reading messaged users file:", error);
  }
}

async function login(page) {
  console.log("🔵 Logging into TikTok...");
  await page.goto("https://www.tiktok.com/login/phone-or-email/email", {
    waitUntil: "networkidle2",
  });

  try {
    console.log(`📧entering Email`);
    await page.waitForSelector('input[name="username"]', { timeout: 10000 });
    await page.type('input[name="username"]', account.username, { delay: 100 });
    console.log(`✍️entering password`);
    await page.waitForSelector('input[type="password"]', { timeout: 10000 });
    await page.type('input[type="password"]', account.password, { delay: 100 });
    await page.click('button[type="submit"]');
    await randomDelay(5000, 10000);
    console.log(`Credentials entered successfully!!`);
    const loginSuccess = await page
      .waitForSelector("img.css-i6e8iz-ImgAvatar", { timeout: 15000 })
      .then(() => true)
      .catch(() => false);

    if (!loginSuccess) {
      console.log("⚠️ Login failed or CAPTCHA detected.");
      return false;
    }

    console.log(`✅ Logged in as ${account.username}`);
    return true;
  } catch (error) {
    console.log("❌ Error during login:", error.message);
    return false;
  }
}

async function searchUsersFromPosts(page) {
  console.log(`🔎 Searching for '${SEARCH_KEYWORD}'...`);
  await page.goto(
    `https://www.tiktok.com/search?q=${encodeURIComponent(SEARCH_KEYWORD)}`,
    { waitUntil: "networkidle2" }
  );

  try {
    await page.waitForSelector("a[href*='/@']", { timeout: 10000 });

    const profileUsernames = await page.$$eval("a[href*='/@']", (anchors) =>
      [...new Set(anchors.map((a) => a.href.match(/\/(@[^/?]+)/)?.[1]))].filter(
        Boolean
      )
    );

    console.log(
      `✅ Found ${profileUsernames.length} users who posted in '${SEARCH_KEYWORD}':`
    );

    // Log each username found
    profileUsernames.forEach((username, index) => {
      console.log(`${index + 1}. ${username}`);
    });

    return profileUsernames.slice(0, 100);
  } catch (error) {
    console.log("❌ Error fetching post authors:", error.message);
    return [];
  }
}

async function sendDM(page) {
  // Get the list of users who posted about the keyword
  const foundUsers = await searchUsersFromPosts(page);

  for (const username of foundUsers) {
    if (messagedUsers.has(username)) {
      console.log(`⏩ Already messaged ${username}, skipping...`);
      continue;
    }

    console.log(`📩 Attempting to send DM to: ${username}`);
    const profileUrl = `https://www.tiktok.com/${username}`;

    try {
      await page.goto(profileUrl, { waitUntil: "networkidle2" });
      await randomDelay(3000, 5000);

      // Try multiple selectors for the message button
      const messageButton = await page.$(
        "button[data-e2e='message-button'], button[aria-label='Message']"
      );
      if (!messageButton) {
        console.log(`⚠️ No message button found for ${username}. Skipping...`);
        continue;
      }

      await messageButton.click();
      await randomDelay(3000, 5000);

      // Try multiple selectors for message input
      const messageInputSelector = 'div[contenteditable="true"]';
      await page.waitForSelector(messageInputSelector, { timeout: 10000 });

      const inputField = await page.$(messageInputSelector);
      if (!inputField) {
        console.log(`⚠️ Unable to find message input field. Skipping user.`);
        continue;
      }

      await inputField.focus();
      await page.keyboard.type(DM_MESSAGE, { delay: 100 });
      await randomDelay(3000, 5000);

      // Try clicking send button and pressing Enter
      const sendButton = await page.$('button[data-e2e="send-message"]');
      if (!sendButton) {
        console.log("⚠️ No send button found, trying Enter...");
        await page.keyboard.press("Enter");
        await randomDelay(2000, 4000);
      } else {
        console.log("✅ Clicking send button...");
        await sendButton.click();
      }

      console.log(`✅ Message successfully sent to ${username}`);
      messagedUsers.add(username);
      fs.writeFileSync(MESSAGED_USERS_FILE, JSON.stringify([...messagedUsers]));

      // Add delay to avoid TikTok restrictions
      await randomDelay(15000, 30000);
    } catch (error) {
      console.error(`❌ Error while sending DM to ${username}:`, error);
    }
  }
}

async function runBot() {
  console.log("🚀 Launching TikTok Bot...");
  const browser = await puppeteer.launch({
    headless: false,
    args: [
      "--no-sandbox",
      "--disable-blink-features=AutomationControlled",
      "--disable-gpu",
      "--disable-dev-shm-usage",
    ],
    defaultViewport: null,
  });

  const page = await browser.newPage();
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
  );

  if (!(await login(page))) {
    console.log("❌ Login failed. Retrying in 10 minutes...");
    await browser.close();
    setTimeout(runBot, 10000);
    return;
  }

  while (true) {
    const profiles = await searchUsersFromPosts(page);
    for (const username of profiles) {
      await sendDM(page, username);
      await randomDelay(10000, 20000);
    }

    console.log("⏳ Sleeping for 10 minutes before searching again...");
    await randomDelay(600000, 900000);
  }
}

runBot();
