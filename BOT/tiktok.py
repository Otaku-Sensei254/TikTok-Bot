from selenium import webdriver
from selenium.webdriver.edge.service import Service
from selenium.webdriver.edge.options import Options
from webdriver_manager.microsoft import EdgeChromiumDriverManager
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys
import time

# Set up Edge options
options = Options()
options.add_argument("--start-maximized")  
options.add_argument("--disable-blink-features=AutomationControlled")  

# Initialize Edge WebDriver
service = Service(EdgeChromiumDriverManager().install())
browser = webdriver.Edge(service=service, options=options)

# Open TikTok login page
browser.get("https://www.tiktok.com/login/phone-or-email/email")

time.sleep(5)  # Wait for page to load

# Switch to username/password login
try:
    login_option = browser.find_element(By.XPATH, "//div[contains(text(),'Use phone / email / username')]")
    login_option.click()
    time.sleep(2)
except:
    print("Login option not found. Trying default login...")

# Find and fill in username/email
username_input = browser.find_element(By.NAME, "username")
username_input.send_keys("dhuhuinc@gmail.com")  # Replace with your TikTok username/email

# Find and fill in password
password_input = browser.find_element(By.NAME, "password")
password_input.send_keys("dhuhuinc@18!")  # Replace with your TikTok password
time.sleep(1)

# Submit login
password_input.send_keys(Keys.RETURN)
time.sleep(5)  # Wait for login process

print("Logged into TikTok successfully!")

# Keep browser open for manual captcha solving
input("Press Enter after solving the captcha...")
