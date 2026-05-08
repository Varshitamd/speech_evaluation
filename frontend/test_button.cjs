const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/');
  
  // get button disabled attribute
  const button = await page.locator('button:has-text("Start Recording")');
  const isDisabled = await button.isDisabled();
  
  // also get the classes
  const classes = await button.getAttribute('class');
  
  console.log('Button disabled attr:', isDisabled);
  console.log('Button classes:', classes);

  await browser.close();
})();
