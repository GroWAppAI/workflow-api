import { Command } from 'commander';
import { program, apiService, output } from '../../index';

const monitoringCommand = new Command('monitoring')
  .description('Monitoring and dashboard commands')
  .addHelpText('after', `
Examples:
  nest-cli monitoring dashboard
  nest-cli monitoring health
  nest-cli monitoring performance
  nest-cli monitoring activity
  nest-cli monitoring alerts
  nest-cli monitoring alert acknowledge <id>
  `);

// Get dashboard
monitoringCommand
  .command('dashboard')
  .description('Get dashboard metrics')
  .action(async () => {
    try {
      output.printProgress('Fetching dashboard metrics');
      const response = await apiService.getDashboard();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get dashboard: ${error.message}`);
    }
  });

// Get health
monitoringCommand
  .command('health')
  .description('Get system health')
  .action(async () => {
    try {
      output.printProgress('Fetching system health');
      const response = await apiService.getHealth();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get health: ${error.message}`);
    }
  });

// Get performance
monitoringCommand
  .command('performance')
  .description('Get performance metrics')
  .action(async () => {
    try {
      output.printProgress('Fetching performance metrics');
      const response = await apiService.getPerformance();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get performance: ${error.message}`);
    }
  });

// Get activity
monitoringCommand
  .command('activity')
  .description('Get activity logs')
  .action(async () => {
    try {
      output.printProgress('Fetching activity logs');
      const response = await apiService.getActivity();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get activity: ${error.message}`);
    }
  });

// Get alerts
monitoringCommand
  .command('alerts')
  .description('List alerts')
  .action(async () => {
    try {
      output.printProgress('Fetching alerts');
      const response = await apiService.getAlerts();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get alerts: ${error.message}`);
    }
  });

// Acknowledge alert
monitoringCommand
  .command('alert')
  .description('Alert management')
  .argument('[action]', 'Action (acknowledge)', 'acknowledge')
  .argument('[id]', 'Alert ID')
  .action(async (action: string, id?: string) => {
    try {
      switch (action) {
        case 'acknowledge':
          if (!id) {
            output.error('Alert ID is required');
            return;
          }
          output.printProgress(`Acknowledging alert ${id}`);
          const response = await apiService.acknowledgeAlert(id);
          output.clearProgress();
          output.printResponse(response);
          break;
        default:
          output.error(`Unknown action: ${action}`);
          output.info('Available actions: acknowledge');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to manage alert: ${error.message}`);
    }
  });

program.addCommand(monitoringCommand); 