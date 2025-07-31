import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindManyOptions, Like, ILike } from 'typeorm';
import { PolicyTemplate } from '../entities/template.entity';
import { TemplateStep } from '../entities/template-step.entity';
import { AuditLog } from '../entities/audit-log.entity';
import { CreateTemplateDto, UpdateTemplateDto, ValidateTemplateDto, ValidationResultDto, TemplateResponseDto, TemplateListResponseDto } from '../dto/template.dto';

@Injectable()
export class TemplateService {
  constructor(
    @InjectRepository(PolicyTemplate)
    private templateRepository: Repository<PolicyTemplate>,
    @InjectRepository(TemplateStep)
    private stepRepository: Repository<TemplateStep>,
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async createTemplate(createDto: CreateTemplateDto, userId: string, userName: string): Promise<TemplateResponseDto> {
    // Check for duplicate template name
    const existingTemplate = await this.templateRepository.findOne({
      where: { name: createDto.name, isActive: true }
    });

    if (existingTemplate) {
      throw new ConflictException(`Template with name '${createDto.name}' already exists`);
    }

    // Validate template steps
    const validation = await this.validateTemplate({ steps: createDto.steps });
    if (!validation.isValid) {
      throw new BadRequestException(`Template validation failed: ${validation.errors.join(', ')}`);
    }

    // Create template with generated IDs for steps
    const template = this.templateRepository.create({
      ...createDto,
      steps: createDto.steps.map((step, index) => ({
        ...step,
        id: `step-${Date.now()}-${index}`,
        order: step.order !== undefined ? step.order : index
      })),
      createdBy: userId,
      updatedBy: userId,
      metadata: {
        version: createDto.metadata?.version || '1.0.0',
        author: createDto.metadata?.author || userName,
        tags: createDto.metadata?.tags || [],
        deviceTypes: createDto.metadata?.deviceTypes || [createDto.deviceType],
        complexity: createDto.metadata?.complexity || 'medium',
        estimatedDuration: createDto.metadata?.estimatedDuration || 30
      }
    });

    const savedTemplate = await this.templateRepository.save(template);

    // Create individual step records
    const stepRecords = createDto.steps.map((step, index) => 
      this.stepRepository.create({
        ...step,
        templateId: savedTemplate.id,
        order: step.order !== undefined ? step.order : index,
        isActive: true,
        isRequired: step.isRequired !== false
      })
    );

    await this.stepRepository.save(stepRecords);

    // Log the creation
    await this.logAudit('template_created', savedTemplate.id, savedTemplate.name, userId, userName, 
      `Created new template '${savedTemplate.name}' with ${savedTemplate.stepsCount} steps`);

    return this.mapToResponseDto(savedTemplate);
  }

  async updateTemplate(id: string, updateDto: UpdateTemplateDto, userId: string, userName: string): Promise<TemplateResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id },
      relations: ['templateSteps']
    });

    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' not found`);
    }

    // Check for name conflicts if name is being updated
    if (updateDto.name && updateDto.name !== template.name) {
      const existingTemplate = await this.templateRepository.findOne({
        where: { name: updateDto.name, isActive: true }
      });

      if (existingTemplate && existingTemplate.id !== id) {
        throw new ConflictException(`Template with name '${updateDto.name}' already exists`);
      }
    }

    // Validate steps if they're being updated
    if (updateDto.steps) {
      const validation = await this.validateTemplate({ steps: updateDto.steps });
      if (!validation.isValid) {
        throw new BadRequestException(`Template validation failed: ${validation.errors.join(', ')}`);
      }

      // Update steps with IDs
      updateDto.steps = updateDto.steps.map((step, index) => ({
        ...step,
        id: `step-${Date.now()}-${index}`,
        order: step.order !== undefined ? step.order : index
      }));
    }

    const oldValues = { ...template };
    
    // Update template
    Object.assign(template, {
      ...updateDto,
      updatedBy: userId,
      metadata: updateDto.metadata ? {
        ...template.metadata,
        ...updateDto.metadata
      } : template.metadata
    });

    const savedTemplate = await this.templateRepository.save(template);

    // Update steps if provided
    if (updateDto.steps) {
      // Remove old steps
      await this.stepRepository.delete({ templateId: id });

      // Create new steps
      const stepRecords = updateDto.steps.map((step, index) => 
        this.stepRepository.create({
          ...step,
          templateId: id,
          order: step.order !== undefined ? step.order : index,
          isActive: true,
          isRequired: step.isRequired !== false
        })
      );

      await this.stepRepository.save(stepRecords);
    }

    // Log the update
    await this.logAudit('template_updated', id, savedTemplate.name, userId, userName, 
      `Updated template '${savedTemplate.name}'`, {
        oldValues: this.sanitizeForLog(oldValues),
        newValues: this.sanitizeForLog(savedTemplate)
      });

    return this.mapToResponseDto(savedTemplate);
  }

  async deleteTemplate(id: string, userId: string, userName: string): Promise<void> {
    const template = await this.templateRepository.findOne({ where: { id } });

    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' not found`);
    }

    // Soft delete by setting isActive to false
    template.isActive = false;
    template.updatedBy = userId;
    await this.templateRepository.save(template);

    // Log the deletion
    await this.logAudit('template_deleted', id, template.name, userId, userName, 
      `Deleted template '${template.name}'`);
  }

  async getTemplate(id: string): Promise<TemplateResponseDto> {
    const template = await this.templateRepository.findOne({
      where: { id, isActive: true },
      relations: ['templateSteps']
    });

    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' not found`);
    }

    return this.mapToResponseDto(template);
  }

  async listTemplates(
    page: number = 1,
    limit: number = 20,
    search?: string,
    deviceType?: string,
    complexity?: 'low' | 'medium' | 'high'
  ): Promise<TemplateListResponseDto> {
    const offset = (page - 1) * limit;

    const queryBuilder = this.templateRepository.createQueryBuilder('template')
      .leftJoinAndSelect('template.templateSteps', 'steps')
      .where('template.isActive = :isActive', { isActive: true })
      .orderBy('template.updatedAt', 'DESC');

    if (search) {
      queryBuilder.andWhere(
        '(template.name ILIKE :search OR template.description ILIKE :search)',
        { search: `%${search}%` }
      );
    }

    if (deviceType) {
      queryBuilder.andWhere('template.deviceType = :deviceType', { deviceType });
    }

    if (complexity) {
      queryBuilder.andWhere("template.metadata->>'complexity' = :complexity", { complexity });
    }

    const [templates, total] = await queryBuilder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return {
      templates: templates.map(template => this.mapToResponseDto(template)),
      total,
      page,
      limit
    };
  }

  async validateTemplate(validateDto: ValidateTemplateDto): Promise<ValidationResultDto> {
    const errors: string[] = [];
    const warnings: string[] = [];
    let validStepsCount = 0;

    if (!validateDto.steps || validateDto.steps.length === 0) {
      errors.push('Template must have at least one step');
      return {
        isValid: false,
        errors,
        warnings,
        validStepsCount: 0,
        totalStepsCount: 0
      };
    }

    // Validate each step
    for (let i = 0; i < validateDto.steps.length; i++) {
      const step = validateDto.steps[i];
      const stepPrefix = `Step ${i + 1}`;

      if (!step.name || step.name.trim().length === 0) {
        errors.push(`${stepPrefix}: Name is required`);
      }

      if (!step.role || step.role.trim().length === 0) {
        errors.push(`${stepPrefix}: Role is required`);
      }

      if (step.triggerUrl && !this.isValidUrl(step.triggerUrl)) {
        errors.push(`${stepPrefix}: Invalid trigger URL format`);
      }

      if (!step.triggerUrl) {
        warnings.push(`${stepPrefix}: No trigger URL specified`);
      }

      if (step.order < 0) {
        errors.push(`${stepPrefix}: Order must be non-negative`);
      }

      // Check for duplicate step names
      const duplicateSteps = validateDto.steps.filter(s => s.name === step.name);
      if (duplicateSteps.length > 1) {
        errors.push(`${stepPrefix}: Duplicate step name '${step.name}'`);
      }

      // Check for valid step order sequence
      const orders = validateDto.steps.map(s => s.order).sort((a, b) => a - b);
      const expectedOrders = Array.from({ length: validateDto.steps.length }, (_, i) => i);
      if (JSON.stringify(orders) !== JSON.stringify(expectedOrders)) {
        warnings.push('Step orders should be sequential starting from 0');
      }

      if (errors.length === 0) {
        validStepsCount++;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      validStepsCount,
      totalStepsCount: validateDto.steps.length
    };
  }

  async activateTemplate(id: string, userId: string, userName: string): Promise<TemplateResponseDto> {
    const template = await this.templateRepository.findOne({ where: { id } });

    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' not found`);
    }

    template.isActive = true;
    template.updatedBy = userId;
    const savedTemplate = await this.templateRepository.save(template);

    await this.logAudit('template_activated', id, template.name, userId, userName, 
      `Activated template '${template.name}'`);

    return this.mapToResponseDto(savedTemplate);
  }

  async deactivateTemplate(id: string, userId: string, userName: string): Promise<TemplateResponseDto> {
    const template = await this.templateRepository.findOne({ where: { id } });

    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' not found`);
    }

    template.isActive = false;
    template.updatedBy = userId;
    const savedTemplate = await this.templateRepository.save(template);

    await this.logAudit('template_deactivated', id, template.name, userId, userName, 
      `Deactivated template '${template.name}'`);

    return this.mapToResponseDto(savedTemplate);
  }

  async getTemplatesByDeviceType(deviceType: string): Promise<TemplateResponseDto[]> {
    const templates = await this.templateRepository.find({
      where: { deviceType, isActive: true },
      relations: ['templateSteps'],
      order: { updatedAt: 'DESC' }
    });

    return templates.map(template => this.mapToResponseDto(template));
  }

  private mapToResponseDto(template: PolicyTemplate): TemplateResponseDto {
    return {
      id: template.id,
      name: template.name,
      description: template.description,
      deviceType: template.deviceType,
      steps: template.steps || [],
      metadata: template.metadata,
      isActive: template.isActive,
      stepsCount: template.stepsCount,
      isValid: template.isValid,
      createdBy: template.createdBy,
      updatedBy: template.updatedBy,
      createdAt: template.createdAt,
      updatedAt: template.updatedAt
    };
  }

  private async logAudit(
    action: any,
    templateId: string,
    templateName: string,
    userId: string,
    userName: string,
    description: string,
    details?: any
  ): Promise<void> {
    const auditLog = AuditLog.createTemplateLog(
      action,
      templateId,
      templateName,
      userId,
      userName,
      description,
      details
    );

    await this.auditLogRepository.save(auditLog);
  }

  private sanitizeForLog(obj: any): any {
    const sanitized = { ...obj };
    // Remove sensitive fields
    delete sanitized.templateSteps;
    return sanitized;
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return url.startsWith('http://') || url.startsWith('https://');
    } catch {
      return false;
    }
  }
} 