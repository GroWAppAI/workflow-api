import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface PolicyWorkflowTemplate {
  category: string;
  templateName: string;
  required: boolean;
  autoCreate: boolean;
  roles: string[];
  triggers?: string[];
  metadata?: Record<string, any>;
}

export interface ProjectPolicyDef {
  description?: string;
  projectType: string;
  version: number;
  workflows: PolicyWorkflowTemplate[];
  globalSettings?: {
    defaultApprovers?: string[];
    notificationChannels?: string[];
    securityLevel?: 'low' | 'medium' | 'high';
    environment?: 'dev' | 'qa' | 'staging' | 'production';
  };
  deviceTypeId?: string;
  customRoles?: string[];
  approvalWorkflow?: {
    requiredRoles: string[];
    approvalOrder: string[];
    autoApprove?: boolean;
  };
}

@Entity('project_policies')
export class ProjectPolicy {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  projectType!: string;

  @Column()
  version!: number;

  @Column({ default: true })
  active!: boolean;

  @Column({ type: 'jsonb' })
  policyDef!: ProjectPolicyDef;

  @Column({ length: 100, nullable: true })
  deviceTypeId!: string;

  @Column({ type: 'jsonb', nullable: true })
  customRoles!: string[];

  @Column({ type: 'jsonb', nullable: true })
  approvalWorkflow!: {
    requiredRoles: string[];
    approvalOrder: string[];
    autoApprove?: boolean;
  };

  @Column()
  createdBy!: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;

  // Convert entity to DTO
  toDTO(): any {
    return {
      id: this.id,
      name: this.name,
      projectType: this.projectType,
      version: this.version,
      active: this.active,
      policyDef: this.policyDef,
      deviceTypeId: this.deviceTypeId,
      customRoles: this.customRoles,
      approvalWorkflow: this.approvalWorkflow,
      createdBy: this.createdBy,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
} 