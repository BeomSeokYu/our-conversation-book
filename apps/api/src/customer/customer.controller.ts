import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CustomerAccessService } from './customer-access.service';

@Controller()
export class CustomerController {
  constructor(private readonly customerAccessService: CustomerAccessService) {}

  @Post('auth/register')
  register(
    @Body() body: { email?: string; password?: string; nickname?: string },
    @Headers('x-guest-session-token') guestSessionToken?: string,
  ) {
    return this.customerAccessService.register(body, guestSessionToken);
  }

  @Post('auth/login')
  async login(
    @Body() body: { email?: string; password?: string },
    @Headers('x-guest-session-token') guestSessionToken: string | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response?: Response,
  ) {
    const login = await this.customerAccessService.login(
      body,
      guestSessionToken,
      this.resolveAuthContext(request),
    );

    response?.cookie(
      this.customerAccessService.getRefreshCookieName(),
      login.refreshToken,
      this.customerAccessService.getRefreshCookieOptions(),
    );

    return {
      accessToken: login.accessToken,
      expiresAt: login.expiresAt,
      customer: login.customer,
      claimedGuestSession: login.claimedGuestSession,
    };
  }

  @Post('auth/refresh')
  @HttpCode(200)
  async refresh(
    @Headers('cookie') cookieHeader: string | undefined,
    @Req() request: Request,
    @Res({ passthrough: true }) response?: Response,
  ) {
    try {
      const refreshed = await this.customerAccessService.refresh(
        cookieHeader,
        this.resolveAuthContext(request),
      );

      response?.cookie(
        this.customerAccessService.getRefreshCookieName(),
        refreshed.refreshToken,
        this.customerAccessService.getRefreshCookieOptions(),
      );

      return {
        accessToken: refreshed.accessToken,
        expiresAt: refreshed.expiresAt,
        customer: refreshed.customer,
      };
    } catch (error) {
      response?.clearCookie(
        this.customerAccessService.getRefreshCookieName(),
        this.customerAccessService.getExpiredRefreshCookieOptions(),
      );
      throw error;
    }
  }

  @Post('auth/logout')
  @HttpCode(200)
  async logout(
    @Headers('cookie') cookieHeader: string | undefined,
    @Res({ passthrough: true }) response?: Response,
  ) {
    const result = await this.customerAccessService.logout(cookieHeader);

    response?.clearCookie(
      this.customerAccessService.getRefreshCookieName(),
      this.customerAccessService.getExpiredRefreshCookieOptions(),
    );

    return result;
  }

  @Get('auth/me')
  getSession(@Headers('authorization') authorization?: string) {
    return this.customerAccessService.getSession(authorization);
  }

  @Get('account/orders')
  getOrders(@Headers('authorization') authorization?: string) {
    return this.customerAccessService.getOrders(authorization);
  }

  @Post('orders/lookup')
  lookupGuestOrder(
    @Body()
    body: {
      orderUid?: string;
      orderNumber?: string;
      lookupCode?: string;
    },
  ) {
    return this.customerAccessService.lookupGuestOrder(body);
  }

  private resolveAuthContext(request: Request) {
    const forwardedFor = request.headers['x-forwarded-for'];
    const forwardedIp =
      typeof forwardedFor === 'string'
        ? forwardedFor.split(',')[0]?.trim()
        : Array.isArray(forwardedFor)
          ? forwardedFor[0]
          : null;

    return {
      userAgent: request.headers['user-agent'] ?? null,
      ip: forwardedIp || request.ip || null,
    };
  }
}
