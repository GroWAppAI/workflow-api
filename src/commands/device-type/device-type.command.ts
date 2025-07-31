import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const deviceTypeCommand = new Command('device-type')
  .description('Device type management commands')
  .addHelpText('after', `
Examples:
  nest-cli device-type list
  nest-cli device-type get <id>
  nest-cli device-type create <id> <name>
  nest-cli device-type update <id> <data>
  nest-cli device-type delete <id>
  nest-cli device-type sync
  nest-cli device-type policies <id>
  `);

// List device types
deviceTypeCommand
  .command('list')
  .description('List all device types')
  .action(async () => {
    try {
      output.printProgress('Fetching device types');
      const response = await apiService.getDeviceTypes();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list device types: ${error.message}`);
    }
  });

// Get device type
deviceTypeCommand
  .command('get')
  .description('Get specific device type')
  .argument('<id>', 'Device Type ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching device type ${id}`);
      const response = await apiService.getDeviceType(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get device type: ${error.message}`);
    }
  });

// Create device type
deviceTypeCommand
  .command('create')
  .description('Create new device type')
  .argument('<id>', 'Device Type ID')
  .argument('<name>', 'Device Type name')
  .option('-d, --description <description>', 'Device type description')
  .option('-c, --config <config>', 'Device type configuration (JSON)')
  .action(async (id: string, name: string, options: any) => {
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

      const deviceTypeData = {
        id,
        name,
        description: options.description || '',
        config
      };

      output.printProgress('Creating device type');
      const response = await apiService.createDeviceType(deviceTypeData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create device type: ${error.message}`);
    }
  });

// Update device type
deviceTypeCommand
  .command('update')
  .description('Update device type')
  .argument('<id>', 'Device Type ID')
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
            message: 'Device type name:'
          },
          {
            type: 'input',
            name: 'description',
            message: 'Device type description:'
          },
          {
            type: 'input',
            name: 'config',
            message: 'Device type configuration (JSON):',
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

      output.printProgress(`Updating device type ${id}`);
      const response = await apiService.updateDeviceType(id, updateData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to update device type: ${error.message}`);
    }
  });

// Delete device type
deviceTypeCommand
  .command('delete')
  .description('Delete device type')
  .argument('<id>', 'Device Type ID')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (id: string, options: any) => {
    try {
      if (!options.force) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: `Are you sure you want to delete device type ${id}?`,
            default: false
          }
        ]);

        if (!answers.confirm) {
          output.info('Deletion cancelled');
          return;
        }
      }

      output.printProgress(`Deleting device type ${id}`);
      const response = await apiService.deleteDeviceType(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to delete device type: ${error.message}`);
    }
  });

// Sync device types
deviceTypeCommand
  .command('sync')
  .description('Sync device types from GetApp API')
  .action(async () => {
    try {
      output.printProgress('Syncing device types from GetApp API');
      const response = await apiService.syncDeviceTypes();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to sync device types: ${error.message}`);
    }
  });

// Get device type policies
deviceTypeCommand
  .command('policies')
  .description('Get device type policies')
  .argument('<id>', 'Device Type ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching policies for device type ${id}`);
      const response = await apiService.getDeviceTypePolicies(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get device type policies: ${error.message}`);
    }
  });

program.addCommand(deviceTypeCommand); 