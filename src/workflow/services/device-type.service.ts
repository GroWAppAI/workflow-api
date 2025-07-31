import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeviceType } from '../entities/device-type.entity';
import { CreateDeviceTypeDto, UpdateDeviceTypeDto, DeviceTypeResponseDto } from '../dto/device-type.dto';
import { GetAppApiService } from '../../auth/getapp-api.service';
import { StructuredLogger } from '../../common/logging/logger.service';

@Injectable()
export class DeviceTypeService {
  private readonly logger: StructuredLogger;

  constructor(
    @InjectRepository(DeviceType)
    private readonly deviceTypeRepository: Repository<DeviceType>,
    private readonly getAppApiService: GetAppApiService,
    structuredLogger: StructuredLogger,
  ) {
    this.logger = structuredLogger;
    this.logger.setContext('DeviceTypeService');
  }

  /**
   * Sync device types from GetApp API
   */
  async syncDeviceTypesFromGetApp(): Promise<DeviceTypeResponseDto[]> {
    try {
      // Get GetApp token (this would need to be implemented based on your auth flow)
      const token = await this.getGetAppToken();
      
      // Fetch device types from GetApp API
      const deviceTypes = await this.getAppApiService.getDeviceTypes(token);
      
      const syncedDeviceTypes: DeviceTypeResponseDto[] = [];

      // Sync each device type to local database
      for (const deviceType of deviceTypes) {
        const existingDeviceType = await this.deviceTypeRepository.findOne({
          where: { deviceTypeId: deviceType.id }
        });

        if (existingDeviceType) {
          // Update existing device type
          Object.assign(existingDeviceType, {
            name: deviceType.name,
            description: deviceType.description,
            platform: deviceType.platform,
            capabilities: deviceType.capabilities,
            isActive: true
          });
          
          const updatedDeviceType = await this.deviceTypeRepository.save(existingDeviceType);
          syncedDeviceTypes.push(updatedDeviceType.toDTO());
        } else {
          // Create new device type
          const newDeviceType = this.deviceTypeRepository.create({
            deviceTypeId: deviceType.id,
            name: deviceType.name,
            description: deviceType.description,
            platform: deviceType.platform,
            capabilities: deviceType.capabilities,
            isActive: true
          });
          
          const savedDeviceType = await this.deviceTypeRepository.save(newDeviceType);
          syncedDeviceTypes.push(savedDeviceType.toDTO());
        }
      }

      this.logger.log(`Synced ${syncedDeviceTypes.length} device types from GetApp API`);
      
      return syncedDeviceTypes;
    } catch (error: any) {
      this.logger.error(`Error syncing device types: ${error.message}`);
      throw new BadRequestException('Failed to sync device types from GetApp API');
    }
  }

  /**
   * Get all device types
   */
  async getDeviceTypes(): Promise<DeviceTypeResponseDto[]> {
    try {
      const deviceTypes = await this.deviceTypeRepository.find({
        where: { isActive: true },
        order: { name: 'ASC' }
      });

      return deviceTypes.map(deviceType => deviceType.toDTO());
    } catch (error: any) {
      this.logger.error(`Error getting device types: ${error.message}`);
      throw new BadRequestException('Failed to get device types');
    }
  }

