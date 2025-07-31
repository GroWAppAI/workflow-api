import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { TemplateService } from '../services/template.service';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { Public } from '../../auth/public.decorator';
import { 
  CreateTemplateDto, 
  UpdateTemplateDto, 
  ValidateTemplateDto,
  TemplateResponseDto, 
  TemplateListResponseDto,
  ValidationResultDto 
} from '../dto/template.dto';

interface UserInfo {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

@ApiTags('Templates')
@Controller('api/templates')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class TemplateController {
  constructor(private readonly templateService: TemplateService) {}

  @Post()
  @ApiOperation({ 
    summary: 'Create new policy template',
    description: 'Creates a new organizational policy template with workflow steps. Validates the template structure and ensures unique naming.'
  })
  @ApiResponse({ 
    status: HttpStatus.CREATED, 
    description: 'Template created successfully',
    type: TemplateResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid template data or validation failed' 
  })
  @ApiResponse({ 
    status: HttpStatus.CONFLICT, 
    description: 'Template with this name already exists' 
  })
  async createTemplate(
    @Body() createDto: CreateTemplateDto,
    @User() user: UserInfo
  ): Promise<TemplateResponseDto> {
    return this.templateService.createTemplate(createDto, user.id, user.name);
  }

  @Get()
  @ApiOperation({ 
    summary: 'List all policy templates',
    description: 'Retrieves a paginated list of all active policy templates with optional filtering by device type, complexity, and search terms.'
  })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 20)' })
  @ApiQuery({ name: 'search', required: false, description: 'Search in template name or description' })
  @ApiQuery({ name: 'deviceType', required: false, description: 'Filter by device type' })
  @ApiQuery({ name: 'complexity', required: false, enum: ['low', 'medium', 'high'], description: 'Filter by complexity level' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Templates retrieved successfully',
    type: TemplateListResponseDto 
  })
  async listTemplates(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('deviceType') deviceType?: string,
    @Query('complexity') complexity?: 'low' | 'medium' | 'high'
  ): Promise<TemplateListResponseDto> {
    return this.templateService.listTemplates(
      page || 1,
      limit || 20,
      search,
      deviceType,
      complexity
    );
  }

  @Get(':id')
  @ApiOperation({ 
    summary: 'Get template by ID',
    description: 'Retrieves a specific policy template with all its workflow steps and metadata.'
  })
  @ApiParam({ name: 'id', description: 'Template UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template retrieved successfully',
    type: TemplateResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found' 
  })
  async getTemplate(@Param('id') id: string): Promise<TemplateResponseDto> {
    return this.templateService.getTemplate(id);
  }

  @Put(':id')
  @ApiOperation({ 
    summary: 'Update existing template',
    description: 'Updates an existing policy template. Can modify name, description, steps, metadata, and activation status.'
  })
  @ApiParam({ name: 'id', description: 'Template UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template updated successfully',
    type: TemplateResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found' 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid update data or validation failed' 
  })
  @ApiResponse({ 
    status: HttpStatus.CONFLICT, 
    description: 'Template name conflict with existing template' 
  })
  async updateTemplate(
    @Param('id') id: string,
    @Body() updateDto: UpdateTemplateDto,
    @User() user: UserInfo
  ): Promise<TemplateResponseDto> {
    return this.templateService.updateTemplate(id, updateDto, user.id, user.name);
  }

  @Delete(':id')
  @ApiOperation({ 
    summary: 'Delete policy template',
    description: 'Performs a soft delete on the template by setting it as inactive. The template and its data remain in the system for audit purposes.'
  })
  @ApiParam({ name: 'id', description: 'Template UUID' })
  @ApiResponse({ 
    status: HttpStatus.NO_CONTENT, 
    description: 'Template deleted successfully' 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found' 
  })
  async deleteTemplate(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<void> {
    return this.templateService.deleteTemplate(id, user.id, user.name);
  }

  @Post('validate')
  @Public()
  @ApiOperation({ 
    summary: 'Validate template structure',
    description: 'Validates a template structure without creating it. Useful for testing template configurations before creation.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template validation completed',
    type: ValidationResultDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Template validation failed' 
  })
  async validateTemplate(@Body() validateDto: ValidateTemplateDto): Promise<ValidationResultDto> {
    return this.templateService.validateTemplate(validateDto);
  }

  @Post(':id/activate')
  @ApiOperation({ 
    summary: 'Activate template',
    description: 'Activates a previously deactivated template, making it available for creating workflow instances.'
  })
  @ApiParam({ name: 'id', description: 'Template UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template activated successfully',
    type: TemplateResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found' 
  })
  async activateTemplate(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<TemplateResponseDto> {
    return this.templateService.activateTemplate(id, user.id, user.name);
  }

  @Post(':id/deactivate')
  @ApiOperation({ 
    summary: 'Deactivate template',
    description: 'Deactivates a template, preventing it from being used to create new workflow instances. Existing instances remain unaffected.'
  })
  @ApiParam({ name: 'id', description: 'Template UUID' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template deactivated successfully',
    type: TemplateResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.NOT_FOUND, 
    description: 'Template not found' 
  })
  async deactivateTemplate(
    @Param('id') id: string,
    @User() user: UserInfo
  ): Promise<TemplateResponseDto> {
    return this.templateService.deactivateTemplate(id, user.id, user.name);
  }

  @Get('device-types/:deviceType')
  @Public()
  @ApiOperation({ 
    summary: 'Get templates by device type',
    description: 'Retrieves all active templates for a specific device type, useful for device-specific workflow selection.'
  })
  @ApiParam({ name: 'deviceType', description: 'Device type identifier' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Templates retrieved successfully',
    type: [TemplateResponseDto] 
  })
  async getTemplatesByDeviceType(@Param('deviceType') deviceType: string): Promise<TemplateResponseDto[]> {
    return this.templateService.getTemplatesByDeviceType(deviceType);
  }
} 