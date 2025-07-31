import { Controller, Post, Get, Body, Query, UseGuards, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { WebhookService } from '../services/webhook.service';
import { GetAppSSOGuard } from '../../auth/getapp-sso.guard';
import { User } from '../../auth/user.decorator';
import { Public } from '../../auth/public.decorator';
import { WebhookValidationDto, WebhookValidationResponseDto } from '../dto/audit.dto';

interface UserInfo {
  id: string;
  name: string;
  email: string;
  roles: string[];
}

@ApiTags('Webhook Validation')
@Controller('webhooks')
@UseGuards(GetAppSSOGuard)
@ApiBearerAuth()
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Post('validate')
  @Public()
  @ApiOperation({ 
    summary: 'Validate webhook connectivity',
    description: 'Tests webhook endpoint connectivity by making an HTTP request and validating the response. Supports GET, POST, PUT, and HEAD methods with custom headers and payloads.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Webhook validation completed (check isValid field for result)',
    type: WebhookValidationResponseDto 
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid validation request' 
  })
  async validateWebhook(
    @Body() validationDto: WebhookValidationDto,
    @User() user?: UserInfo
  ): Promise<WebhookValidationResponseDto> {
    const userId = user?.id || 'test-user';
    const userName = user?.name || 'Test User';
    return this.webhookService.validateWebhook(validationDto, userId, userName);
  }

  @Post('validate/batch')
  @ApiOperation({ 
    summary: 'Validate multiple webhooks',
    description: 'Validates multiple webhook endpoints in parallel, useful for testing all webhooks in a template or across multiple templates.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Batch webhook validation completed',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Webhook identifier' },
          result: { $ref: '#/components/schemas/WebhookValidationResponseDto' }
        }
      }
    }
  })
  @ApiResponse({ 
    status: HttpStatus.BAD_REQUEST, 
    description: 'Invalid batch validation request' 
  })
  async validateMultipleWebhooks(
    @Body() webhooks: { name: string; url: string; method?: string }[],
    @User() user: UserInfo
  ): Promise<{ name: string; result: WebhookValidationResponseDto }[]> {
    return this.webhookService.validateMultipleWebhooks(webhooks, user.id, user.name);
  }

  @Get('history')
  @ApiOperation({ 
    summary: 'Get webhook validation history',
    description: 'Retrieves historical webhook validation attempts with optional filtering by URL. Useful for monitoring webhook reliability over time.'
  })
  @ApiQuery({ name: 'url', required: false, description: 'Filter by specific webhook URL' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (default: 50)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Webhook validation history retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        validations: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              url: { type: 'string' },
              method: { type: 'string' },
              isValid: { type: 'boolean' },
              statusCode: { type: 'number' },
              responseTime: { type: 'number' },
              message: { type: 'string' },
              timestamp: { type: 'string', format: 'date-time' },
              userId: { type: 'string' },
              userName: { type: 'string' }
            }
          }
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' }
      }
    }
  })
  async getValidationHistory(
    @Query('url') url?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number
  ): Promise<{
    validations: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.webhookService.getWebhookValidationHistory(url, page, limit);
  }

  @Post('test/template')
  @ApiOperation({ 
    summary: 'Test all webhooks in a template',
    description: 'Validates all webhook URLs defined in a specific policy template, providing a comprehensive connectivity report.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Template webhooks tested successfully',
    schema: {
      type: 'object',
      properties: {
        templateId: { type: 'string' },
        templateName: { type: 'string' },
        totalWebhooks: { type: 'number' },
        validWebhooks: { type: 'number' },
        invalidWebhooks: { type: 'number' },
        results: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              stepName: { type: 'string' },
              url: { type: 'string' },
              result: { $ref: '#/components/schemas/WebhookValidationResponseDto' }
            }
          }
        }
      }
    }
  })
  async testTemplateWebhooks(
    @Body() body: { templateId: string },
    @User() user: UserInfo
  ): Promise<{
    templateId: string;
    templateName: string;
    totalWebhooks: number;
    validWebhooks: number;
    invalidWebhooks: number;
    results: { stepName: string; url: string; result: WebhookValidationResponseDto }[];
  }> {
    // This would integrate with the template service to get webhook URLs
    // For now, return a placeholder response
    return {
      templateId: body.templateId,
      templateName: 'Template Name',
      totalWebhooks: 0,
      validWebhooks: 0,
      invalidWebhooks: 0,
      results: []
    };
  }

  @Post('test/connectivity')
  @ApiOperation({ 
    summary: 'Quick connectivity test',
    description: 'Performs a quick HEAD request to test basic connectivity without sending payload data. Useful for initial endpoint verification.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Connectivity test completed',
    type: WebhookValidationResponseDto 
  })
  async testConnectivity(
    @Body() body: { url: string },
    @User() user: UserInfo
  ): Promise<WebhookValidationResponseDto> {
    return this.webhookService.validateWebhook({
      url: body.url,
      method: 'HEAD',
      timeout: 3000
    }, user.id, user.name);
  }

  @Get('stats')
  @ApiOperation({ 
    summary: 'Get webhook validation statistics',
    description: 'Provides statistical overview of webhook validations including success rates, average response times, and failure patterns.'
  })
  @ApiQuery({ name: 'days', required: false, description: 'Days to include in statistics (default: 7)' })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Webhook statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalValidations: { type: 'number' },
        successfulValidations: { type: 'number' },
        failedValidations: { type: 'number' },
        successRate: { type: 'number' },
        averageResponseTime: { type: 'number' },
        commonErrors: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              errorCode: { type: 'string' },
              count: { type: 'number' },
              percentage: { type: 'number' }
            }
          }
        },
        topSlowWebhooks: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              url: { type: 'string' },
              averageResponseTime: { type: 'number' },
              validationCount: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async getWebhookStats(@Query('days') days?: number): Promise<{
    totalValidations: number;
    successfulValidations: number;
    failedValidations: number;
    successRate: number;
    averageResponseTime: number;
    commonErrors: { errorCode: string; count: number; percentage: number }[];
    topSlowWebhooks: { url: string; averageResponseTime: number; validationCount: number }[];
  }> {
    // This would calculate statistics from the validation history
    // For now, return placeholder data
    return {
      totalValidations: 0,
      successfulValidations: 0,
      failedValidations: 0,
      successRate: 0,
      averageResponseTime: 0,
      commonErrors: [],
      topSlowWebhooks: []
    };
  }

  @Get('health')
  @Public()
  @ApiOperation({ 
    summary: 'Get webhook service health status',
    description: 'Returns the health status of the webhook service'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Webhook service health status',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'healthy' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'webhook-service' },
        version: { type: 'string', example: '1.0.0' }
      }
    }
  })
  async getHealth() {
    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      service: 'webhook-service',
      version: '1.0.0'
    };
  }

  @Post('health-check')
  @Public()
  @ApiOperation({ 
    summary: 'Perform webhook health check',
    description: 'Performs comprehensive health checks on webhook endpoints including connectivity, response time, status codes, and payload support.'
  })
  @ApiResponse({ 
    status: HttpStatus.OK, 
    description: 'Health check completed successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        isHealthy: { type: 'boolean' },
        checks: {
          type: 'object',
          properties: {
            connectivity: { type: 'boolean' },
            responseTime: { type: 'boolean' },
            statusCode: { type: 'boolean' },
            payloadSupport: { type: 'boolean' }
          }
        },
        metrics: {
          type: 'object',
          properties: {
            responseTime: { type: 'number' },
            statusCode: { type: 'number' },
            uptime: { type: 'number' }
          }
        },
        recommendations: {
          type: 'array',
          items: { type: 'string' }
        }
      }
    }
  })
  async performHealthCheck(
    @Body() body: { url: string; expectedStatusCode?: number; maxResponseTime?: number },
    @User() user?: UserInfo
  ): Promise<{
    url: string;
    isHealthy: boolean;
    checks: {
      connectivity: boolean;
      responseTime: boolean;
      statusCode: boolean;
      payloadSupport: boolean;
    };
    metrics: {
      responseTime: number;
      statusCode: number;
      uptime: number;
    };
    recommendations: string[];
  }> {
    const userId = user?.id || 'test-user';
    const userName = user?.name || 'Test User';
    return this.webhookService.performHealthCheck(body, userId, userName);
  }
} 