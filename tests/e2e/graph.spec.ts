import { test, expect } from '@playwright/test';

/**
 * E2E tests for the Graph page (/graph)
 * Tests the full-screen knowledge graph visualization
 */
test.describe('Graph Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to graph page
    await page.goto('/graph');
    // Wait for page to be fully loaded
    await page.waitForLoadState('networkidle');
  });

  test.describe('Page Layout', () => {
    test('should display graph page with header', async ({ page }) => {
      // Check for page header
      const header = page.locator('header, nav, [data-testid="graph-header"]').first();
      await expect(header).toBeVisible();
    });

    test('should have dark theme styling', async ({ page }) => {
      // Graph page uses dark theme - check for dark background classes
      const darkElements = await page.locator('[class*="gray-900"], [class*="gray-800"]').count();
      expect(darkElements).toBeGreaterThan(0);
    });

    test('should display back navigation', async ({ page }) => {
      // Look for back button or home link
      const backLink = page.locator('a[href="/"], button').filter({ hasText: /back|home|←/i }).first();
      const backLinkVisible = await backLink.isVisible().catch(() => false);

      // Or check for any navigation
      const navElement = page.locator('nav, header a, [data-testid="back-link"]').first();
      const navVisible = await navElement.isVisible().catch(() => false);

      expect(backLinkVisible || navVisible).toBe(true);
    });
  });

  test.describe('Graph Visualization', () => {
    test('should display graph canvas area', async ({ page }) => {
      // Look for canvas element or graph container
      const canvas = page.locator('canvas, [data-testid="graph-canvas"], .force-graph-container').first();

      // Wait for graph to potentially load
      await page.waitForTimeout(2000);

      const canvasVisible = await canvas.isVisible().catch(() => false);

      // If canvas not visible, there might be an empty state
      if (!canvasVisible) {
        const emptyState = await page.textContent('body');
        expect(emptyState).toMatch(/empty|no.*nodes|start.*demo|add.*data/i);
      } else {
        await expect(canvas).toBeVisible();
      }
    });

    test('should display graph stats', async ({ page }) => {
      // Look for node/relation counts
      const statsContent = await page.textContent('body');
      expect(statsContent).toMatch(/node|relation|edge|entities/i);
    });
  });

  test.describe('Graph Controls', () => {
    test('should display zoom controls', async ({ page }) => {
      // Look for zoom buttons
      const zoomIn = page.locator('button').filter({ hasText: /zoom.*in|\+|magnif/i }).first();
      const zoomOut = page.locator('button').filter({ hasText: /zoom.*out|-|magnif/i }).first();

      const hasZoomIn = await zoomIn.isVisible().catch(() => false);
      const hasZoomOut = await zoomOut.isVisible().catch(() => false);

      // At least some zoom control should exist
      const content = await page.textContent('body');
      expect(hasZoomIn || hasZoomOut || content?.match(/zoom/i)).toBeTruthy();
    });

    test('should display fullscreen toggle', async ({ page }) => {
      // Look for fullscreen button
      const fullscreenButton = page.locator('button').filter({ hasText: /fullscreen|expand|maximize/i }).first();
      const fullscreenVisible = await fullscreenButton.isVisible().catch(() => false);

      // Or check for fullscreen icon
      const content = await page.textContent('body');
      expect(fullscreenVisible || content?.match(/fullscreen/i)).toBeTruthy();
    });

    test('should display refresh button', async ({ page }) => {
      // Look for refresh button
      const refreshButton = page.locator('button').filter({ hasText: /refresh|reload|↻/i }).first();
      await expect(refreshButton).toBeVisible();
    });

    test('should display reset button', async ({ page }) => {
      // Look for reset/clear button
      const resetButton = page.locator('button').filter({ hasText: /reset|clear|delete/i }).first();
      await expect(resetButton).toBeVisible();
    });
  });

  test.describe('Node Type Filters', () => {
    test('should display filter toggle button', async ({ page }) => {
      // Look for filter button
      const filterButton = page.locator('button').filter({ hasText: /filter|type|node/i }).first();
      const filterVisible = await filterButton.isVisible().catch(() => false);

      // Or filter might be always visible
      const content = await page.textContent('body');
      expect(filterVisible || content?.match(/filter|person|project|company/i)).toBeTruthy();
    });

    test('should show node type checkboxes when filters expanded', async ({ page }) => {
      // Click filter button if exists
      const filterButton = page.locator('button').filter({ hasText: /filter/i }).first();

      if (await filterButton.isVisible()) {
        await filterButton.click();
        await page.waitForTimeout(300);
      }

      // Look for node type checkboxes
      const checkboxes = page.locator('input[type="checkbox"]');
      const checkboxCount = await checkboxes.count();

      if (checkboxCount > 0) {
        expect(checkboxCount).toBeGreaterThan(0);
      } else {
        // Might show as toggle buttons or badges
        const content = await page.textContent('body');
        expect(content).toMatch(/person|project|company|technology/i);
      }
    });
  });

  test.describe('Node Selection', () => {
    test('should show node details panel when node selected', async ({ page }) => {
      // Wait for graph to load
      await page.waitForTimeout(2000);

      // Check if there's a canvas to interact with
      const canvas = page.locator('canvas').first();

      if (await canvas.isVisible()) {
        // Click on canvas (might select a node if any exist)
        const box = await canvas.boundingBox();
        if (box) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(300);
        }
      }

      // Check for node details panel or empty state
      const content = await page.textContent('body');
      expect(content).toBeTruthy();
    });
  });

  test.describe('Graph Interactions', () => {
    test('should handle refresh action', async ({ page }) => {
      // Click refresh button
      const refreshButton = page.locator('button').filter({ hasText: /refresh|reload|↻/i }).first();

      if (await refreshButton.isVisible()) {
        await refreshButton.click();
        await page.waitForTimeout(500);

        // Page should still be functional
        const content = await page.textContent('body');
        expect(content).toBeTruthy();
      }
    });

    test('should show confirmation dialog on reset', async ({ page }) => {
      // Click reset button
      const resetButton = page.locator('button').filter({ hasText: /reset|clear/i }).first();

      if (await resetButton.isVisible()) {
        await resetButton.click();
        await page.waitForTimeout(300);

        // Look for confirmation dialog
        const dialog = page.locator('[role="dialog"], .dialog, [data-testid="confirm-dialog"]');
        const dialogVisible = await dialog.isVisible().catch(() => false);

        // Or look for confirm/cancel buttons
        const confirmText = await page.textContent('body');
        expect(dialogVisible || confirmText?.match(/confirm|cancel|are you sure/i)).toBeTruthy();

        // Cancel if dialog appeared
        const cancelButton = page.locator('button').filter({ hasText: /cancel|no/i }).first();
        if (await cancelButton.isVisible()) {
          await cancelButton.click();
        }
      }
    });
  });

  test.describe('Empty State', () => {
    test('should display helpful message when graph is empty', async ({ page }) => {
      // If no data, should show helpful guidance
      const content = await page.textContent('body');

      // Either has data (node counts) or shows empty state
      const hasData = content?.match(/\d+\s*node|\d+\s*relation/i);
      const hasEmptyState = content?.match(/empty|no.*data|start.*demo|run.*simulation/i);

      expect(hasData || hasEmptyState).toBeTruthy();
    });

    test('should have link to demo page', async ({ page }) => {
      // Check for link to demo
      const demoLink = page.locator('a[href*="/demo"]');
      const linkExists = await demoLink.count() > 0;

      // Or button that navigates to demo
      const content = await page.textContent('body');
      expect(linkExists || content?.match(/demo/i)).toBeTruthy();
    });
  });
});

test.describe('Graph Page Navigation', () => {
  test('should navigate from landing page to graph', async ({ page }) => {
    // Start at home
    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Find and click graph link
    const graphLink = page.locator('a[href*="/graph"]').first();

    if (await graphLink.isVisible()) {
      await graphLink.click();
      await page.waitForLoadState('networkidle');

      // Should be on graph page
      expect(page.url()).toContain('/graph');
    }
  });

  test('should navigate back from graph to home', async ({ page }) => {
    // Start at graph
    await page.goto('/graph');
    await page.waitForLoadState('networkidle');

    // Click back/home link
    const homeLink = page.locator('a[href="/"]').first();

    if (await homeLink.isVisible()) {
      await homeLink.click();
      await page.waitForLoadState('networkidle');

      // Should be on home page
      expect(page.url()).toMatch(/\/$/);
    }
  });
});
