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
  "Hey there! What’s your biggest challenge in growing your brand? Let’s share ideas! 💡",
  "Tech + Business = 🔥. AI tools are disrupting industries! Have you considered leveraging AI for your business?",
  "If you could launch any business today, what would it be? Let’s brainstorm!",
];

// Random delay function
async function randomDelay(min, max) {
  const delay = Math.floor(Math.random() * (max - min + 1)) + min;
  await new Promise((resolve) => setTimeout(resolve, delay));
}

// Login Function
async function login(page) {
  console.log("🔵 Logging into TikTok...");
  await page.goto("https://www.tiktok.com/login/phone-or-email/email", {
    waitUntil: "networkidle2",
  });

  try {
    await page.waitForSelector('input[name="username"]', { timeout: 5000 });
    await page.type('input[name="username"]', account.username, { delay: 100 });
    console.log("Entering email");

    await page.waitForSelector('input[type="password"]', { timeout: 5000 });
    await page.type('input[type="password"]', account.password, { delay: 100 });
    console.log("Entering password");

    await page.click('button[type="submit"]');
    console.log("Credentials entered successfully");
    await randomDelay(5000, 8000);

    await page.waitForSelector("img.css-i6e8iz-ImgAvatar", { timeout: 30000 });
    console.log(`✅ Logged in as ${account.username}`);
    return true;
  } catch (error) {
    console.log("❌ Error during login:", error.message);
    return false;
  }
}

// Function to send DM
async function sendDM(page, message) {
  try {
    // Wait for message input field
    await page.waitForSelector(".public-DraftEditor-content", {
      timeout: 30000,
    });
    const inputField = await page.$(".public-DraftEditor-content");

    if (!inputField) {
      console.error("❌ Message input field not found!");
      return false;
    }

    // Click to activate the input box
    await inputField.click();
    await page.keyboard.type(message, { delay: 100 }); // Simulates human typing

    // Find and click the send button
    const sendButton = await page.$('[data-e2e="send-button"]'); // Adjust if necessary
    if (sendButton) {
      await sendButton.click();
      console.log(`✅ Message sent: "${message}"`);
      return true;
    } else {
      console.error("❌ Send button not found!");
      return false;
    }
  } catch (error) {
    console.log("❌ Error sending message:", error.message);
    return false;
  }
}

// Main execution
(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
  });

  const page = await browser.newPage();

  // Log into TikTok
  const loggedIn = await login(page);
  if (!loggedIn) {
    console.log("❌ Login failed. Exiting...");
    await browser.close();
    return;
  }

  // Navigate to the business hashtag page
  await page.goto("https://www.tiktok.com/tag/business", {
    waitUntil: "networkidle2",
  });

  // Scroll through videos to load more users
  for (let i = 0; i < 5; i++) {
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight);
    });
    await randomDelay(3000, 8000);
  }

  // Get user profile links from video posts
  const userProfiles = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('a[href*="/@"]'))
      .map((a) => a.href)
      .slice(0, 5); // Limit to 5 users
  });

  console.log("🔍 Found users:", userProfiles);

  for (const user of userProfiles) {
    try {
      const userPage = await browser.newPage();
      await userPage.goto(user, { waitUntil: "networkidle2", timeout: 60000 });

      // Click the message button if available
      const messageButton = await userPage.$(
        'button[data-e2e="message-button"]'
      );
      if (messageButton) {
        await messageButton.click();
        await randomDelay(3000, 4000);

        // Select a random message
        const randomMessage =
          messages[Math.floor(Math.random() * messages.length)];

        // Send the DM
        const sent = await sendDM(userPage, randomMessage);

        if (sent) {
          console.log(`✅ Successfully messaged ${user}: ${randomMessage}`);
        }

        await randomDelay(8000, 8000);
      } else {
        console.log(`❌ No message button for ${user}, skipping...`);
      }

      await userPage.close();
    } catch (error) {
      console.log(`❌ Error messaging ${user}:`, error.message);
    }
  }

  await browser.close();
})();
