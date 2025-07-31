import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import { LoggingModule } from '../common/logging/logging.module';
import { GetAppApiService } from '../auth/getapp-api.service';
import { WorkflowInstance } from './entities/workflow-instance.entity';
import { InstanceStep } from './entities/instance-step.entity';
import { PolicyTemplate } from './entities/policy-template.entity';
import { ProjectPolicy } from './entities/project-policy.entity';
import { AuditLog } from './entities/audit-log.entity';
import { WorkflowMapping } from './entities/workflow-mapping.entity';
import { WorkflowTemplate } from './entities/workflow-template.entity';
import { TemplateStep } from './entities/template-step.entity';
import { Role } from './entities/role.entity';
import { DeviceType } from './entities/device-type.entity';
import { PolicyDeviceMapping } from './entities/policy-device-mapping.entity';
import { VersionApproval } from './entities/version-approval.entity';

import { WorkflowService } from './workflow.service';
import { InstanceService } from './services/instance.service';
import { TemplateService } from './services/template.service';
import { AuditService } from './services/audit.service';
import { WebhookService } from './services/webhook.service';
import { N8nService } from './n8n.service';
import { ProjectPolicyService } from './services/project-policy.service';
import { WorkflowExecutionEngine } from './services/workflow-execution-engine.service';
import { MonitoringService } from './services/monitoring.service';
import { RoleManagementService } from './services/role-management.service';
import { DeviceTypeService } from './services/device-type.service';
import { VersionApprovalService } from './services/version-approval.service';

import { WorkflowController } from './workflow.controller';
import { TemplateController } from './controllers/template.controller';
import { InstanceController } from './controllers/instance.controller';
import { AuditController } from './controllers/audit.controller';
import { WebhookController } from './controllers/webhook.controller';
import { ExecutionController } from './controllers/execution.controller';
import { ProjectPolicyController } from './controllers/project-policy.controller';
import { AdminController } from './controllers/admin.controller';
import { ProjectOwnerController } from './controllers/project-owner.controller';
import { MonitoringController } from './controllers/monitoring.controller';
import { RoleManagementController } from './controllers/role-management.controller';
import { DeviceTypeController } from './controllers/device-type.controller';
import { VersionApprovalController } from './controllers/version-approval.controller';

@Module({
  imports: [
    AuthModule,
    LoggingModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1h' },
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([
      WorkflowInstance,
      InstanceStep,
      PolicyTemplate,
      ProjectPolicy,
      AuditLog,
      WorkflowMapping,
      WorkflowTemplate,
      TemplateStep,
      Role,
      DeviceType,
      PolicyDeviceMapping,
      VersionApproval,
    ]),
  ],
  controllers: [
    WorkflowController,
    TemplateController,
    InstanceController,
    AuditController,
    WebhookController,
    ExecutionController,
    ProjectPolicyController,
    AdminController,
    ProjectOwnerController,
    MonitoringController,
    RoleManagementController,
    DeviceTypeController,
    VersionApprovalController,
  ],
  providers: [
    WorkflowService,
    InstanceService,
    TemplateService,
    AuditService,
    WebhookService,
    N8nService,
    ProjectPolicyService,
    WorkflowExecutionEngine,
    MonitoringService,
    GetAppApiService,
    RoleManagementService,
    DeviceTypeService,
    VersionApprovalService,
  ],
  exports: [
    WorkflowService,
    InstanceService,
    TemplateService,
    AuditService,
    WebhookService,
    N8nService,
    ProjectPolicyService,
    WorkflowExecutionEngine,
    MonitoringService,
    RoleManagementService,
    DeviceTypeService,
    VersionApprovalService,
  ],
})
export class WorkflowModule {} 