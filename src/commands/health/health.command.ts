import { Command } from 'commander';
import { program, apiService, output } from '../../index';

const healthCommand = new Command('health')
  .description('Health check and status commands')
  .addHelpText('after', `
Examples:
  nest-cli health
  nest-cli health status
  nest-cli health check
  `);

// Main health command
healthCommand
  .description('Check API health and status')
  .action(async () => {
    try {
      output.printProgress('Checking API health');
      const response = await apiService.healthCheck();
      output.clearProgress();

      if (response.status === 200) {
        output.success('API is healthy');
        output.print(response.data);
      } else {
        output.printError(response);
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Health check failed: ${error.message}`);
    }
  });

// Status command
healthCommand
  .command('status')
  .description('Get detailed system status')
  .action(async () => {
    try {
      output.printProgress('Getting system status');
      const response = await apiService.getSystemStatus();
      output.clearProgress();

      if (response.status === 200) {
        output.success('System status retrieved');
        output.print(response.data);
      } else {
        output.printError(response);
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Status check failed: ${error.message}`);
    }
  });

// Check command
healthCommand
  .command('check')
  .description('Perform comprehensive health check')
  .action(async () => {
    try {
      output.info('Performing comprehensive health check...\n');

      // Check basic health
      output.printProgress('Checking basic health');
      const healthResponse = await apiService.healthCheck();
      output.clearProgress();

      if (healthResponse.status === 200) {
        output.success('✓ Basic health check passed');
      } else {
        output.error('✗ Basic health check failed');
      }

      // Check monitoring health
      output.printProgress('Checking monitoring health');
      const monitoringResponse = await apiService.getHealth();
      output.clearProgress();

      if (monitoringResponse.status === 200) {
        output.success('✓ Monitoring health check passed');
      } else {
        output.error('✗ Monitoring health check failed');
      }

      // Check webhook health
      output.printProgress('Checking webhook health');
      const webhookResponse = await apiService.getWebhookHealth();
      output.clearProgress();

      if (webhookResponse.status === 200) {
        output.success('✓ Webhook health check passed');
      } else {
        output.error('✗ Webhook health check failed');
      }

      // Check project types (public endpoint)
      output.printProgress('Checking public endpoints');
      const projectTypesResponse = await apiService.getProjectTypes();
      output.clearProgress();

      if (projectTypesResponse.status === 200) {
        output.success('✓ Public endpoints accessible');
      } else {
        output.error('✗ Public endpoints not accessible');
      }

      output.info('\nHealth check completed');
    } catch (error: any) {
      output.clearProgress();
      output.error(`Health check failed: ${error.message}`);
    }
  });

program.addCommand(healthCommand); 