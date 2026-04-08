import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service';
import { ConversationPlannerRuntimeService } from './conversation-planner/conversation-planner-runtime.service';
import { KakaoExportParserService } from './kakao-import/kakao-export-parser.service';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly conversationPlannerRuntimeService: ConversationPlannerRuntimeService,
    private readonly kakaoExportParserService: KakaoExportParserService,
  ) {}

  @Get()
  getIndex() {
    return {
      service: 'our-conversation-book-api',
      status: 'ready',
      health: '/api/health',
      customerAccess: {
        memberRegister: '/api/auth/register',
        memberLogin: '/api/auth/login',
        memberRefresh: '/api/auth/refresh',
        memberLogout: '/api/auth/logout',
        guestOrderLookup: '/api/orders/lookup',
        memberSession: '/api/auth/me',
        memberOrders: '/api/account/orders',
      },
    };
  }

  @Get('health')
  getHealth() {
    return this.appService.getHealth();
  }

  @Post('uploads/kakao/preview')
  async getKakaoUploadPreview(
    @Body()
    body: {
      fileName?: string;
      content?: string;
      format?: 'txt' | 'csv';
    },
  ) {
    const parsed = this.kakaoExportParserService.parse({
      fileName: body.fileName,
      content: body.content ?? '',
      format: body.format,
    });
    const planning =
      await this.conversationPlannerRuntimeService.planConversation(parsed);

    return {
      implementation: planning.implementation,
      product: planning.product,
      parsed: {
        ...planning.parsed,
        metadata: parsed.metadata,
        episodes: planning.parsed.episodes.map((episode) => ({
          episodeDate: episode.episodeDate,
          messageCount: episode.messageCount,
          estimatedPageCount: episode.estimatedPageCount,
        })),
      },
      assemblyDraft: planning.assemblyDraft,
      validation: planning.validation,
    };
  }
}
