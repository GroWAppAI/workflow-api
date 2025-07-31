import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthContextService } from './auth-context.service';
import { AuthController } from './auth.controller';
import { GetAppApiService } from './getapp-api.service';
import { GetAppSSOGuard } from './getapp-sso.guard';
import { JwtAuthGuard } from './jwt.guard';
import { KeycloakSSOService } from './keycloak-sso.service';
import { PermissionsService } from './permissions.service';
import { PermissionGuard } from './permission.guard';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: '1h' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthContextService,
    GetAppApiService,
    GetAppSSOGuard,
    JwtAuthGuard,
    KeycloakSSOService,
    PermissionsService,
    PermissionGuard,
  ],
  exports: [
    AuthContextService,
    GetAppApiService,
    GetAppSSOGuard,
    JwtAuthGuard,
    KeycloakSSOService,
    PermissionsService,
    PermissionGuard,
    JwtModule,
  ],
})
export class AuthModule {} 