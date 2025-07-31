import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface RolePermissions {
  resource: string;
  actions: string[];
  conditions?: Record<string, any>;
}

@Entity('roles')
export class Role {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100, unique: true })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ type: 'jsonb', nullable: true })
  permissions!: RolePermissions[];

  @Column({ default: true })
  isActive!: boolean;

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
      name: this.name,
      description: this.description,
      permissions: this.permissions,
      isActive: this.isActive,
      createdBy: this.createdBy,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
} 