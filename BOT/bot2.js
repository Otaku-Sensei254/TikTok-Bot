const puppeteer = require("puppeteer-extra");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");

// Use stealth plugin
puppeteer.use(StealthPlugin());

(async () => {
  const browser = await puppeteer.launch({
    headless: false,
    args: ["--no-sandbox"],
  }); // Headless false for debugging
  const page = await browser.newPage();

  // Set user agent to mimic a real browser
  await page.setUserAgent(
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
  );

  // Navigate to login page
  await page.goto("https://www.tiktok.com/login/phone-or-email/email", {
    waitUntil: "networkidle2",
  });

  // Enter login details
  await page.type('input[name="username"]', "dhuhuinc@gmail.com"); // Change selector as needed
  await page.type('input[name="password"]', "dhuhuinc@18!"); // Change selector as needed

  // Click login button
  await Promise.all([
    page.click('button[type="submit"]'), // Change selector if needed
    page.waitForNavigation({ waitUntil: "networkidle2" }),
  ]);

  console.log("✅ Successfully logged in!");

  // Navigate to user profile (replace with the correct selector for a profile link)
  await page.waitForSelector(".user-profile-link"); // Change selector based on website structure
  await page.click(".user-profile-link");

  console.log("✅ Clicked on user profile!");

  // Wait for the profile page to load
  await page.waitForNavigation({ waitUntil: "networkidle2" });

  async function sendDM(page, profileUrl) {
    if (messagedUsers.has(profileUrl)) {
      console.log(`⏩ Already messaged ${profileUrl}, skipping...`);
      return;
    }

    console.log(`📩 Attempting to send DM to: ${profileUrl}`);

    try {
      await page.goto(profileUrl, { waitUntil: "networkidle2" });

      // Check if user allows DMs before proceeding
      const messageButton = await page.$("button[data-e2e='message-button']");
      if (!messageButton) {
        console.log(`⚠ No message button found for ${profileUrl}. Skipping...`);
        return;
      }
      console.log(`✅ Clicking message button...`);
      await messageButton.click();
      await randomDelay(3000, 5000);

      const messageInputSelector = 'div[contenteditable="true"]';
      await page.waitForSelector(messageInputSelector, { timeout: 10000 });

      const inputField = await page.$(messageInputSelector);
      if (!inputField) {
        console.log(`⚠ Unable to find message input field. Skipping user.`);
        return;
      }
      console.log(`✅ Typing message...`);
      await inputField.focus();
      await page.keyboard.type(DM_MESSAGE, { delay: 90 });
      await randomDelay(3000, 5000);

      const sendButton = await page.$('button[data-e2e="send-message"]');
      if (!sendButton) {
        console.log(`
        ⚠ Send button not found. Trying Enter key as alternative...
      `);
        await page.keyboard.press("Enter");
      } else {
        console.log(`✅ Clicking send button...`);
        await sendButton.click();
      }

      console.log(`✅ Message successfully sent to ${profileUrl}`);
      messagedUsers.add(profileUrl);
      fs.writeFileSync(MESSAGED_USERS_FILE, JSON.stringify([...messagedUsers]));
    } catch (error) {
      console.error(`❌ Error while sending DM to ${profileUrl}:, error`);
    }
  }

  // Keep the browser open for debugging (optional)
  // await browser.close();
})();
