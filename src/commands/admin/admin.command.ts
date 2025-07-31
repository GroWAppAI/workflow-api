import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const adminCommand = new Command('admin')
  .description('Admin operations commands')
  .addHelpText('after', `
Examples:
  nest-cli admin policies list
  nest-cli admin policies get <id>
  nest-cli admin policies create <data>
  nest-cli admin policies update <id> <data>
  nest-cli admin policies delete <id>
  nest-cli admin templates roles
  nest-cli admin stats organization
  `);

// Admin policies
adminCommand
  .command('policies')
  .description('Admin policy management')
  .argument('[action]', 'Action (list|get|create|update|delete)', 'list')
  .argument('[id]', 'Policy ID')
  .argument('[data]', 'Policy data (JSON)')
  .action(async (action: string, id?: string, data?: string) => {
    try {
      switch (action) {
        case 'list':
          output.printProgress('Fetching admin policies');
          const listResponse = await apiService.getAdminPolicies();
          output.clearProgress();
          output.printResponse(listResponse);
          break;

        case 'get':
          if (!id) {
            output.error('Policy ID is required');
            return;
          }
          output.printProgress(`Fetching admin policy ${id}`);
          const getResponse = await apiService.getAdminPolicy(id);
          output.clearProgress();
          output.printResponse(getResponse);
          break;

        case 'create':
          let createData = {};
          if (data) {
            try {
              createData = JSON.parse(data);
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
              createData = {
                name: answers.name,
                description: answers.description,
                config: JSON.parse(answers.config)
              };
            } catch (e) {
              output.error('Invalid JSON configuration');
              return;
            }
          }

          output.printProgress('Creating admin policy');
          const createResponse = await apiService.createAdminPolicy(createData);
          output.clearProgress();
          output.printResponse(createResponse);
          break;

        case 'update':
          if (!id) {
            output.error('Policy ID is required');
            return;
          }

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

          output.printProgress(`Updating admin policy ${id}`);
          const updateResponse = await apiService.updateAdminPolicy(id, updateData);
          output.clearProgress();
          output.printResponse(updateResponse);
          break;

        case 'delete':
          if (!id) {
            output.error('Policy ID is required');
            return;
          }

          const deleteAnswers = await inquirer.prompt([
            {
              type: 'confirm',
              name: 'confirm',
              message: `Are you sure you want to delete admin policy ${id}?`,
              default: false
            }
          ]);

          if (!deleteAnswers.confirm) {
            output.info('Deletion cancelled');
            return;
          }

          output.printProgress(`Deleting admin policy ${id}`);
          const deleteResponse = await apiService.deleteAdminPolicy(id);
          output.clearProgress();
          output.printResponse(deleteResponse);
          break;

        default:
          output.error(`Unknown action: ${action}`);
          output.info('Available actions: list, get, create, update, delete');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to manage admin policies: ${error.message}`);
    }
  });

// Get role templates
adminCommand
  .command('templates')
  .description('Get role templates')
  .argument('[type]', 'Template type (roles)', 'roles')
  .action(async (type: string) => {
    try {
      switch (type) {
        case 'roles':
          output.printProgress('Fetching role templates');
          const response = await apiService.getRoleTemplates();
          output.clearProgress();
          output.printResponse(response);
          break;
        default:
          output.error(`Unknown template type: ${type}`);
          output.info('Available types: roles');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get templates: ${error.message}`);
    }
  });

// Get organization stats
adminCommand
  .command('stats')
  .description('Get organization statistics')
  .argument('[type]', 'Stats type (organization)', 'organization')
  .action(async (type: string) => {
    try {
      switch (type) {
        case 'organization':
          output.printProgress('Fetching organization statistics');
          const response = await apiService.getOrganizationStats();
          output.clearProgress();
          output.printResponse(response);
          break;
        default:
          output.error(`Unknown stats type: ${type}`);
          output.info('Available types: organization');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get stats: ${error.message}`);
    }
  });

program.addCommand(adminCommand); 