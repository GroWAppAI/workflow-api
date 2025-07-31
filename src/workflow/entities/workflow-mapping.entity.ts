import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { WorkflowTemplate } from './workflow-template.entity';

@Entity('workflow_mappings')
export class WorkflowMapping {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  projectId!: string;

  @Column()
  category!: string;

  @ManyToOne(() => WorkflowTemplate)
  @JoinColumn({ name: 'templateId' })
  template!: WorkflowTemplate;

  @Column({ type: 'uuid', nullable: true })
  templateId!: string;

  @Column()
  templateVersion!: number;

  @Column({ type: 'varchar', nullable: true })
  n8nWorkflowId!: string | null;

  @Column()
  version!: number;

  @Column({
    type: 'enum',
    enum: ['active', 'archived', 'superseded'],
    default: 'active'
  })
  status!: 'active' | 'archived' | 'superseded';

  @Column()
  createdBy!: string;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @Column({ type: 'integer', nullable: true })
  lastExecutionId!: number | null;

  @Column({ type: 'timestamp', nullable: true })
  lastExecutionAt!: Date | null;

  @Column({ type: 'jsonb', nullable: true })
  metadata!: Record<string, any>;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;

  // Convert entity to DTO
  toDTO(): any {    
    return {
      id: this.id,
      projectId: this.projectId,
      category: this.category,
      templateId: this.templateId,
      templateVersion: this.templateVersion,
      n8nWorkflowId: this.n8nWorkflowId,
      version: this.version,
      status: this.status,
      createdBy: this.createdBy,
      createdAt: this.createdAt.toISOString(),
      lastExecutionId: this.lastExecutionId,
      lastExecutionAt: this.lastExecutionAt?.toISOString(),
      metadata: this.metadata,
      updatedAt: this.updatedAt.toISOString(),
    };
  }
} 