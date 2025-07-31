import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StructuredLogger } from './logger.service';

@Module({
  imports: [ConfigModule],
  providers: [StructuredLogger],
  exports: [StructuredLogger],
})
export class LoggingModule {} 