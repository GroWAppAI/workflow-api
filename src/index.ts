#!/usr/bin/env node

import { Command } from 'commander';
import { ConfigService } from './services/config.service';
import { ApiService } from './services/api.service';
import { OutputUtil } from './utils/output.util';

const program = new Command();
const configService = new ConfigService();
const apiService = new ApiService(configService);
const output = new OutputUtil(configService);

// Set up the CLI
program
  .name('nest-cli')
  .description('CLI tool for interacting with NestJS API endpoints')
  .version('1.0.0');

// Global options
program
  .option('-t, --token <token>', 'JWT token for authentication')
  .option('-o, --output <format>', 'Output format (json|table|csv)', 'table')
  .option('-v, --verbose', 'Enable verbose output')
  .option('-q, --quiet', 'Suppress output except errors');

// Global option handler
program.hook('preAction', (thisCommand) => {
  const options = thisCommand.opts();
  
  // Set token if provided
  if (options.token) {
    configService.setToken(options.token);
  }
  
  // Set output format if provided
  if (options.output) {
    configService.setOutputFormat(options.output as 'json' | 'table' | 'csv');
  }
  
  // Set debug mode
  if (options.verbose) {
    process.env.DEBUG = 'true';
  }
});

// Default command - show help
program.action(() => {
  output.printBanner();
  program.help();
});

// Import commands after program is created
import './commands/auth/auth.command';
import './commands/health/health.command';
import './commands/config/config.command';
import './commands/workflow/workflow.command';
import './commands/project/project.command';
import './commands/policy/policy.command';
import './commands/role/role.command';
import './commands/device-type/device-type.command';
import './commands/approval/approval.command';
import './commands/monitoring/monitoring.command';
import './commands/admin/admin.command';

// Parse command line arguments
program.parse(process.argv);

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  output.error(`Unhandled Rejection at: ${promise}, reason: ${reason}`);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  output.error(`Uncaught Exception: ${error.message}`);
  process.exit(1);
});

export { program, configService, apiService, output }; 