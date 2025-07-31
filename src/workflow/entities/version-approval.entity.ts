import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface RequiredApproval {
  roleId: string;
  roleName: string;
  isRequired: boolean;
  order: number;
}

export interface CompletedApproval {
  roleId: string;
  roleName: string;
  userId: string;
  userName: string;
  approvedAt: Date;
  comments?: string;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

@Entity('version_approvals')
export class VersionApproval {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100 })
  projectId!: string;

  @Column({ length: 50 })
  version!: string;

  @Column({ length: 100 })
  deviceTypeId!: string;

  @Column({ 
    type: 'enum', 
    enum: ['pending', 'approved', 'rejected', 'cancelled'],
    default: 'pending'
  })
  approvalStatus!: ApprovalStatus;

  @Column({ type: 'jsonb', nullable: true })
  requiredApprovals!: RequiredApproval[];

  @Column({ type: 'jsonb', nullable: true })
  completedApprovals!: CompletedApproval[];

  @Column({ length: 100 })
  createdBy!: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;

  // Convert entity to DTO
  toDTO(): any {
    return {
      id: this.id,
      projectId: this.projectId,
      version: this.version,
      deviceTypeId: this.deviceTypeId,
      approvalStatus: this.approvalStatus,
      requiredApprovals: this.requiredApprovals,
      completedApprovals: this.completedApprovals,
      createdBy: this.createdBy,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
} 