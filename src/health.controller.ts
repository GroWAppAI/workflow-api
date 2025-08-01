import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from './auth/public.decorator';

@Controller()
@ApiTags('Health')
export class HealthController {
  @Get('health')
  @Public()
  @ApiOperation({ 
    summary: 'Get application health status',
    description: 'Returns the basic health status of the application'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Application health status',
    schema: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' },
        timestamp: { type: 'string', format: 'date-time' },
        service: { type: 'string', example: 'getapp-workflows-api' },
        version: { type: 'string', example: '1.0.0' }
      }
    }
  })
  async getHealth() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'getapp-workflows-api',
      version: '1.0.0'
    };
  }
} 