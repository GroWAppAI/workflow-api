import { Injectable, Scope, LoggerService as NestLoggerService, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface LogContext {
  traceId?: string;
  userId?: string;
  correlationId?: string;
  requestId?: string;
  service?: string;
  method?: string;
  [key: string]: any;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  data?: any;
  error?: {
    name: string;
    message: string;
    stack?: string;
  };
}

@Injectable({ scope: Scope.TRANSIENT })
export class StructuredLogger implements NestLoggerService {
  private context: string = '';
  private logLevel: LogLevel;

  constructor(private configService: ConfigService) {
    this.logLevel = this.getLogLevel();
  }

  setContext(context: string) {
    this.context = context;
  }

  private getLogLevel(): LogLevel {
    const level = this.configService.get<string>('LOG_LEVEL', 'info').toLowerCase();
    const levels: { [key: string]: LogLevel } = {
      error: 'error',
      warn: 'warn',
      log: 'log',
      debug: 'debug',
      verbose: 'verbose'
    };
    return levels[level] || 'log';
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = ['error', 'warn', 'log', 'debug', 'verbose'];
    const currentIndex = levels.indexOf(this.logLevel);
    const messageIndex = levels.indexOf(level);
    return messageIndex <= currentIndex;
  }

  private formatLog(level: LogLevel, message: string, context?: LogContext, data?: any, error?: Error): StructuredLogEntry {
    const entry: StructuredLogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context: {
        service: this.context,
        ...context
      }
    };

    if (data !== undefined) {
      entry.data = typeof data === 'object' && data !== null ? data : { value: data };
    }

    if (error) {
      entry.error = {
        name: error.name,
        message: error.message,
        stack: error.stack
      };
    }

    return entry;
  }

  private output(entry: StructuredLogEntry) {
    const logString = JSON.stringify(entry, null, 0);
    
    // In production, output structured JSON
    if (this.configService.get('NODE_ENV') === 'production') {
      console.log(logString);
    } else {
      // In development, output human-readable format
      const timestamp = entry.timestamp.substring(11, 19);
      const context = entry.context?.service || 'App';
      const levelColor = this.getLevelColor(entry.level);
      const resetColor = '\x1b[0m';
      
      let output = `${levelColor}[${timestamp}] ${entry.level.toUpperCase().padEnd(7)} [${context}]${resetColor} ${entry.message}`;
      
      if (entry.data) {
        output += `\n  Data: ${JSON.stringify(entry.data, null, 2)}`;
      }
      
      if (entry.error) {
        output += `\n  Error: ${entry.error.name}: ${entry.error.message}`;
        if (entry.error.stack && entry.level === 'error') {
          output += `\n  Stack: ${entry.error.stack}`;
        }
      }
      
      console.log(output);
    }
  }

  private getLevelColor(level: LogLevel): string {
    const colors: Record<LogLevel, string> = {
      fatal: '\x1b[31m',   // Red
      error: '\x1b[31m',   // Red
      warn: '\x1b[33m',    // Yellow
      log: '\x1b[32m',     // Green
      debug: '\x1b[36m',   // Cyan
      verbose: '\x1b[35m'  // Magenta
    };
    return colors[level] || '\x1b[32m';
  }

  error(message: string, context?: LogContext, error?: Error, data?: any) {
    if (this.shouldLog('error')) {
      this.output(this.formatLog('error', message, context, data, error));
    }
  }

  warn(message: string, context?: LogContext, data?: any) {
    if (this.shouldLog('warn')) {
      this.output(this.formatLog('warn', message, context, data));
    }
  }

  log(message: string, context?: LogContext, data?: any) {
    if (this.shouldLog('log')) {
      this.output(this.formatLog('log', message, context, data));
    }
  }

  debug(message: string, context?: LogContext, data?: any) {
    if (this.shouldLog('debug')) {
      this.output(this.formatLog('debug', message, context, data));
    }
  }

  verbose(message: string, context?: LogContext, data?: any) {
    if (this.shouldLog('verbose')) {
      this.output(this.formatLog('verbose', message, context, data));
    }
  }

  // NestJS LoggerService interface methods
  fatal(message: any, ...optionalParams: any[]) {
    this.error(typeof message === 'string' ? message : JSON.stringify(message), { optionalParams });
  }
} 