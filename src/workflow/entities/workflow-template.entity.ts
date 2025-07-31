import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { WorkflowTemplateDef } from '../templates/base-template';

@Entity('workflow_templates')
export class WorkflowTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  name!: string;

  @Column()
  projectType!: string;

  @Column()
  category!: string;

  @Column()
  version!: number;

  @Column({ default: true })
  active!: boolean;

  @Column({ type: 'jsonb' })
  templateDef!: WorkflowTemplateDef;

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
      category: this.category,
      version: this.version,
      active: this.active,
      templateDef: this.templateDef,
      createdBy: this.createdBy,
      createdAt: this.createdAt.toISOString(),
    };
  }
} 