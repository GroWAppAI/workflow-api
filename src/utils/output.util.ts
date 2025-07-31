import chalk from 'chalk';
import { table } from 'table';
import { ConfigService } from '../services/config.service';

export class OutputUtil {
  private configService: ConfigService;

  constructor(configService: ConfigService) {
    this.configService = configService;
  }

  success(message: string): void {
    console.log(chalk.green(`✅ ${message}`));
  }

  error(message: string): void {
    console.error(chalk.red(`❌ ${message}`));
  }

  warning(message: string): void {
    console.log(chalk.yellow(`⚠️  ${message}`));
  }

  info(message: string): void {
    console.log(chalk.blue(`ℹ️  ${message}`));
  }

  debug(message: string): void {
    if (process.env.DEBUG) {
      console.log(chalk.gray(`🔍 ${message}`));
    }
  }

  print(data: any, format?: 'json' | 'table' | 'csv'): void {
    const outputFormat = format || this.configService.getOutputFormat();
    
    switch (outputFormat) {
      case 'json':
        this.printJson(data);
        break;
      case 'table':
        this.printTable(data);
        break;
      case 'csv':
        this.printCsv(data);
        break;
      default:
        this.printJson(data);
    }
  }

  private printJson(data: any): void {
    console.log(JSON.stringify(data, null, 2));
  }

  private printTable(data: any): void {
    if (Array.isArray(data)) {
      if (data.length === 0) {
        console.log('No data found');
        return;
      }

      // Handle array of objects
      if (typeof data[0] === 'object' && data[0] !== null) {
        const headers = Object.keys(data[0]);
        const rows = data.map(item => 
          headers.map(header => {
            const value = item[header];
            if (value === null || value === undefined) {
              return 'N/A';
            }
            if (typeof value === 'object') {
              return JSON.stringify(value);
            }
            return String(value);
          })
        );

        const tableData = [headers, ...rows];
        console.log(table(tableData));
      } else {
        // Handle array of primitives
        const tableData = [['Index', 'Value'], ...data.map((item, index) => [index, String(item)])];
        console.log(table(tableData));
      }
    } else if (typeof data === 'object' && data !== null) {
      const rows = Object.entries(data).map(([key, value]) => [
        key,
        typeof value === 'object' ? JSON.stringify(value) : String(value)
      ]);
      
      const tableData = [['Property', 'Value'], ...rows];
      console.log(table(tableData));
    } else {
      console.log(data);
    }
  }

  private printCsv(data: any): void {
    if (Array.isArray(data)) {
      if (data.length === 0) {
        console.log('No data found');
        return;
      }

      // Handle array of objects
      if (typeof data[0] === 'object' && data[0] !== null) {
        const headers = Object.keys(data[0]);
        console.log(headers.join(','));
        
        data.forEach(item => {
          const row = headers.map(header => {
            const value = item[header];
            if (value === null || value === undefined) {
              return '';
            }
            if (typeof value === 'object') {
              return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
            }
            return `"${String(value).replace(/"/g, '""')}"`;
          });
          console.log(row.join(','));
        });
      } else {
        // Handle array of primitives
        console.log('Index,Value');
        data.forEach((item, index) => {
          console.log(`${index},"${String(item).replace(/"/g, '""')}"`);
        });
      }
    } else if (typeof data === 'object' && data !== null) {
      console.log('Property,Value');
      Object.entries(data).forEach(([key, value]) => {
        const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
        console.log(`"${key}","${stringValue.replace(/"/g, '""')}"`);
      });
    } else {
      console.log(data);
    }
  }

  printResponse(response: any): void {
    if (response.status >= 200 && response.status < 300) {
      this.success(`Request successful (${response.status})`);
      if (response.data) {
        this.print(response.data);
      }
    } else {
      this.error(`Request failed (${response.status}): ${response.message}`);
      if (response.data) {
        this.print(response.data);
      }
    }
  }

  printError(error: any): void {
    if (error.status === 401) {
      this.error('Authentication required. Please login first.');
    } else if (error.status === 403) {
      this.error('Access denied. Insufficient permissions.');
    } else if (error.status === 404) {
      this.error('Resource not found.');
    } else if (error.status === 500) {
      this.error('Internal server error.');
    } else if (error.status === 0) {
      this.error('Network error. Please check your connection.');
    } else {
      this.error(`Request failed: ${error.message}`);
    }
  }

  printHelp(command: string, description: string, options?: string[]): void {
    console.log(chalk.cyan(`\n${command}`));
    console.log(chalk.gray(description));
    
    if (options && options.length > 0) {
      console.log(chalk.yellow('\nOptions:'));
      options.forEach(option => {
        console.log(`  ${option}`);
      });
    }
    
    console.log('');
  }

  printProgress(message: string): void {
    process.stdout.write(chalk.blue(`⏳ ${message}... `));
  }

  clearProgress(): void {
    process.stdout.write('\r');
    process.stdout.write(' '.repeat(50));
    process.stdout.write('\r');
  }

  printBanner(): void {
    console.log(chalk.cyan(`
╔══════════════════════════════════════════════════════════════╗
║                    NestJS API CLI Tool                       ║
║                                                              ║
║  A comprehensive CLI for managing NestJS workflow APIs       ║
║                                                              ║
║  Version: 1.0.0                                             ║
║  Author: GetApp Workflows Team                              ║
╚══════════════════════════════════════════════════════════════╝
    `));
  }

  printVersion(): void {
    console.log(chalk.cyan('NestJS API CLI Tool v1.0.0'));
  }
} 