import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const projectCommand = new Command('project')
  .description('Project management commands')
  .addHelpText('after', `
Examples:
  nest-cli project list
  nest-cli project get <id>
  nest-cli project create <name> <type>
  nest-cli project update <id> <data>
  nest-cli project delete <id>
  nest-cli project workflows <id>
  nest-cli project status <id>
  nest-cli project stats <id>
  nest-cli project types
  nest-cli project preview <type>
  `);

// List projects
projectCommand
  .command('list')
  .description('List all projects')
  .action(async () => {
    try {
      output.printProgress('Fetching projects');
      const response = await apiService.getProjects();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list projects: ${error.message}`);
    }
  });

// Get project
projectCommand
  .command('get')
  .description('Get specific project')
  .argument('<id>', 'Project ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching project ${id}`);
      const response = await apiService.getProject(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project: ${error.message}`);
    }
  });

// Create project
projectCommand
  .command('create')
  .description('Create new project')
  .argument('<name>', 'Project name')
  .argument('<type>', 'Project type')
  .option('-d, --description <description>', 'Project description')
  .option('-c, --config <config>', 'Project configuration (JSON)')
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

      const projectData = {
        name,
        type,
        description: options.description || '',
        config
      };

      output.printProgress('Creating project');
      const response = await apiService.createProject(projectData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create project: ${error.message}`);
    }
  });

// Update project
projectCommand
  .command('update')
  .description('Update project')
  .argument('<id>', 'Project ID')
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
            message: 'Project name:'
          },
          {
            type: 'input',
            name: 'description',
            message: 'Project description:'
          },
          {
            type: 'input',
            name: 'config',
            message: 'Project configuration (JSON):',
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

      output.printProgress(`Updating project ${id}`);
      const response = await apiService.updateProject(id, updateData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to update project: ${error.message}`);
    }
  });

// Delete project
projectCommand
  .command('delete')
  .description('Delete project')
  .argument('<id>', 'Project ID')
  .option('-f, --force', 'Force deletion without confirmation')
  .action(async (id: string, options: any) => {
    try {
      if (!options.force) {
        const answers = await inquirer.prompt([
          {
            type: 'confirm',
            name: 'confirm',
            message: `Are you sure you want to delete project ${id}?`,
            default: false
          }
        ]);

        if (!answers.confirm) {
          output.info('Deletion cancelled');
          return;
        }
      }

      output.printProgress(`Deleting project ${id}`);
      const response = await apiService.deleteProject(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to delete project: ${error.message}`);
    }
  });

// Get project workflows
projectCommand
  .command('workflows')
  .description('Get project workflows')
  .argument('<id>', 'Project ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching workflows for project ${id}`);
      const response = await apiService.getProjectWorkflows(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project workflows: ${error.message}`);
    }
  });

// Get project status
projectCommand
  .command('status')
  .description('Get project status')
  .argument('<id>', 'Project ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Getting status for project ${id}`);
      const response = await apiService.getProjectStatus(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project status: ${error.message}`);
    }
  });

// Get project stats
projectCommand
  .command('stats')
  .description('Get project statistics')
  .argument('<id>', 'Project ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Getting statistics for project ${id}`);
      const response = await apiService.getProjectStats(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project statistics: ${error.message}`);
    }
  });

// Get project types
projectCommand
  .command('types')
  .description('Get available project types')
  .action(async () => {
    try {
      output.printProgress('Fetching project types');
      const response = await apiService.getProjectTypes();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project types: ${error.message}`);
    }
  });

// Get project preview
projectCommand
  .command('preview')
  .description('Get project preview')
  .argument('<type>', 'Project type')
  .action(async (type: string) => {
    try {
      output.printProgress(`Getting preview for project type ${type}`);
      const response = await apiService.getProjectPreview(type);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project preview: ${error.message}`);
    }
  });

program.addCommand(projectCommand); 