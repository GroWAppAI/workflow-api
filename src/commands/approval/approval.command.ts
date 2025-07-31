import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output } from '../../index';

const approvalCommand = new Command('approval')
  .description('Version approval commands')
  .addHelpText('after', `
Examples:
  nest-cli approval pending
  nest-cli approval get <id>
  nest-cli approval create <project> <version>
  nest-cli approval approve <id> [comment]
  nest-cli approval reject <id> [reason]
  nest-cli approval cancel <id>
  nest-cli approval project <project-id>
  `);

// List pending approvals
approvalCommand
  .command('pending')
  .description('List pending approvals')
  .action(async () => {
    try {
      output.printProgress('Fetching pending approvals');
      const response = await apiService.getPendingApprovals();
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to list pending approvals: ${error.message}`);
    }
  });

// Get approval
approvalCommand
  .command('get')
  .description('Get specific approval')
  .argument('<id>', 'Approval ID')
  .action(async (id: string) => {
    try {
      output.printProgress(`Fetching approval ${id}`);
      const response = await apiService.getApproval(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get approval: ${error.message}`);
    }
  });

// Create approval
approvalCommand
  .command('create')
  .description('Create approval request')
  .argument('<project>', 'Project ID')
  .argument('<version>', 'Version')
  .option('-d, --description <description>', 'Approval description')
  .option('-r, --reviewers <reviewers>', 'Reviewers (JSON array)')
  .action(async (project: string, version: string, options: any) => {
    try {
      let reviewers = [];
      if (options.reviewers) {
        try {
          reviewers = JSON.parse(options.reviewers);
        } catch (e) {
          output.error('Invalid JSON reviewers');
          return;
        }
      }

      const approvalData = {
        projectId: project,
        version,
        description: options.description || '',
        reviewers
      };

      output.printProgress('Creating approval request');
      const response = await apiService.createApproval(approvalData);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to create approval: ${error.message}`);
    }
  });

// Approve version
approvalCommand
  .command('approve')
  .description('Approve version')
  .argument('<id>', 'Approval ID')
  .argument('[comment]', 'Approval comment')
  .action(async (id: string, comment?: string) => {
    try {
      let finalComment = comment;
      if (!finalComment) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'comment',
            message: 'Approval comment (optional):',
            default: ''
          }
        ]);
        finalComment = answers.comment;
      }

      output.printProgress(`Approving version ${id}`);
      const response = await apiService.approveVersion(id, finalComment);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to approve version: ${error.message}`);
    }
  });

// Reject version
approvalCommand
  .command('reject')
  .description('Reject version')
  .argument('<id>', 'Approval ID')
  .argument('[reason]', 'Rejection reason')
  .action(async (id: string, reason?: string) => {
    try {
      let finalReason = reason;
      if (!finalReason) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'reason',
            message: 'Rejection reason:',
            validate: (input) => input.length > 0 ? true : 'Reason is required'
          }
        ]);
        finalReason = answers.reason;
      }

      output.printProgress(`Rejecting version ${id}`);
      const response = await apiService.rejectVersion(id, finalReason);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to reject version: ${error.message}`);
    }
  });

// Cancel approval
approvalCommand
  .command('cancel')
  .description('Cancel approval')
  .argument('<id>', 'Approval ID')
  .action(async (id: string) => {
    try {
      const answers = await inquirer.prompt([
        {
          type: 'confirm',
          name: 'confirm',
          message: `Are you sure you want to cancel approval ${id}?`,
          default: false
        }
      ]);

      if (!answers.confirm) {
        output.info('Cancellation cancelled');
        return;
      }

      output.printProgress(`Cancelling approval ${id}`);
      const response = await apiService.cancelApproval(id);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to cancel approval: ${error.message}`);
    }
  });

// Get project approvals
approvalCommand
  .command('project')
  .description('Get project approvals')
  .argument('<project-id>', 'Project ID')
  .action(async (projectId: string) => {
    try {
      output.printProgress(`Fetching approvals for project ${projectId}`);
      const response = await apiService.getProjectApprovals(projectId);
      output.clearProgress();
      output.printResponse(response);
    } catch (error: any) {
      output.clearProgress();
      output.error(`Failed to get project approvals: ${error.message}`);
    }
  });

program.addCommand(approvalCommand); 