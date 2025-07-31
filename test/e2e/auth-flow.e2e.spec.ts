import { test, expect } from '@playwright/test';

test.describe('Authentication Flow E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('http://localhost:3000');
  });

  test('complete authentication flow - login, access protected route, logout', async ({ page }) => {
    // Step 1: Navigate to login page
    await page.click('text=Login');
    await expect(page).toHaveURL(/.*login/);

    // Step 2: Fill login form
    await page.fill('input[name="username"]', 'testuser');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');

    // Step 3: Verify successful login
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator('text=Welcome')).toBeVisible();
    await expect(page.locator('text=testuser')).toBeVisible();

    // Step 4: Access protected route (workflows)
    await page.click('text=Workflows');
    await expect(page).toHaveURL(/.*workflows/);
    await expect(page.locator('text=My Workflows')).toBeVisible();

    // Step 5: Create a new workflow
    await page.click('button:has-text("Create Workflow")');
    await expect(page).toHaveURL(/.*workflows\/new/);

    // Fill workflow form
    await page.fill('input[name="name"]', 'Test E2E Workflow');
    await page.fill('textarea[name="description"]', 'A test workflow created during E2E testing');
    
    // Add a step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Test Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "test"}');
    await page.click('button:has-text("Save Step")');

    // Save workflow
    await page.click('button:has-text("Save Workflow")');

    // Step 6: Verify workflow was created
    await expect(page).toHaveURL(/.*workflows/);
    await expect(page.locator('text=Test E2E Workflow')).toBeVisible();

    // Step 7: Execute the workflow
    await page.click('text=Test E2E Workflow');
    await page.click('button:has-text("Execute")');
    
    // Wait for execution to start
    await expect(page.locator('text=Executing')).toBeVisible();
    
    // Wait for execution to complete
    await expect(page.locator('text=Completed')).toBeVisible({ timeout: 10000 });

    // Step 8: Logout
    await page.click('text=Logout');
    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('text=Login')).toBeVisible();
  });

  test('authentication flow with invalid credentials', async ({ page }) => {
    // Navigate to login page
    await page.click('text=Login');
    await expect(page).toHaveURL(/.*login/);

    // Fill login form with invalid credentials
    await page.fill('input[name="username"]', 'invaliduser');
    await page.fill('input[name="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');

    // Verify error message
    await expect(page.locator('text=Invalid credentials')).toBeVisible();
    await expect(page).toHaveURL(/.*login/);

    // Verify we cannot access protected routes
    await page.goto('http://localhost:3000/workflows');
    await expect(page).toHaveURL(/.*login/);
  });

  test('authentication flow with missing credentials', async ({ page }) => {
    // Navigate to login page
    await page.click('text=Login');
    await expect(page).toHaveURL(/.*login/);

    // Submit empty form
    await page.click('button[type="submit"]');

    // Verify validation errors
    await expect(page.locator('text=Username is required')).toBeVisible();
    await expect(page.locator('text=Password is required')).toBeVisible();
  });

  test('protected route access without authentication', async ({ page }) => {
    // Try to access protected route directly
    await page.goto('http://localhost:3000/workflows');
    
    // Should be redirected to login
    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('text=Please login to continue')).toBeVisible();
  });

  test('session persistence and token refresh', async ({ page }) => {
    // Login
    await page.click('text=Login');
    await page.fill('input[name="username"]', 'testuser');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');

    // Verify login successful
    await expect(page).toHaveURL(/.*dashboard/);

    // Refresh the page
    await page.reload();

    // Should still be logged in
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator('text=Welcome')).toBeVisible();

    // Access protected route
    await page.click('text=Workflows');
    await expect(page).toHaveURL(/.*workflows/);
  });

  test('logout and session cleanup', async ({ page }) => {
    // Login first
    await page.click('text=Login');
    await page.fill('input[name="username"]', 'testuser');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');

    // Verify login successful
    await expect(page).toHaveURL(/.*dashboard/);

    // Logout
    await page.click('text=Logout');
    await expect(page).toHaveURL(/.*login/);

    // Try to access protected route after logout
    await page.goto('http://localhost:3000/workflows');
    await expect(page).toHaveURL(/.*login/);
  });

  test('concurrent user sessions', async ({ browser }) => {
    // Create two browser contexts (simulating different users)
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    // User 1 logs in
    await page1.goto('http://localhost:3000');
    await page1.click('text=Login');
    await page1.fill('input[name="username"]', 'testuser');
    await page1.fill('input[name="password"]', 'password');
    await page1.click('button[type="submit"]');
    await expect(page1).toHaveURL(/.*dashboard/);

    // User 2 logs in with different credentials
    await page2.goto('http://localhost:3000');
    await page2.click('text=Login');
    await page2.fill('input[name="username"]', 'adminuser');
    await page2.fill('input[name="password"]', 'adminpass');
    await page2.click('button[type="submit"]');
    await expect(page2).toHaveURL(/.*dashboard/);

    // Both users should be able to access their own data
    await page1.click('text=Workflows');
    await expect(page1.locator('text=My Workflows')).toBeVisible();

    await page2.click('text=Workflows');
    await expect(page2.locator('text=My Workflows')).toBeVisible();

    // Clean up
    await context1.close();
    await context2.close();
  });

  test('password reset flow', async ({ page }) => {
    // Navigate to login page
    await page.click('text=Login');
    await expect(page).toHaveURL(/.*login/);

    // Click forgot password
    await page.click('text=Forgot Password?');
    await expect(page).toHaveURL(/.*forgot-password/);

    // Fill email
    await page.fill('input[name="email"]', 'testuser@example.com');
    await page.click('button:has-text("Send Reset Link")');

    // Verify success message
    await expect(page.locator('text=Reset link sent')).toBeVisible();

    // Navigate to reset page (simulate email link)
    await page.goto('http://localhost:3000/reset-password?token=test-token');
    await expect(page.locator('text=Reset Password')).toBeVisible();

    // Fill new password
    await page.fill('input[name="password"]', 'newpassword');
    await page.fill('input[name="confirmPassword"]', 'newpassword');
    await page.click('button:has-text("Reset Password")');

    // Verify success and redirect to login
    await expect(page).toHaveURL(/.*login/);
    await expect(page.locator('text=Password reset successfully')).toBeVisible();
  });

  test('registration flow', async ({ page }) => {
    // Navigate to registration page
    await page.click('text=Register');
    await expect(page).toHaveURL(/.*register/);

    // Fill registration form
    await page.fill('input[name="username"]', 'newuser');
    await page.fill('input[name="email"]', 'newuser@example.com');
    await page.fill('input[name="password"]', 'newpassword');
    await page.fill('input[name="confirmPassword"]', 'newpassword');
    await page.click('button:has-text("Register")');

    // Verify successful registration
    await expect(page).toHaveURL(/.*dashboard/);
    await expect(page.locator('text=Welcome newuser')).toBeVisible();
  });
}); 