  /**
   * Get device type by ID
   */
  async getDeviceTypeById(id: string): Promise<DeviceTypeResponseDto> {
    try {
      const deviceType = await this.deviceTypeRepository.findOne({
        where: { id }
      });

      if (!deviceType) {
        throw new NotFoundException(`Device type with ID '${id}' not found`);
      }

      return deviceType.toDTO();
    } catch (error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error getting device type: ${error.message}`);
      throw new BadRequestException('Failed to get device type');
    }
  }

  /**
   * Get device type by device type ID
   */
  async getDeviceTypeByDeviceTypeId(deviceTypeId: string): Promise<DeviceTypeResponseDto | null> {
    try {
      const deviceType = await this.deviceTypeRepository.findOne({
        where: { deviceTypeId }
      });

      return deviceType ? deviceType.toDTO() : null;
    } catch (error: any) {
      this.logger.error(`Error getting device type by device type ID: ${error.message}`);
      throw new BadRequestException('Failed to get device type by device type ID');
    }
  }

  /**
   * Create a new device type
   */
  async createDeviceType(deviceTypeData: CreateDeviceTypeDto): Promise<DeviceTypeResponseDto> {
    try {
      // Check if device type with same deviceTypeId already exists
      const existingDeviceType = await this.deviceTypeRepository.findOne({
        where: { deviceTypeId: deviceTypeData.deviceTypeId }
      });

      if (existingDeviceType) {
        throw new BadRequestException(`Device type with ID '${deviceTypeData.deviceTypeId}' already exists`);
      }

      const deviceType = this.deviceTypeRepository.create({
        ...deviceTypeData,
        isActive: deviceTypeData.isActive ?? true,
      });

      const savedDeviceType = await this.deviceTypeRepository.save(deviceType);
      
      this.logger.log(`Created new device type: ${savedDeviceType.name} (${savedDeviceType.id})`);
      
      return savedDeviceType.toDTO();
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error creating device type: ${error.message}`);
      throw new BadRequestException('Failed to create device type');
    }
  }

  /**
   * Update an existing device type
   */
  async updateDeviceType(id: string, deviceTypeData: UpdateDeviceTypeDto): Promise<DeviceTypeResponseDto> {
    try {
      const deviceType = await this.deviceTypeRepository.findOne({
        where: { id }
      });

      if (!deviceType) {
        throw new NotFoundException(`Device type with ID '${id}' not found`);
      }

      Object.assign(deviceType, deviceTypeData);
      const updatedDeviceType = await this.deviceTypeRepository.save(deviceType);
      
      this.logger.log(`Updated device type: ${updatedDeviceType.name} (${updatedDeviceType.id})`);
      
      return updatedDeviceType.toDTO();
    } catch (error: any) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Error updating device type: ${error.message}`);
      throw new BadRequestException('Failed to update device type');
    }
  }

  /**
   * Delete a device type
   */
  async deleteDeviceType(id: string): Promise<void> {
    try {
      const deviceType = await this.deviceTypeRepository.findOne({
        where: { id }
      });

      if (!deviceType) {
        throw new NotFoundException(`Device type with ID '${id}' not found`);
      }

      await this.deviceTypeRepository.remove(deviceType);
      
      this.logger.log(`Deleted device type: ${deviceType.name} (${deviceType.id})`);
    } catch (error: any) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Error deleting device type: ${error.message}`);
      throw new BadRequestException('Failed to delete device type');
    }
  }

  /**
   * Get policies for a specific device type
   */
  async getPoliciesForDeviceType(deviceTypeId: string): Promise<any[]> {
    try {
      // This would typically query a policy-device mapping table
      // For now, we'll return an empty array
      this.logger.log(`Getting policies for device type: ${deviceTypeId}`);
      return [];
    } catch (error: any) {
      this.logger.error(`Error getting policies for device type: ${error.message}`);
      throw new BadRequestException('Failed to get policies for device type');
    }
  }

  /**
   * Create policy for a specific device type
   */
  async createPolicyForDeviceType(deviceTypeId: string, policyData: any): Promise<any> {
    try {
      // This would typically create a policy-device mapping
      // For now, we'll just log the creation
      this.logger.log(`Creating policy for device type: ${deviceTypeId}`);
      return { success: true, message: 'Policy created for device type' };
    } catch (error: any) {
      this.logger.error(`Error creating policy for device type: ${error.message}`);
      throw new BadRequestException('Failed to create policy for device type');
    }
  }

  /**
   * Get GetApp token (placeholder - implement based on your auth flow)
   */
  private async getGetAppToken(): Promise<string> {
    // This should be implemented based on your authentication flow
    // For now, return a placeholder
    return 'placeholder-token';
  }
} 