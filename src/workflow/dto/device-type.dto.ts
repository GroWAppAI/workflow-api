import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, IsBoolean } from 'class-validator';

export interface DeviceCapabilities {
  platform: string;
  features: string[];
  constraints?: Record<string, any>;
  supportedVersions?: string[];
}

export class CreateDeviceTypeDto {
  @ApiProperty({ description: 'Device type ID', example: 'ios-mobile' })
  @IsString()
  deviceTypeId!: string;

  @ApiProperty({ description: 'Device type name', example: 'iOS Mobile' })
  @IsString()
  name!: string;

  @ApiProperty({ description: 'Device type description', example: 'iOS mobile applications' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Platform', example: 'ios' })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiProperty({ description: 'Device capabilities' })
  @IsObject()
  @IsOptional()
  capabilities?: DeviceCapabilities;

  @ApiProperty({ description: 'Whether the device type is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateDeviceTypeDto {
  @ApiProperty({ description: 'Device type name', example: 'iOS Mobile' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Device type description', example: 'iOS mobile applications' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Platform', example: 'ios' })
  @IsString()
  @IsOptional()
  platform?: string;

  @ApiProperty({ description: 'Device capabilities' })
  @IsObject()
  @IsOptional()
  capabilities?: DeviceCapabilities;

  @ApiProperty({ description: 'Whether the device type is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class DeviceTypeResponseDto {
  @ApiProperty({ description: 'Device type ID' })
  id!: string;

  @ApiProperty({ description: 'Device type ID' })
  deviceTypeId!: string;

  @ApiProperty({ description: 'Device type name' })
  name!: string;

  @ApiProperty({ description: 'Device type description' })
  description?: string;

  @ApiProperty({ description: 'Platform' })
  platform?: string;

  @ApiProperty({ description: 'Device capabilities' })
  capabilities?: DeviceCapabilities;

  @ApiProperty({ description: 'Whether the device type is active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt!: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt!: string;
}

export class DeviceTypeListResponseDto {
  @ApiProperty({ description: 'List of device types', type: [DeviceTypeResponseDto] })
  deviceTypes!: DeviceTypeResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;
} 