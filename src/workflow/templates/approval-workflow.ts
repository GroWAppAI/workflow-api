import { WorkflowTemplateDef } from './base-template';

export const approvalWorkflowTemplate: WorkflowTemplateDef = {
  description: 'Standard approval workflow with notifications',
  stages: [
    {
      id: 'notify-start',
      type: 'notify',
      roles: ['manager'],
      action: 'notify',
      target: 'email',
      message: 'New approval request received',
      timeoutHours: 24,
      when: { status: 'new' },
    },
    {
      id: 'manager-approval',
      type: 'approval',
      roles: ['manager'],
      action: 'approve',
      target: 'request',
      message: 'Please review and approve this request',
      timeoutHours: 48,
      when: { status: 'pending' },
    },
    {
      id: 'execute-action',
      type: 'agent_action',
      roles: ['system'],
      action: 'execute',
      target: 'request',
      message: 'Executing approved request',
      timeoutHours: 24,
      when: { status: 'approved' },
    },
    {
      id: 'notify-complete',
      type: 'notify',
      roles: ['requester', 'manager'],
      action: 'notify',
      target: 'email',
      message: 'Request has been processed',
      timeoutHours: 24,
      when: { status: 'completed' },
    },
  ],
}; 