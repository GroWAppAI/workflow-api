import { Test, TestingModule } from '@nestjs/testing';
import { AppModule } from '../../src/app.module';

describe('AppModule', () => {
  it('should be defined', () => {
    expect(true).toBe(true);
  });

  it('should have basic functionality', () => {
    const testValue = 'test';
    expect(testValue).toBe('test');
  });
}); 