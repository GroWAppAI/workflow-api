import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { TemplateStep } from './template-step.entity';

export interface WorkflowStep {
  id: string;
  name: string;
  role: string;
  triggerUrl?: string;
  condition?: string;
  order: number;
  description?: string;
  deviceType?: string;
  isRequired: boolean;
}

export interface TemplateMetadata {
  version: string;
  author: string;
  tags: string[];
  deviceTypes: string[];
  estimatedDuration?: number;
  complexity: 'low' | 'medium' | 'high';
}

@Entity('policy_templates')
export class PolicyTemplate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ length: 100 })
  deviceType!: string;

  @Column({ type: 'json' })
  steps!: WorkflowStep[];

  @Column({ type: 'json', nullable: true })
  metadata!: TemplateMetadata;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ length: 255 })
  createdBy!: string;

  @Column({ length: 255, nullable: true })
  updatedBy!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @OneToMany(() => TemplateStep, step => step.template, { cascade: true })
  templateSteps!: TemplateStep[];

  // Computed properties
  get stepsCount(): number {
    return this.steps?.length || 0;
  }

  get isValid(): boolean {
    return this.steps && this.steps.length > 0 && this.steps.every(step => 
      step.name && step.role && step.triggerUrl
    );
  }
} 