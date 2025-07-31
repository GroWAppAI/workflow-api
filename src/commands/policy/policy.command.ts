import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const policyCommand = new Command('policy')
  .description('Policy management commands')
  .addHelpText('after', `
Examples:
  nest-cli policy list
  nest-cli policy get <id>
  nest-cli policy create <name> <type>
  nest-cli policy update <id> <data>
  nest-cli policy delete <id>
  nest-cli policy templates list
  `);

// List policies
policyCommand
  .command('list')
  .description('List all policies')
  .action(async () => {
    try {
      output.printProgress('Fetching policies');
      const response = await apiService.getPolicies();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list policies: ${error.message}`);
    }
  });

// Get policy
policyCommand
  .command('get')
  .description('Get specific policy')
  .argument('<id>', 'Policy ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching policy ${id}`);
      const response = await apiService.getPolicy(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get policy: ${error.message}`);
    }
  });

// Create policy
policyCommand
  .command('create')
  .description('Create new policy')
  .argument('<name>', 'Policy name')
  .argument('<type>', 'Policy type')
  .option('-d, --description <description>', 'Policy description')
  .option('-c, --config <config>', 'Policy configuration (JSON)')
  .action(async (name: string, type: string, options: any) => {
    try {
      let config = {};
      if (options.config) {
        try {
          config = JSON.parse(options.config);
        } catch (e) {
          output.error('Invalid JSON configuration');
          return;
        }
      }

      const policyData = {
        name,
        type,
        description: options.description || '',
        config
      };

      output.printProgress('Creating policy');
      const response = await apiService.createPolicy(policyData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create policy: ${error.message}`);
    }
  });

// Update policy
policyCommand
  .command('update')
  .description('Update policy')
  .argument('<id>', 'Policy ID')
  .argument('[data]', 'Update data (JSON)')
  .action(async (id: string, data?: string) => {
    try {
      let updateData = {};
      if (data) {
        try {
          updateData = JSON.parse(data);
        } catch (e) {
          output.error('Invalid JSON data');
          return;
        }
      } else {
        // Interactive mode
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'name',
            message: 'Policy name:'
          },
          {
            type: 'input',
            name: 'description',
            message: 'Policy description:'
          },
          {
            type: 'input',
            name: 'config',
            message: 'Policy configuration (JSON):',
            default: '{}'
          }
        ]);

        try {
          updateData = {
            name: answers.name,
            description: answers.description,
            config: JSON.parse(answers.config)
          };
        } catch (e) {
          output.error('Invalid JSON configuration');
          return;
        }
      }

      output.printProgress(`Updating policy ${id}`);
      const response = await apiService.updatePolicy(id, updateData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to update policy: ${error.message}`);
    }
  });

// Delete policy
policyCommand
  .command('delete')
  .description('Delete policy')
  .argument('<id>', 'Policy ID')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (id: string, options: any) => {
    try {
      if (!options.force) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: `Are you sure you want to delete policy ${id}?`,
            default: false
          }
        ]);

        if (!answers.confirm) {
          output.info('Deletion cancelled');
          return;
        }
      }

      output.printProgress(`Deleting policy ${id}`);
      const response = await apiService.deletePolicy(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to delete policy: ${error.message}`);
    }
  });

// List policy templates
policyCommand
  .command('templates')
  .description('List policy templates')
  .argument('[action]', 'Action (list)', 'list')
  .action(async (action: string) => {
    try {
      switch (action) {
        case 'list':
          output.printProgress('Fetching policy templates');
          const response = await apiService.getPolicyTemplates();
          output.clearProgress();
          output.printResponse(response);
          break;
        default:
          output.error(`Unknown action: ${action}`);
          output.info('Available actions: list');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get policy templates: ${error.message}`);
    }
  });

program.addCommand(policyCommand); 