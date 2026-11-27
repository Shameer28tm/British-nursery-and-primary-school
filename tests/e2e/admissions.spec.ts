import { expect, test } from '@playwright/test';

test.describe('British School AI End-to-End Flows', () => {
  test('public website, AI safety, enquiry submission, visit conflict, and admin CRM flow', async ({
    page,
  }) => {
    // 1. Website loads with editorial hero, directory-reported identity & footer disclaimer
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Building a Strong Foundation for Every Child/i }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /Welcome to British Nursery & Primary School/i }),
    ).toBeVisible();
    await expect(
      page.getByText(/Independent AI admissions demonstration — pending school authorization/i),
    ).toBeVisible();

    // Verify illustrative imagery renders without broken images
    const heroImg = page.locator('img').first();
    await expect(heroImg).toBeVisible();
    const naturalWidth = await heroImg.evaluate((el: HTMLImageElement) => el.naturalWidth);
    expect(naturalWidth).toBeGreaterThan(0);

    // Inspect enriched About & Facilities pages
    await page.goto('/about');
    await expect(page.getByText(/33300202904/)).toBeVisible();
    await page.goto('/facilities');
    await expect(page.getByText(/7 instructional classrooms/i)).toBeVisible();

    // 2. AI Assistant handles unknown fees safely without hallucinating
    await page.goto('/assistant');
    await page.getByRole('button', { name: 'What are the school fees?' }).click();
    await expect(page.getByText(/don't have confirmed information about that yet/i)).toBeVisible();

    // 3. Parent submits an enquiry & duplicate phone updates existing lead
    await page.goto('/admissions');
    await page.getByPlaceholder('e.g. Karthik Sundar').fill('DEMO E2E Parent');
    await page.getByPlaceholder(/10-digit Indian mobile/i).fill('9876543299');
    await page.getByRole('button', { name: /Submit Admission Enquiry/i }).click();
    await expect(page.getByRole('heading', { name: 'Enquiry Registered' })).toBeVisible();

    await page.getByRole('button', { name: /Submit Another Enquiry/i }).click();
    await page.getByPlaceholder('e.g. Karthik Sundar').fill('DEMO E2E Parent');
    await page.getByPlaceholder(/10-digit Indian mobile/i).fill('+91 98765 43299');
    await page.getByRole('button', { name: /Submit Admission Enquiry/i }).click();
    await expect(page.getByRole('heading', { name: 'Enquiry Updated' })).toBeVisible();

    // 4. Campus Visit booking works & slot conflict is handled
    await page.goto('/visit');
    const firstSlot = page.locator('button:has-text("Available")').first();
    const slotText = await firstSlot.locator('div').first().innerText();
    await firstSlot.click();
    await page.getByPlaceholder('e.g. Meena Natarajan').fill('DEMO E2E Visit Parent');
    await page.getByPlaceholder('10-digit Indian mobile').fill('9876511122');
    await page.getByRole('button', { name: /Confirm Campus Visit Slot/i }).click();
    await expect(page.getByRole('heading', { name: /Campus Visit Slot Reserved/i })).toBeVisible();

    // Try booking another visit on the same date — previous slot should now be disabled ("Already Booked")
    await page.getByRole('button', { name: /Book Another Demo Visit/i }).click();
    const bookedSlotBtn = page.locator(`button:has-text("${slotText}")`);
    await expect(bookedSlotBtn).toBeDisabled();

    // 5. Unauthenticated user redirected to login; admin login works
    await page.goto('/admin/leads');
    await expect(page).toHaveURL(/\/admin\/login/);
    await page.getByRole('button', { name: /Sign In to Admin Dashboard/i }).click();
    await expect(page).toHaveURL(/\/admin\/dashboard/);
    await expect(page.getByRole('heading', { name: /Admissions Overview/i })).toBeVisible();

    // 6. New enquiry appears in Leads CRM and opens Lead Detail
    await page.goto('/admin/leads');
    const leadLink = page.getByRole('link', { name: 'DEMO E2E Parent' });
    await expect(leadLink).toBeVisible();
    await leadLink.click();
    await expect(page.getByRole('heading', { name: 'DEMO E2E Parent' })).toBeVisible();

    // 7. Follow-up creation works
    await page.goto('/admin/follow-ups');
    await page.locator('select').first().selectOption({ index: 1 });
    await page.getByPlaceholder('Follow-up action title *').fill('E2E Follow-up Call');
    await page.getByRole('button', { name: 'Schedule', exact: true }).click();
    await expect(page.getByText('E2E Follow-up Call')).toBeVisible();
  });

  test('responsive layout has zero horizontal overflow across 360px, 390px, 768px, 1024px, 1440px', async ({
    page,
  }) => {
    const viewports = [
      { width: 360, height: 800 },
      { width: 390, height: 844 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ];
    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const route of ['/', '/about', '/classes', '/admissions', '/facilities', '/contact']) {
        await page.goto(route);
        const hasOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth,
        );
        expect(hasOverflow, `Overflow on ${route} at ${vp.width}px`).toBe(false);
      }
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.getByRole('button', { name: /Toggle navigation menu/i }).click();
    const mobileAdmissionsLink = page
      .getByRole('banner')
      .getByRole('link', { name: 'Admissions', exact: true });
    await expect(mobileAdmissionsLink).toBeVisible();
    await mobileAdmissionsLink.click();
    await expect(page).toHaveURL(/\/admissions/);
  });
});
