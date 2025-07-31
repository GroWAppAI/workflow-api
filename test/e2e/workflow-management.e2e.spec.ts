import { test, expect } from '@playwright/test';

test.describe('Workflow Management E2E', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application and login
    await page.goto('http://localhost:3000');
    await page.click('text=Login');
    await page.fill('input[name="username"]', 'testuser');
    await page.fill('input[name="password"]', 'password');
    await page.click('button[type="submit"]');
    
    // Wait for login to complete
    await expect(page).toHaveURL(/.*dashboard/);
  });

  test('complete workflow lifecycle - create, edit, execute, delete', async ({ page }) => {
    // Navigate to workflows page
    await page.click('text=Workflows');
    await expect(page).toHaveURL(/.*workflows/);

    // Create new workflow
    await page.click('button:has-text("Create Workflow")');
    await expect(page).toHaveURL(/.*workflows\/new/);

    // Fill workflow details
    await page.fill('input[name="name"]', 'E2E Test Workflow');
    await page.fill('textarea[name="description"]', 'A comprehensive test workflow for E2E testing');

    // Add first step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Data Collection');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "collect_data", "source": "api"}');
    await page.click('button:has-text("Save Step")');

    // Add second step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Data Validation');
    await page.selectOption('select[name="stepType"]', 'condition');
    await page.fill('input[name="stepConfig"]', '{"condition": "data.valid", "operator": "equals", "value": true}');
    await page.click('button:has-text("Save Step")');

    // Add third step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Data Processing');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "process_data", "transform": "json_to_csv"}');
    await page.click('button:has-text("Save Step")');

    // Save workflow
    await page.click('button:has-text("Save Workflow")');

    // Verify workflow was created
    await expect(page).toHaveURL(/.*workflows/);
    await expect(page.locator('text=E2E Test Workflow')).toBeVisible();

    // Edit the workflow
    await page.click('text=E2E Test Workflow');
    await page.click('button:has-text("Edit")');
    await expect(page).toHaveURL(/.*workflows\/.*\/edit/);

    // Modify workflow
    await page.fill('input[name="name"]', 'Updated E2E Test Workflow');
    await page.fill('textarea[name="description"]', 'Updated description for E2E testing');
    await page.click('button:has-text("Save Changes")');

    // Verify changes were saved
    await expect(page).toHaveURL(/.*workflows/);
    await expect(page.locator('text=Updated E2E Test Workflow')).toBeVisible();

    // Execute the workflow
    await page.click('text=Updated E2E Test Workflow');
    await page.click('button:has-text("Execute")');

    // Fill execution parameters
    await page.fill('input[name="inputData"]', '{"test": "data"}');
    await page.fill('input[name="parameters"]', '{"timeout": 30}');
    await page.click('button:has-text("Start Execution")');

    // Wait for execution to start
    await expect(page.locator('text=Executing')).toBeVisible();

    // Monitor execution progress
    await expect(page.locator('text=Step 1: Data Collection')).toBeVisible();
    await expect(page.locator('text=Step 2: Data Validation')).toBeVisible();
    await expect(page.locator('text=Step 3: Data Processing')).toBeVisible();

    // Wait for completion
    await expect(page.locator('text=Completed')).toBeVisible({ timeout: 30000 });

    // View execution results
    await page.click('button:has-text("View Results")');
    await expect(page.locator('text=Execution Results')).toBeVisible();
    await expect(page.locator('text=Success')).toBeVisible();

    // Delete the workflow
    await page.goBack();
    await page.click('button:has-text("Delete")');
    await page.click('button:has-text("Confirm Delete")');

    // Verify workflow was deleted
    await expect(page.locator('text=Updated E2E Test Workflow')).not.toBeVisible();
  });

  test('workflow template creation and usage', async ({ page }) => {
    // Navigate to templates page
    await page.click('text=Templates');
    await expect(page).toHaveURL(/.*templates/);

    // Create a new template
    await page.click('button:has-text("Create Template")');
    await page.fill('input[name="name"]', 'Data Processing Template');
    await page.fill('textarea[name="description"]', 'A reusable template for data processing workflows');

    // Add template steps
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Input Validation');
    await page.selectOption('select[name="stepType"]', 'condition');
    await page.fill('input[name="stepConfig"]', '{"condition": "input.valid"}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Data Transform');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "transform", "format": "json"}');
    await page.click('button:has-text("Save Step")');

    // Save template
    await page.click('button:has-text("Save Template")');

    // Verify template was created
    await expect(page.locator('text=Data Processing Template')).toBeVisible();

    // Use template to create workflow
    await page.click('text=Data Processing Template');
    await page.click('button:has-text("Use Template")');

    // Fill workflow details
    await page.fill('input[name="name"]', 'Workflow from Template');
    await page.fill('textarea[name="description"]', 'A workflow created from template');
    await page.click('button:has-text("Create Workflow")');

    // Verify workflow was created from template
    await expect(page).toHaveURL(/.*workflows/);
    await expect(page.locator('text=Workflow from Template')).toBeVisible();
  });

  test('workflow versioning and rollback', async ({ page }) => {
    // Navigate to workflows
    await page.click('text=Workflows');

    // Create initial workflow
    await page.click('button:has-text("Create Workflow")');
    await page.fill('input[name="name"]', 'Versioned Workflow');
    await page.fill('textarea[name="description"]', 'A workflow for testing versioning');

    // Add initial step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Initial Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "initial"}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Save Workflow")');

    // Create version 1
    await page.click('text=Versioned Workflow');
    await page.click('button:has-text("Create Version")');
    await page.fill('input[name="versionName"]', 'v1.0.0');
    await page.fill('textarea[name="versionNotes"]', 'Initial version');
    await page.click('button:has-text("Create Version")');

    // Edit workflow for version 2
    await page.click('button:has-text("Edit")');
    await page.fill('input[name="name"]', 'Versioned Workflow v2');
    
    // Add new step
    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'New Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "new"}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Save Changes")');

    // Create version 2
    await page.click('button:has-text("Create Version")');
    await page.fill('input[name="versionName"]', 'v2.0.0');
    await page.fill('textarea[name="versionNotes"]', 'Added new step');
    await page.click('button:has-text("Create Version")');

    // View version history
    await page.click('button:has-text("Version History")');
    await expect(page.locator('text=v1.0.0')).toBeVisible();
    await expect(page.locator('text=v2.0.0')).toBeVisible();

    // Rollback to version 1
    await page.click('text=v1.0.0');
    await page.click('button:has-text("Rollback to This Version")');
    await page.click('button:has-text("Confirm Rollback")');

    // Verify rollback
    await expect(page.locator('text=Versioned Workflow')).toBeVisible();
    await expect(page.locator('text=New Step')).not.toBeVisible();
  });

  test('workflow collaboration and sharing', async ({ page }) => {
    // Navigate to workflows
    await page.click('text=Workflows');

    // Create a workflow
    await page.click('button:has-text("Create Workflow")');
    await page.fill('input[name="name"]', 'Shared Workflow');
    await page.fill('textarea[name="description"]', 'A workflow for testing sharing');

    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Shared Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "shared"}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Save Workflow")');

    // Share workflow
    await page.click('text=Shared Workflow');
    await page.click('button:has-text("Share")');
    await page.fill('input[name="email"]', 'collaborator@example.com');
    await page.selectOption('select[name="permission"]', 'edit');
    await page.click('button:has-text("Send Invitation")');

    // Verify sharing
    await expect(page.locator('text=Invitation sent')).toBeVisible();

    // View shared workflows
    await page.click('text=Shared with Me');
    await expect(page.locator('text=Shared Workflow')).toBeVisible();
  });

  test('workflow monitoring and analytics', async ({ page }) => {
    // Navigate to workflows
    await page.click('text=Workflows');

    // Create and execute a workflow multiple times
    for (let i = 1; i <= 3; i++) {
      await page.click('button:has-text("Create Workflow")');
      await page.fill('input[name="name"]', `Test Workflow ${i}`);
      await page.fill('textarea[name="description"]', `Test workflow ${i}`);

      await page.click('button:has-text("Add Step")');
      await page.fill('input[name="stepName"]', `Step ${i}`);
      await page.selectOption('select[name="stepType"]', 'action');
      await page.fill('input[name="stepConfig"]', `{"action": "test_${i}"}`);
      await page.click('button:has-text("Save Step")');

      await page.click('button:has-text("Save Workflow")');

      // Execute workflow
      await page.click(`text=Test Workflow ${i}`);
      await page.click('button:has-text("Execute")');
      await page.click('button:has-text("Start Execution")');
      await expect(page.locator('text=Completed')).toBeVisible({ timeout: 30000 });
    }

    // Navigate to analytics
    await page.click('text=Analytics');
    await expect(page).toHaveURL(/.*analytics/);

    // Check execution metrics
    await expect(page.locator('text=Total Executions')).toBeVisible();
    await expect(page.locator('text=Success Rate')).toBeVisible();
    await expect(page.locator('text=Average Execution Time')).toBeVisible();

    // View execution history
    await page.click('text=Execution History');
    await expect(page.locator('text=Test Workflow 1')).toBeVisible();
    await expect(page.locator('text=Test Workflow 2')).toBeVisible();
    await expect(page.locator('text=Test Workflow 3')).toBeVisible();
  });

  test('workflow error handling and recovery', async ({ page }) => {
    // Navigate to workflows
    await page.click('text=Workflows');

    // Create a workflow with potential error
    await page.click('button:has-text("Create Workflow")');
    await page.fill('input[name="name"]', 'Error Test Workflow');
    await page.fill('textarea[name="description"]', 'A workflow to test error handling');

    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Error Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "error_test", "shouldFail": true}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Save Workflow")');

    // Execute workflow that will fail
    await page.click('text=Error Test Workflow');
    await page.click('button:has-text("Execute")');
    await page.click('button:has-text("Start Execution")');

    // Wait for error
    await expect(page.locator('text=Failed')).toBeVisible({ timeout: 30000 });

    // View error details
    await page.click('button:has-text("View Error Details")');
    await expect(page.locator('text=Error Details')).toBeVisible();
    await expect(page.locator('text=Step failed')).toBeVisible();

    // Retry execution
    await page.click('button:has-text("Retry")');
    await expect(page.locator('text=Executing')).toBeVisible();
  });

  test('workflow scheduling and automation', async ({ page }) => {
    // Navigate to workflows
    await page.click('text=Workflows');

    // Create a workflow
    await page.click('button:has-text("Create Workflow")');
    await page.fill('input[name="name"]', 'Scheduled Workflow');
    await page.fill('textarea[name="description"]', 'A workflow for testing scheduling');

    await page.click('button:has-text("Add Step")');
    await page.fill('input[name="stepName"]', 'Scheduled Step');
    await page.selectOption('select[name="stepType"]', 'action');
    await page.fill('input[name="stepConfig"]', '{"action": "scheduled"}');
    await page.click('button:has-text("Save Step")');

    await page.click('button:has-text("Save Workflow")');

    // Schedule the workflow
    await page.click('text=Scheduled Workflow');
    await page.click('button:has-text("Schedule")');
    await page.selectOption('select[name="scheduleType"]', 'daily');
    await page.fill('input[name="scheduleTime"]', '09:00');
    await page.click('button:has-text("Save Schedule")');

    // Verify schedule was created
    await expect(page.locator('text=Schedule saved')).toBeVisible();

    // View scheduled workflows
    await page.click('text=Scheduled');
    await expect(page.locator('text=Scheduled Workflow')).toBeVisible();
  });
}); 