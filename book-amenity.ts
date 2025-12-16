// book-amenity.ts
import 'dotenv/config';
import { chromium } from 'playwright';

function getTargetDateTwoDaysFromNow(): { date: Date; formatted: string } {
  const date = new Date();
  date.setHours(0, 0, 0, 0); // normalize to avoid DST surprises
  date.setDate(date.getDate() + 2);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return {
    date,
    formatted: `${year}${month}${day}`,
  };
}

async function bookAmenity() {
  console.log('🚀 Starting booking process...');

  const email = process.env.OPPN_EMAIL;
  const password = process.env.OPPN_PASSWORD;
  const slotPreferences =
    process.env.OPPN_SLOT_LABELS?.split(',').map(value => value.trim()).filter(Boolean) ?? [];
  const { date: targetDate, formatted: targetDateSegment } = getTargetDateTwoDaysFromNow();

  console.log(`📧 Email: ${email}`);
  console.log(`🎯 Target date: ${targetDateSegment}`);
  console.log(`⏰ Slot preferences: ${slotPreferences.join(', ')}`);

  if (!email || !password || slotPreferences.length === 0) {
    throw new Error(
      'OPPN_EMAIL / OPPN_PASSWORD / OPPN_SLOT_LABELS env vars must be set (OPPN_SLOT_LABELS = comma-separated labels)'
    );
  }

  console.log('🌐 Launching browser...');
  const browser = await chromium.launch({
    headless: false,
    slowMo: 100 // slow down actions for visibility
  });
  const page = await browser.newPage();
  console.log('✅ Browser launched');

  try {
    // 1. Login
    await page.goto('https://oneparkplacenorth.ca/', { waitUntil: 'networkidle' });

    await page.fill('input[type="email"]', email);
    await page.fill('input[type="password"]', password);
    await page.click('button:has-text("Log In")');

    await page.waitForURL('**/dashboard', { timeout: 15000 });

    // 2. Go to the specific amenity calendar (31) with date segment
    const calendarBaseUrl = 'https://oneparkplacenorth.ca/amenity_booking/booking/31';

    // 3. Compute target date and helper values
    const targetDay = targetDate.getDate();
    const targetMonth = targetDate.toLocaleString('en-US', { month: 'long' });
    const targetYear = targetDate.getFullYear();

    await page.goto(`${calendarBaseUrl}/${targetDateSegment}`, {
      waitUntil: 'networkidle',
    });

    console.log(`📅 Navigated to calendar for ${targetDateSegment}`);

    // The calendar page shows available time slots in a Bootstrap Select dropdown
    // Wait for the timeslots dropdown to be visible
    await page.waitForSelector('select#timeslots', { timeout: 15000 });
    
    console.log('🔍 Looking for preferred time slots...');

    // 4. Choose the first available time slot from the preferred labels
    // Bootstrap Select renders options as <li><a><span class="text">
    let slotClicked = false;
    for (const label of slotPreferences) {
      try {
        // Check if this slot exists in the actual select options
        const optionExists = await page.locator(`select#timeslots option:has-text("${label}")`).count() > 0;
        
        if (optionExists) {
          console.log(`✅ Found slot: ${label}`);
          
          // Open the Bootstrap dropdown
          await page.click('button.dropdown-toggle[data-id="timeslots"]', { timeout: 3000 });
          
          // Click the option in the dropdown menu
          await page.click(`ul.dropdown-menu.inner li a:has-text("${label}")`, { timeout: 3000 });
          
          slotClicked = true;
          console.log(`✅ Selected slot: ${label}`);
          break;
        }
      } catch (err) {
        console.log(`⏭️  Slot "${label}" not available, trying next...`);
        // Try next label
      }
    }

    if (!slotClicked) {
      throw new Error(`None of the preferred slots were found: ${slotPreferences.join(', ')}`);
    }

    console.log('⏳ Proceeding to booking confirmation...');

    // Wait a moment for any dynamic content to load
    await page.waitForTimeout(1000);

    // 5. Optionally verify dropdown value / set notes
    // Example selectors – inspect and fix
    // await page.selectOption('select[name="timeSlot"]', '10:00am - 11:00am');
    // await page.fill('textarea[name="notes"]', 'Auto-booked by script');

    console.log('📝 Accepting terms and conditions...');
    
    // Tick terms & conditions checkbox - wrapped in Bootstrap button-group
    await page.click('label:has-text("I agree to these terms and conditions.")');
    
    console.log('📤 Submitting booking...');

    // Submit
    await page.click('button:has-text("Book Amenity")');

    console.log('⏳ Waiting for confirmation...');

    // 6. Verify success (look for confirmation or booking on right mini-calendar)
    await page.waitForTimeout(3000); // crude; better to wait for specific selector

    console.log('📸 Taking screenshot...');
    await page.screenshot({ path: `booking-${targetYear}-${targetMonth}-${targetDay}.png`, fullPage: true });
    console.log('✅ Booking completed successfully!');
  } finally {
    await browser.close();
  }
}

bookAmenity().catch(err => {
  console.error('❌ Booking failed:', err.message || err);
  console.error(err);
  process.exit(1);
});
