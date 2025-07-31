import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

export interface DeviceCapabilities {
  platform: string;
  features: string[];
  constraints?: Record<string, any>;
  supportedVersions?: string[];
}

@Entity('device_types')
export class DeviceType {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ length: 100, unique: true })
  deviceTypeId!: string;

  @Column({ length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string;

  @Column({ length: 50, nullable: true })
  platform!: string;

  @Column({ type: 'jsonb', nullable: true })
  capabilities!: DeviceCapabilities;

  @Column({ default: true })
  isActive!: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  createdAt!: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updatedAt!: Date;

  // Convert entity to DTO
  toDTO(): any {
    return {
      id: this.id,
      deviceTypeId: this.deviceTypeId,
      name: this.name,
      description: this.description,
      platform: this.platform,
      capabilities: this.capabilities,
      isActive: this.isActive,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    };
  }
} 