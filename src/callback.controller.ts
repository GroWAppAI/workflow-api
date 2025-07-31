import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { Public } from './auth/public.decorator';

@Controller()
export class CallbackController {
  @Get('callback')
  @Public()
  async callback(
    @Query('code') code?: string,
    @Query('state') state?: string,
    @Query('error') error?: string,
    @Res() res?: Response,
  ) {
    // Redirect to the proper callback endpoint
    const redirectUrl = `/api/auth/keycloak/callback?code=${code}&state=${state || ''}`;
    if (res) {
      return res.redirect(redirectUrl);
    }
    return { redirect: redirectUrl };
  }
} 