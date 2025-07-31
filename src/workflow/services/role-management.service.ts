import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../entities/role.entity';
import { CreateRoleDto, UpdateRoleDto, RoleResponseDto } from '../dto/role.dto';
import { AuthContextService } from '../../auth/auth-context.service';
import { StructuredLogger } from '../../common/logging/logger.service';

@Injectable()
export class RoleManagementService {
  private readonly logger: StructuredLogger;

  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly authContext: AuthContextService,
    structuredLogger: StructuredLogger,
  ) {
    this.logger = structuredLogger;
    this.logger.setContext('RoleManagementService');
  }

  /**
   * Create a new custom role
   */
  async createRole(roleData: CreateRoleDto): Promise<RoleResponseDto> {
    try {
      // Check if role with same name already exists
      const existingRole = await this.roleRepository.findOne({
        where: { name: roleData.name }
      });

      if (existingRole) {
        throw new BadRequestException(`Role '${roleData.name}' already exists`);
      }

      const role = this.roleRepository.create({
        ...roleData,
        createdBy: this.authContext.getCurrentUserId(),
        isActive: roleData.isActive ?? true,
      });

      const savedRole = await this.roleRepository.save(role);
      
      this.logger.log(`Created new role: ${savedRole.name} (${savedRole.id})`);
      
      return savedRole.toDTO();
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating role: ${(error as any).message}`);
      throw new BadRequestException('Failed to create role');
    }
  }

  /**
   * Update an existing role
   */
  async updateRole(id: string, roleData: UpdateRoleDto): Promise<RoleResponseDto> {
    try {
      const role = await this.roleRepository.findOne({
        where: { id }
      });

      if (!role) {
        throw new NotFoundException(`Role with ID '${id}' not found`);
      }

      // Check if name is being changed and if new name already exists
      if (roleData.name && roleData.name !== role.name) {
        const existingRole = await this.roleRepository.findOne({
          where: { name: roleData.name }
        });

        if (existingRole) {
          throw new BadRequestException(`Role '${roleData.name}' already exists`);
        }
      }

      Object.assign(role, roleData);
      const updatedRole = await this.roleRepository.save(role);
      
      this.logger.log(`Updated role: ${updatedRole.name} (${updatedRole.id})`);
      
      return updatedRole.toDTO();
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error updating role: ${(error as any).message}`);
      throw new BadRequestException('Failed to update role');
    }
  }

  /**
   * Delete a role
   */
  async deleteRole(id: string): Promise<void> {
    try {
      const role = await this.roleRepository.findOne({
        where: { id }
      });

      if (!role) {
        throw new NotFoundException(`Role with ID '${id}' not found`);
      }

      await this.roleRepository.remove(role);
      
      this.logger.log(`Deleted role: ${role.name} (${role.id})`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error deleting role: ${(error as any).message}`);
      throw new BadRequestException('Failed to delete role');
    }
  }

  /**
   * Get all roles
   */
  async listRoles(): Promise<RoleResponseDto[]> {
    try {
      const roles = await this.roleRepository.find({
        order: { name: 'ASC' }
      });

      return roles.map(role => role.toDTO());
    } catch (error) {
      this.logger.error(`Error listing roles: ${(error as any).message}`);
      throw new BadRequestException('Failed to list roles');
    }
  }

  /**
   * Get role by ID
   */
  async getRoleById(id: string): Promise<RoleResponseDto> {
    try {
      const role = await this.roleRepository.findOne({
        where: { id }
      });

      if (!role) {
        throw new NotFoundException(`Role with ID '${id}' not found`);
      }

      return role.toDTO();
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting role: ${(error as any).message}`);
      throw new BadRequestException('Failed to get role');
    }
  }

  /**
   * Get role by name
   */
  async getRoleByName(name: string): Promise<RoleResponseDto | null> {
    try {
      const role = await this.roleRepository.findOne({
        where: { name }
      });

      return role ? role.toDTO() : null;
    } catch (error) {
      this.logger.error(`Error getting role by name: ${(error as any).message}`);
      throw new BadRequestException('Failed to get role by name');
    }
  }

  /**
   * Assign role to workflow
   */
  async assignRoleToWorkflow(roleId: string, workflowId: string): Promise<void> {
    try {
      const role = await this.roleRepository.findOne({
        where: { id: roleId }
      });

      if (!role) {
        throw new NotFoundException(`Role with ID '${roleId}' not found`);
      }

      // This would typically update a workflow-role mapping table
      // For now, we'll just log the assignment
      this.logger.log(`Assigned role ${role.name} to workflow ${workflowId}`);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error assigning role to workflow: ${(error as any).message}`);
      throw new BadRequestException('Failed to assign role to workflow');
    }
  }

  /**
   * Get active roles
   */
  async getActiveRoles(): Promise<RoleResponseDto[]> {
    try {
      const roles = await this.roleRepository.find({
        where: { isActive: true },
        order: { name: 'ASC' }
      });

      return roles.map(role => role.toDTO());
    } catch (error) {
      this.logger.error(`Error getting active roles: ${(error as any).message}`);
      throw new BadRequestException('Failed to get active roles');
    }
  }
} 