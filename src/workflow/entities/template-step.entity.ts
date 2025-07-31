import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { PolicyTemplate } from './template.entity';

export interface StepCondition {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'exists';
  value: any;
  logic?: 'AND' | 'OR';
}

export interface StepConfig {
  timeout?: number;
  retries?: number;
  notificationEnabled?: boolean;
  approvalRequired?: boolean;
  webhookSettings?: {
    method: 'GET' | 'POST' | 'PUT';
    headers?: Record<string, string>;
    payload?: Record<string, any>;
  };
}

@Entity('template_steps')
export class TemplateStep {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ length: 100 })
  role!: string;

  @Column({ length: 500, nullable: true })
  triggerUrl!: string;

  @Column({ type: 'json', nullable: true })
  conditions!: StepCondition[];

  @Column({ type: 'json', nullable: true })
  config!: StepConfig;

  @Column({ type: 'int', default: 0 })
  order!: number;

  @Column({ default: true })
  isRequired!: boolean;

  @Column({ default: true })
  isActive!: boolean;

  @Column({ length: 100, nullable: true })
  deviceType!: string;

  @ManyToOne(() => PolicyTemplate, template => template.templateSteps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'templateId' })
  template!: PolicyTemplate;

  @Column('uuid')
  templateId!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  // Computed properties
  get hasValidTrigger(): boolean {
    return !!(this.triggerUrl && this.triggerUrl.startsWith('http'));
  }

  get conditionCount(): number {
    return this.conditions?.length || 0;
  }
} 