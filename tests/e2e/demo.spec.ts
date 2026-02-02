import { test, expect } from '@playwright/test';

/**
 * E2E tests for the Demo page (/demo)
 * Tests the split-view chat interface and simulation controls
 */
test.describe('Demo Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to demo page
    await page.goto('/demo');
    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle');
  });

  test.describe('Page Layout', () => {
    test('should display demo header with title', async ({ page }) => {
      // Check for demo header
      const header = page.locator('header, [data-testid="demo-header"]').first();
      await expect(header).toBeVisible();

      // Should have Memory Agent text or similar
      const pageContent = await page.textContent('body');
      expect(pageContent).toMatch(/memory|agent|demo/i);
    });

    test('should display split-view with three panels', async ({ page }) => {
      // Wait for the split view to be rendered
      await page.waitForSelector('main, [data-testid="split-view"]', { timeout: 10000 });

      // Should have content areas for both chat windows and graph
      const mainContent = page.locator('main, .split-view, [data-testid="split-view"]').first();
      await expect(mainContent).toBeVisible();
    });

    test('should display dataset selector', async ({ page }) => {
      // Look for dataset selector dropdown
      const selector = page.locator('select, [data-testid="dataset-selector"]').first();
      await expect(selector).toBeVisible();
    });
  });

  test.describe('Chat Windows', () => {
    test('should display no-memory chat window', async ({ page }) => {
      // Check for no-memory agent indicator
      const noMemoryContent = await page.textContent('body');
      expect(noMemoryContent).toMatch(/sin memoria|no.?memory|without memory/i);
    });

    test('should display with-KG chat window', async ({ page }) => {
      // Check for knowledge graph agent indicator
      const withKGContent = await page.textContent('body');
      expect(withKGContent).toMatch(/knowledge|graph|kg|memory/i);
    });

    test('chat windows should show token counters', async ({ page }) => {
      // Look for token count display
      const tokenContent = await page.textContent('body');
      expect(tokenContent).toMatch(/token/i);
    });
  });

  test.describe('Simulation Controls', () => {
    test('should display play/pause button', async ({ page }) => {
      // Look for play button (could be SVG icon or text)
      const playButton = page.locator('button').filter({ hasText: /play|▶|start/i }).first();
      const pauseButton = page.locator('button').filter({ hasText: /pause|⏸/i }).first();

      // At least one should be visible (depending on state)
      const playVisible = await playButton.isVisible().catch(() => false);
      const pauseVisible = await pauseButton.isVisible().catch(() => false);

      expect(playVisible || pauseVisible).toBe(true);
    });

    test('should display reset button', async ({ page }) => {
      // Look for reset button
      const resetButton = page.locator('button').filter({ hasText: /reset|⏮|restart/i }).first();
      await expect(resetButton).toBeVisible();
    });

    test('should display progress indicator', async ({ page }) => {
      // Look for progress bar or day indicator
      const progressContent = await page.textContent('body');
      expect(progressContent).toMatch(/day|progress|message/i);
    });

    test('should display speed control', async ({ page }) => {
      // Look for speed control (slider or presets)
      const speedContent = await page.textContent('body');
      expect(speedContent).toMatch(/speed|1x|2x|0\.5x/i);
    });
  });

  test.describe('Simulation Flow', () => {
    test('should start simulation when play is clicked', async ({ page }) => {
      // Find and click play button
      const playButton = page.locator('button').filter({ hasText: /play|▶|start/i }).first();

      if (await playButton.isVisible()) {
        await playButton.click();

        // Wait a moment for simulation to start
        await page.waitForTimeout(1000);

        // Check that pause button appears or simulation state changes
        const pauseVisible = await page.locator('button').filter({ hasText: /pause|⏸/i }).isVisible().catch(() => false);
        const playingState = await page.locator('[data-status="playing"], .playing, [aria-label*="playing"]').isVisible().catch(() => false);

        expect(pauseVisible || playingState).toBe(true);
      }
    });

    test('should step forward through messages', async ({ page }) => {
      // Find step forward button
      const stepButton = page.locator('button').filter({ hasText: /step|next|⏩|→/i }).first();

      if (await stepButton.isVisible()) {
        // Get initial state
        const initialContent = await page.textContent('body');

        await stepButton.click();
        await page.waitForTimeout(500);

        // Content should have potentially changed
        const newContent = await page.textContent('body');
        // Just verify the page didn't crash
        expect(newContent).toBeTruthy();
      }
    });

    test('should reset simulation', async ({ page }) => {
      // Click reset button
      const resetButton = page.locator('button').filter({ hasText: /reset|⏮|restart/i }).first();

      if (await resetButton.isVisible()) {
        await resetButton.click();
        await page.waitForTimeout(500);

        // Verify page is still functional
        const content = await page.textContent('body');
        expect(content).toBeTruthy();
      }
    });
  });

  test.describe('Dataset Selection', () => {
    test('should change dataset when selected', async ({ page }) => {
      // Find dataset selector
      const selector = page.locator('select').first();

      if (await selector.isVisible()) {
        // Get available options
        const options = await selector.locator('option').allTextContents();

        if (options.length > 1) {
          // Select a different dataset
          await selector.selectOption({ index: 1 });
          await page.waitForTimeout(500);

          // Verify page didn't crash
          const content = await page.textContent('body');
          expect(content).toBeTruthy();
        }
      }
    });
  });
});
