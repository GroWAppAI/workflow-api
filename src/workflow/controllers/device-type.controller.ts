import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { UserInfo } from '../../auth/user-info.interface';
import { DeviceTypeService } from '../services/device-type.service';
import { 
  CreateDeviceTypeDto, 
  UpdateDeviceTypeDto, 
  DeviceTypeResponseDto, 
  DeviceTypeListResponseDto 
} from '../dto/device-type.dto';

@Controller('admin/device-types')
@ApiTags('Device Type Management')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class DeviceTypeController {
  constructor(private readonly deviceTypeService: DeviceTypeService) {}

  @Get()
  @ApiOperation({ 
    summary: 'List all device types',
    description: 'Retrieves all device types with their capabilities and settings'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of device types',
    type: DeviceTypeListResponseDto 
  })
  async listDeviceTypes(@User() user: UserInfo): Promise<DeviceTypeListResponseDto> {
    const deviceTypes = await this.deviceTypeService.getDeviceTypes();
    return {
      deviceTypes,
      total: deviceTypes.length
    };
  }

  @Post('sync')
  @ApiOperation({ 
    summary: 'Sync device types from GetApp API',
    description: 'Synchronizes device types from the GetApp API to the local database'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Device types synced successfully',
    type: [DeviceTypeResponseDto] 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Failed to sync device types' 
  })
  async syncDeviceTypes(@User() user: UserInfo): Promise<DeviceTypeResponseDto[]> {
    return this.deviceTypeService.syncDeviceTypesFromGetApp();
  }

  @Post()
  @ApiOperation({ 
    summary: 'Create a new device type',
    description: 'Creates a new device type with specified capabilities and settings'
  })
  @ApiBody({ type: CreateDeviceTypeDto })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Device type created successfully',
    type: DeviceTypeResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid device type data or device type already exists' 
  })
  async createDeviceType(
    @Body() createDeviceTypeDto: CreateDeviceTypeDto,
    @User() user: UserInfo
  ): Promise<DeviceTypeResponseDto> {
    return this.deviceTypeService.createDeviceType(createDeviceTypeDto);
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get device type details',
    description: 'Retrieves detailed information about a specific device type'
  })
  @ApiParam({ name: 'id', description: 'Device type ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Device type details',
    type: DeviceTypeResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Device type not found' 
  })
  async getDeviceTypeById(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<DeviceTypeResponseDto> {
    return this.deviceTypeService.getDeviceTypeById(id);
  }

  @Put(':id')
  @ApiOperation({ 
    summary: 'Update a device type',
    description: 'Updates an existing device type with new capabilities and settings'
  })
  @ApiParam({ name: 'id', description: 'Device type ID' })
  @ApiBody({ type: UpdateDeviceTypeDto })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Device type updated successfully',
    type: DeviceTypeResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Device type not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid device type data' 
  })
  async updateDeviceType(
    @Param('id') id: string,
    @Body() updateDeviceTypeDto: UpdateDeviceTypeDto,
    @User() user: UserInfo
  ): Promise<DeviceTypeResponseDto> {
    return this.deviceTypeService.updateDeviceType(id, updateDeviceTypeDto);
  }

  @Delete(':id')
  @ApiOperation({ 
    summary: 'Delete a device type',
    description: 'Deletes a device type and removes it from all policy mappings'
  })
  @ApiParam({ name: 'id', description: 'Device type ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Device type deleted successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Device type not found' 
  })
  async deleteDeviceType(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<{ message: string }> {
    await this.deviceTypeService.deleteDeviceType(id);
    return { message: 'Device type deleted successfully' };
  }

  @Get(':id/policies')
  @ApiOperation({ 
    summary: 'Get policies for device type',
    description: 'Retrieves all policies associated with a specific device type'
  })
  @ApiParam({ name: 'id', description: 'Device type ID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'List of policies for device type' 
  })
  async getPoliciesForDeviceType(
    @Param('id') deviceTypeId: string,
    @User() user: UserInfo
  ): Promise<any[]> {
    return this.deviceTypeService.getPoliciesForDeviceType(deviceTypeId);
  }

  @Post(':id/policies')
  @ApiOperation({ 
    summary: 'Create policy for device type',
    description: 'Creates a new policy specifically for a device type'
  })
  @ApiParam({ name: 'id', description: 'Device type ID' })
  @ApiBody({ 
    description: 'Policy data for device type',
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        description: { type: 'string' },
        workflows: { type: 'array' },
        settings: { type: 'object' }
      }
    }
  })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Policy created for device type successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid policy data' 
  })
  async createPolicyForDeviceType(
    @Param('id') deviceTypeId: string,
    @Body() policyData: any,
    @User() user: UserInfo
  ): Promise<any> {
    return this.deviceTypeService.createPolicyForDeviceType(deviceTypeId, policyData);
  }
} 