import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { BookCreationController } from './book-creation/book-creation.controller';
import { BookCreationJobService } from './book-creation/book-creation-job.service';
import { BookPrintRuntimeService } from './bookprint/bookprint-runtime.service';
import { ConversationPlannerRuntimeService } from './conversation-planner/conversation-planner-runtime.service';
import { HeuristicConversationPlannerService } from './conversation-planner/heuristic-conversation-planner.service';
import { LiveConversationPlannerService } from './conversation-planner/live-conversation-planner.service';
import { DemoBookPrintClient } from './bookprint/demo-bookprint.client';
import { LiveBookPrintClient } from './bookprint/live-bookprint.client';
import { CustomerController } from './customer/customer.controller';
import { CustomerAccessService } from './customer/customer-access.service';
import { CustomerOrderProjectionService } from './customer/customer-order-projection.service';
import { EpisodeGroupingService } from './episodes/episode-grouping.service';
import { KakaoExportParserService } from './kakao-import/kakao-export-parser.service';
import { KakaoRawSourceService } from './kakao-import/kakao-raw-source.service';
import { OrderingActionsController } from './ordering-actions/ordering-actions.controller';
import { OrderingActionsService } from './ordering-actions/ordering-actions.service';
import { PrismaService } from './prisma/prisma.service';
import { BookprintWebhookController } from './webhooks/bookprint-webhook.controller';
import { BookprintWebhookService } from './webhooks/bookprint-webhook.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['../../.env', '.env'],
    }),
  ],
  controllers: [
    AppController,
    BookCreationController,
    CustomerController,
    OrderingActionsController,
    BookprintWebhookController,
  ],
  providers: [
    AppService,
    BookCreationJobService,
    BookPrintRuntimeService,
    ConversationPlannerRuntimeService,
    CustomerAccessService,
    CustomerOrderProjectionService,
    DemoBookPrintClient,
    EpisodeGroupingService,
    HeuristicConversationPlannerService,
    KakaoExportParserService,
    KakaoRawSourceService,
    LiveConversationPlannerService,
    LiveBookPrintClient,
    OrderingActionsService,
    BookprintWebhookService,
    PrismaService,
  ],
})
export class AppModule {}
