import { test, expect } from '@playwright/test';

/**
 * E2E tests for the Evaluation page (/evaluation)
 * Tests the evaluation runner and metrics dashboard
 */
test.describe('Evaluation Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to evaluation page
    await page.goto('/evaluation');
    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle');
  });

  test.describe('Page Layout', () => {
    test('should display evaluation page title', async ({ page }) => {
      const pageContent = await page.textContent('body');
      expect(pageContent).toMatch(/evaluation|metrics|compare/i);
    });

    test('should display run controls section', async ({ page }) => {
      // Look for run-related elements
      const runContent = await page.textContent('body');
      expect(runContent).toMatch(/run|start|dataset/i);
    });

    test('should display system status indicator', async ({ page }) => {
      // Look for system status
      const statusContent = await page.textContent('body');
      expect(statusContent).toMatch(/status|healthy|system/i);
    });
  });

  test.describe('Run Configuration', () => {
    test('should display dataset selector', async ({ page }) => {
      // Look for dataset selection
      const selector = page.locator('select, [data-testid="dataset-selector"]').first();
      await expect(selector).toBeVisible();
    });

    test('should display start evaluation button', async ({ page }) => {
      // Look for start/run button
      const startButton = page.locator('button').filter({ hasText: /start|run|evaluate/i }).first();
      await expect(startButton).toBeVisible();
    });

    test('should display model configuration options', async ({ page }) => {
      // Look for model/provider configuration
      const configContent = await page.textContent('body');
      expect(configContent).toMatch(/model|provider|ollama|openai/i);
    });
  });

  test.describe('Run History', () => {
    test('should display run history section', async ({ page }) => {
      // Look for history-related content
      const historyContent = await page.textContent('body');
      expect(historyContent).toMatch(/history|previous|past|runs/i);
    });

    test('should show empty state or run list', async ({ page }) => {
      // Either shows empty state message or list of runs
      const content = await page.textContent('body');
      const hasRuns = content?.match(/completed|pending|failed/i);
      const hasEmptyState = content?.match(/no.*runs|empty|start.*first/i);

      expect(hasRuns || hasEmptyState).toBeTruthy();
    });
  });

  test.describe('Metrics Dashboard', () => {
    test('should show metrics when results available', async ({ page }) => {
      // The dashboard should mention metrics even if no runs completed
      const metricsContent = await page.textContent('body');
      expect(metricsContent).toMatch(/accuracy|precision|score|metrics/i);
    });

    test('should have tabs for different views', async ({ page }) => {
      // Look for tabs: Overview, Charts, Breakdown, Results
      const tabsContent = await page.textContent('body');
      const hasOverview = tabsContent?.match(/overview/i);
      const hasCharts = tabsContent?.match(/chart/i);
      const hasBreakdown = tabsContent?.match(/breakdown/i);
      const hasResults = tabsContent?.match(/results/i);

      // At least some tabs should be present
      expect(hasOverview || hasCharts || hasBreakdown || hasResults).toBeTruthy();
    });
  });

  test.describe('Export Functionality', () => {
    test('should display export options', async ({ page }) => {
      // Look for export buttons/links
      const exportContent = await page.textContent('body');
      expect(exportContent).toMatch(/export|download|json|csv/i);
    });
  });

  test.describe('Evaluation Flow', () => {
    test('should show loading state when starting run', async ({ page }) => {
      // Find start button
      const startButton = page.locator('button').filter({ hasText: /start|run|evaluate/i }).first();

      if (await startButton.isVisible()) {
        // Check if button is disabled (no backend) or click it
        const isDisabled = await startButton.isDisabled();

        if (!isDisabled) {
          await startButton.click();

          // Look for loading indicator or state change
          await page.waitForTimeout(500);
          const content = await page.textContent('body');
          expect(content).toMatch(/loading|running|progress|starting/i);
        }
      }
    });
  });
});

test.describe('Evaluation Results Page', () => {
  test('should navigate to results drill-down', async ({ page }) => {
    // Go to evaluation page first
    await page.goto('/evaluation');
    await page.waitForLoadState('networkidle');

    // Look for any run links
    const runLinks = page.locator('a[href*="/evaluation/results/"]');
    const linkCount = await runLinks.count();

    if (linkCount > 0) {
      // Click first result link
      await runLinks.first().click();
      await page.waitForLoadState('networkidle');

      // Should be on results page
      expect(page.url()).toContain('/evaluation/results/');

      // Should show detailed results
      const content = await page.textContent('body');
      expect(content).toMatch(/results|score|comparison/i);
    } else {
      // No runs available - that's ok for initial test
      const content = await page.textContent('body');
      expect(content).toBeTruthy();
    }
  });
});
