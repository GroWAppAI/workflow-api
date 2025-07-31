import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const roleCommand = new Command('role')
  .description('Role management commands')
  .addHelpText('after', `
Examples:
  nest-cli role list
  nest-cli role get <id>
  nest-cli role create <name> <description> <permissions>
  nest-cli role update <id> <data>
  nest-cli role delete <id>
  nest-cli role active
  nest-cli role assign <id> <workflow-id>
  `);

// List roles
roleCommand
  .command('list')
  .description('List all roles')
  .action(async () => {
    try {
      output.printProgress('Fetching roles');
      const response = await apiService.getRoles();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list roles: ${error.message}`);
    }
  });

// Get role
roleCommand
  .command('get')
  .description('Get specific role')
  .argument('<id>', 'Role ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching role ${id}`);
      const response = await apiService.getRole(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get role: ${error.message}`);
    }
  });

// Create role
roleCommand
  .command('create')
  .description('Create new role')
  .argument('<name>', 'Role name')
  .argument('<description>', 'Role description')
  .argument('<permissions>', 'Role permissions (JSON)')
  .action(async (name: string, description: string, permissions: string) => {
    try {
      let permissionsObj = {};
      try {
        permissionsObj = JSON.parse(permissions);
      } catch (e) {
        output.error('Invalid JSON permissions');
        return;
      }

      const roleData = {
        name,
        description,
        permissions: permissionsObj
      };

      output.printProgress('Creating role');
      const response = await apiService.createRole(roleData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create role: ${error.message}`);
    }
  });

// Update role
roleCommand
  .command('update')
  .description('Update role')
  .argument('<id>', 'Role ID')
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
            message: 'Role name:'
          },
          {
            type: 'input',
            name: 'description',
            message: 'Role description:'
          },
          {
            type: 'input',
            name: 'permissions',
            message: 'Role permissions (JSON):',
            default: '{}'
          }
        ]);

        try {
          updateData = {
            name: answers.name,
            description: answers.description,
            permissions: JSON.parse(answers.permissions)
          };
        } catch (e) {
          output.error('Invalid JSON permissions');
          return;
        }
      }

      output.printProgress(`Updating role ${id}`);
      const response = await apiService.updateRole(id, updateData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to update role: ${error.message}`);
    }
  });

// Delete role
roleCommand
  .command('delete')
  .description('Delete role')
  .argument('<id>', 'Role ID')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (id: string, options: any) => {
    try {
      if (!options.force) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: `Are you sure you want to delete role ${id}?`,
            default: false
          }
        ]);

        if (!answers.confirm) {
          output.info('Deletion cancelled');
          return;
        }
      }

      output.printProgress(`Deleting role ${id}`);
      const response = await apiService.deleteRole(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to delete role: ${error.message}`);
    }
  });

// List active roles
roleCommand
  .command('active')
  .description('List active roles')
  .action(async () => {
    try {
      output.printProgress('Fetching active roles');
      const response = await apiService.getActiveRoles();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get active roles: ${error.message}`);
    }
  });

// Assign role to workflow
roleCommand
  .command('assign')
  .description('Assign role to workflow')
  .argument('<id>', 'Role ID')
  .argument('<workflow-id>', 'Workflow ID')
  .action(async (id: string, workflowId: string) => {
    try {
      output.printProgress(`Assigning role ${id} to workflow ${workflowId}`);
      const response = await apiService.assignRole(id, workflowId);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to assign role: ${error.message}`);
    }
  });

program.addCommand(roleCommand); 