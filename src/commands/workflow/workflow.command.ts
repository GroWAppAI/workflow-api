import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const workflowCommand = new Command('workflow')
  .description('Workflow management commands')
  .addHelpText('after', `
Examples:
  nest-cli workflow list
  nest-cli workflow get <id>
  nest-cli workflow create <name> <type>
  nest-cli workflow update <id> <data>
  nest-cli workflow delete <id>
  nest-cli workflow execute <id>
  nest-cli workflow status <id>
  `);

// List workflows
workflowCommand
  .command('list')
  .description('List all workflows')
  .action(async () => {
    try {
      output.printProgress('Fetching workflows');
      const response = await apiService.getWorkflows();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list workflows: ${error.message}`);
    }
  });

// Get workflow
workflowCommand
  .command('get')
  .description('Get specific workflow')
  .argument('<id>', 'Workflow ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching workflow ${id}`);
      const response = await apiService.getWorkflow(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get workflow: ${error.message}`);
    }
  });

// Create workflow
workflowCommand
  .command('create')
  .description('Create new workflow')
  .argument('<name>', 'Workflow name')
  .argument('<type>', 'Workflow type')
  .option('-d, --description <description>', 'Workflow description')
  .option('-c, --config <config>', 'Workflow configuration (JSON)')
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

      const workflowData = {
        name,
        type,
        description: options.description || '',
        config
      };

      output.printProgress('Creating workflow');
      const response = await apiService.createWorkflow(workflowData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create workflow: ${error.message}`);
    }
  });

// Update workflow
workflowCommand
  .command('update')
  .description('Update workflow')
  .argument('<id>', 'Workflow ID')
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
            message: 'Workflow name:'
          },
          {
            type: 'input',
            name: 'description',
            message: 'Workflow description:'
          },
          {
            type: 'input',
            name: 'config',
            message: 'Workflow configuration (JSON):',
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

      output.printProgress(`Updating workflow ${id}`);
      const response = await apiService.updateWorkflow(id, updateData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to update workflow: ${error.message}`);
    }
  });

// Delete workflow
workflowCommand
  .command('delete')
  .description('Delete workflow')
  .argument('<id>', 'Workflow ID')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (id: string, options: any) => {
    try {
      if (!options.force) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: `Are you sure you want to delete workflow ${id}?`,
            default: false
          }
        ]);

        if (!answers.confirm) {
          output.info('Deletion cancelled');
          return;
        }
      }

      output.printProgress(`Deleting workflow ${id}`);
      const response = await apiService.deleteWorkflow(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to delete workflow: ${error.message}`);
    }
  });

// Execute workflow
workflowCommand
  .command('execute')
  .description('Execute workflow')
  .argument('<id>', 'Workflow ID')
  .option('-p, --params <params>', 'Execution parameters (JSON)')
  .action(async (id: string, options: any) => {
    try {
      let params = {};
      if (options.params) {
        try {
          params = JSON.parse(options.params);
        } catch (e) {
          output.error('Invalid JSON parameters');
          return;
        }
      }

      output.printProgress(`Executing workflow ${id}`);
      const response = await apiService.executeWorkflow(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to execute workflow: ${error.message}`);
    }
  });

// Get workflow status
workflowCommand
  .command('status')
  .description('Get workflow status')
  .argument('<id>', 'Workflow ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Getting status for workflow ${id}`);
      const response = await apiService.getWorkflowStatus(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get workflow status: ${error.message}`);
    }
  });

program.addCommand(workflowCommand); 