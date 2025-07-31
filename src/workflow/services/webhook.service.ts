import { Injectable, HttpException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { WebhookValidationDto, WebhookValidationResponseDto } from '../dto/audit.dto';
import axios, { AxiosResponse, AxiosError } from 'axios';

@Injectable()
export class WebhookService {
  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  async validateWebhook(validationDto: WebhookValidationDto, userId?: string, userName?: string): Promise<WebhookValidationResponseDto> {
    const startTime = Date.now();
    const { url, method = 'POST', headers = {}, payload, timeout = 5000 } = validationDto;

    try {
      // Validate URL format
      if (!this.isValidUrl(url)) {
        return this.createFailureResponse(
          'Invalid URL format',
          400,
          0,
          'URL_INVALID',
          'The provided URL is not in a valid format'
        );
      }

      // Set default headers
      const requestHeaders = {
        'Content-Type': 'application/json',
        'User-Agent': 'GetApp-Workflow-Validator/1.0',
        ...headers
      };

      // Prepare request config
      const requestConfig: any = {
        method: method.toLowerCase(),
        url,
        headers: requestHeaders,
        timeout,
        validateStatus: () => true, // Don't throw on HTTP error status codes
        maxRedirects: 3
      };

      // Add payload for POST/PUT requests
      if ((method === 'POST' || method === 'PUT') && payload) {
        requestConfig.data = payload;
      }

      // Make the request
      const response: AxiosResponse = await axios(requestConfig);
      const responseTime = Date.now() - startTime;

      // Determine if the response is successful
      const isValid = response.status >= 200 && response.status < 400;
      
      // Prepare response body (limit to first 1000 characters for logging)
      const responseBody = this.truncateString(
        typeof response.data === 'string' ? response.data : JSON.stringify(response.data),
        1000
      );

      const validationResponse: WebhookValidationResponseDto = {
        isValid,
        statusCode: response.status,
        responseTime,
        message: isValid 
          ? `Webhook validation successful (${response.status} ${response.statusText})`
          : `Webhook returned error status: ${response.status} ${response.statusText}`,
        headers: this.sanitizeHeaders(response.headers),
        body: responseBody
      };

      // Add error details for unsuccessful responses
      if (!isValid) {
        validationResponse.error = {
          code: `HTTP_${response.status}`,
          message: response.statusText || 'HTTP Error',
          details: {
            status: response.status,
            statusText: response.statusText,
            url,
            method
          }
        };
      }

      // Log the validation attempt
      await this.logValidationAttempt(
        url,
        method,
        isValid,
        response.status,
        responseTime,
        userId,
        userName,
        validationResponse.error
      );

      return validationResponse;

    } catch (error) {
      const responseTime = Date.now() - startTime;
      
      if (axios.isAxiosError(error)) {
        return this.handleAxiosError(error, responseTime, url, method, userId, userName);
      } else {
        return this.handleGenericError(error, responseTime, url, method, userId, userName);
      }
    }
  }

  async validateMultipleWebhooks(
    webhooks: { name: string; url: string; method?: string }[], 
    userId?: string, 
    userName?: string
  ): Promise<{ name: string; result: WebhookValidationResponseDto }[]> {
    const results = await Promise.allSettled(
      webhooks.map(async (webhook) => ({
        name: webhook.name,
        result: await this.validateWebhook({
          url: webhook.url,
          method: webhook.method as any || 'POST'
        }, userId, userName)
      }))
    );

    return results.map((result, index) => {
      if (result.status === 'fulfilled') {
        return result.value;
      } else {
        return {
          name: webhooks[index].name,
          result: this.createFailureResponse(
            'Validation failed with unknown error',
            0,
            0,
            'VALIDATION_ERROR',
            result.reason?.message || 'Unknown error occurred'
          )
        };
      }
    });
  }

  async getWebhookValidationHistory(
    url?: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{
    validations: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const offset = (page - 1) * limit;

    const queryBuilder = this.auditLogRepository.createQueryBuilder('log')
      .where('log.action = :action', { action: 'webhook_triggered' })
      .orWhere('log.action = :failedAction', { failedAction: 'webhook_failed' })
      .orderBy('log.createdAt', 'DESC');

    if (url) {
      queryBuilder.andWhere("log.details->>'webhookUrl' = :url", { url });
    }

    const [logs, total] = await queryBuilder
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    const validations = logs.map(log => ({
      id: log.id,
      url: log.details?.webhookUrl,
      method: log.details?.method || 'POST',
      isValid: log.action === 'webhook_triggered',
      statusCode: log.details?.statusCode,
      responseTime: log.details?.responseTime,
      message: log.description,
      timestamp: log.createdAt,
      userId: log.userId,
      userName: log.userName
    }));

    return {
      validations,
      total,
      page,
      limit
    };
  }

  async performHealthCheck(
    body: { url: string; expectedStatusCode?: number; maxResponseTime?: number },
    userId?: string,
    userName?: string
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
    const { url, expectedStatusCode = 200, maxResponseTime = 5000 } = body;

    // Perform multiple validation tests
    const connectivityTest = await this.validateWebhook({
      url,
      method: 'HEAD'
    }, userId, userName);

    const payloadTest = await this.validateWebhook({
      url,
      method: 'POST',
      payload: { test: true, timestamp: new Date().toISOString() }
    }, userId, userName);

    const checks = {
      connectivity: connectivityTest.isValid,
      responseTime: connectivityTest.responseTime <= maxResponseTime,
      statusCode: connectivityTest.statusCode === expectedStatusCode,
      payloadSupport: payloadTest.isValid
    };

    const isHealthy = Object.values(checks).every(check => check);

    const recommendations: string[] = [];
    if (!checks.connectivity) {
      recommendations.push('Check if the webhook endpoint is accessible and properly configured');
    }
    if (!checks.responseTime) {
      recommendations.push(`Improve response time - current: ${connectivityTest.responseTime}ms, expected: <${maxResponseTime}ms`);
    }
    if (!checks.statusCode) {
      recommendations.push(`Webhook returns unexpected status code: ${connectivityTest.statusCode}, expected: ${expectedStatusCode}`);
    }
    if (!checks.payloadSupport) {
      recommendations.push('Webhook may not properly handle POST requests with JSON payload');
    }

    return {
      url,
      isHealthy,
      checks,
      metrics: {
        responseTime: connectivityTest.responseTime,
        statusCode: connectivityTest.statusCode,
        uptime: isHealthy ? 100 : 0 // Simplified uptime calculation
      },
      recommendations
    };
  }

  private async handleAxiosError(
    error: AxiosError,
    responseTime: number,
    url: string,
    method: string,
    userId?: string,
    userName?: string
  ): Promise<WebhookValidationResponseDto> {
    let validationResponse: WebhookValidationResponseDto;

    if (error.response) {
      // Server responded with error status
      const responseBody = this.truncateString(
        typeof error.response.data === 'string' 
          ? error.response.data 
          : JSON.stringify(error.response.data),
        1000
      );

      validationResponse = {
        isValid: false,
        statusCode: error.response.status,
        responseTime,
        message: `Webhook returned error: ${error.response.status} ${error.response.statusText}`,
        headers: this.sanitizeHeaders(error.response.headers),
        body: responseBody,
        error: {
          code: `HTTP_${error.response.status}`,
          message: error.response.statusText || 'HTTP Error',
          details: {
            status: error.response.status,
            statusText: error.response.statusText,
            url,
            method
          }
        }
      };
    } else if (error.request) {
      // Request was made but no response received
      validationResponse = {
        isValid: false,
        statusCode: 0,
        responseTime,
        message: 'No response received from webhook endpoint',
        headers: {},
        body: '',
        error: {
          code: 'NO_RESPONSE',
          message: 'The request was made but no response was received',
          details: {
            timeout: error.code === 'ECONNABORTED',
            url,
            method,
            errorCode: error.code
          }
        }
      };
    } else {
      // Request setup error
      validationResponse = {
        isValid: false,
        statusCode: 0,
        responseTime,
        message: `Request setup error: ${(error as any).message}`,
        headers: {},
        body: '',
        error: {
          code: 'REQUEST_ERROR',
          message: (error as any).message,
          details: {
            url,
            method,
            errorCode: error.code
          }
        }
      };
    }

    // Log the failed validation
    await this.logValidationAttempt(
      url,
      method,
      false,
      validationResponse.statusCode,
      responseTime,
      userId,
      userName,
      validationResponse.error
    );

    return validationResponse;
  }

  private async handleGenericError(
    error: any,
    responseTime: number,
    url: string,
    method: string,
    userId?: string,
    userName?: string
  ): Promise<WebhookValidationResponseDto> {
    const validationResponse = this.createFailureResponse(
      `Unexpected error: ${(error as any).message || 'Unknown error'}`,
      0,
      responseTime,
      'UNKNOWN_ERROR',
      (error as any).message || 'An unexpected error occurred during webhook validation'
    );

    // Log the failed validation
    await this.logValidationAttempt(
      url,
      method,
      false,
      0,
      responseTime,
      userId,
      userName,
      validationResponse.error
    );

    return validationResponse;
  }

  private createFailureResponse(
    message: string,
    statusCode: number,
    responseTime: number,
    errorCode: string,
    errorMessage: string
  ): WebhookValidationResponseDto {
    return {
      isValid: false,
      statusCode,
      responseTime,
      message,
      headers: {},
      body: '',
      error: {
        code: errorCode,
        message: errorMessage,
        details: {}
      }
    };
  }

  private async logValidationAttempt(
    url: string,
    method: string,
    isValid: boolean,
    statusCode: number,
    responseTime: number,
    userId?: string,
    userName?: string,
    error?: any
  ): Promise<void> {
    const action = isValid ? 'webhook_triggered' : 'webhook_failed';
    const description = isValid 
      ? `Webhook validation successful: ${method} ${url}`
      : `Webhook validation failed: ${method} ${url}`;

    const auditLog = this.auditLogRepository.create({
      action: action as any,
      description,
      context: {
        webhookUrl: url
      },
      details: {
        webhookUrl: url,
        method,
        statusCode,
        responseTime,
        isValid,
        error: error || undefined
      },
      userId: userId || 'system',
      userName: userName || 'System',
      userRole: 'system',
      severity: isValid ? 'success' : 'error'
    });

    await this.auditLogRepository.save(auditLog);
  }

  private isValidUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }

  private sanitizeHeaders(headers: any): Record<string, string> {
    const sanitized: Record<string, string> = {};
    
    // Only include safe headers for logging
    const safeHeaders = [
      'content-type', 'content-length', 'server', 'date', 
      'cache-control', 'expires', 'etag', 'last-modified'
    ];

    Object.keys(headers || {}).forEach(key => {
      if (safeHeaders.includes(key.toLowerCase())) {
        sanitized[key] = String(headers[key]);
      }
    });

    return sanitized;
  }

  private truncateString(str: string, maxLength: number): string {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength) + '... (truncated)';
  }
} 