import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { ProjectPolicy } from './project-policy.entity';
import { PolicyTemplate } from './policy-template.entity';

export interface ApprovalRole {
  roleId: string;
  roleName: string;
  isRequired: boolean;
  order: number;
}

@Entity('policy_device_mappings')
export class PolicyDeviceMapping {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => ProjectPolicy)
  @JoinColumn({ name: 'policyId' })
  policy!: ProjectPolicy;

  @Column({ type: 'uuid' })
  policyId!: string;

  @Column({ length: 100 })
  deviceTypeId!: string;

  @ManyToOne(() => PolicyTemplate)
  @JoinColumn({ name: 'workflowTemplateId' })
  workflowTemplate!: PolicyTemplate;

  @Column({ type: 'uuid', nullable: true })
  workflowTemplateId!: string;

  @Column({ type: 'jsonb', nullable: true })
  approvalRoles!: ApprovalRole[];

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  // Convert entity to DTO
  toDTO(): any {
    return {
      id: this.id,
      policyId: this.policyId,
      deviceTypeId: this.deviceTypeId,
      workflowTemplateId: this.workflowTemplateId,
      approvalRoles: this.approvalRoles,
      isActive: this.isActive,
      createdAt: this.createdAt.toISOString(),
    };
  }
} 