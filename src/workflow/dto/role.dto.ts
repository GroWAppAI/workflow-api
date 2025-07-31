import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsArray, IsBoolean, IsObject } from 'class-validator';

export interface RolePermissions {
  resource: string;
  actions: string[];
  conditions?: Record<string, any>;
}

export class CreateRoleDto {
  @ApiProperty({ description: 'Role name', example: 'senior-developer' })
  @IsString()
  name!: string;

  @ApiProperty({ description: 'Role description', example: 'Senior developer with approval rights' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Role permissions', type: 'array' })
  @IsArray()
  @IsOptional()
  permissions?: RolePermissions[];

  @ApiProperty({ description: 'Whether the role is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class UpdateRoleDto {
  @ApiProperty({ description: 'Role name', example: 'senior-developer' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'Role description', example: 'Senior developer with approval rights' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Role permissions', type: 'array' })
  @IsArray()
  @IsOptional()
  permissions?: RolePermissions[];

  @ApiProperty({ description: 'Whether the role is active', example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class RoleResponseDto {
  @ApiProperty({ description: 'Role ID' })
  id!: string;

  @ApiProperty({ description: 'Role name' })
  name!: string;

  @ApiProperty({ description: 'Role description' })
  description?: string;

  @ApiProperty({ description: 'Role permissions' })
  permissions?: RolePermissions[];

  @ApiProperty({ description: 'Whether the role is active' })
  isActive!: boolean;

  @ApiProperty({ description: 'Created by user' })
  createdBy!: string;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt!: string;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt!: string;
}

export class RoleListResponseDto {
  @ApiProperty({ description: 'List of roles', type: [RoleResponseDto] })
  roles!: RoleResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;
} 