import { Injectable } from '@nestjs/common';
import { HeuristicConversationPlannerService } from './heuristic-conversation-planner.service';
import { LiveConversationPlannerService } from './live-conversation-planner.service';
import type {
  ConversationPlanner,
  ConversationPlannerImplementation,
  ConversationPlannerMode,
  ConversationPlanningArtifacts,
} from './conversation-planner.types';
import type { ParsedKakaoExport } from '../kakao-import/kakao-export.types';

@Injectable()
export class ConversationPlannerRuntimeService {
  constructor(
    private readonly heuristicConversationPlannerService: HeuristicConversationPlannerService,
    private readonly liveConversationPlannerService: LiveConversationPlannerService,
  ) {}

  async planConversation(
    parsed: ParsedKakaoExport,
  ): Promise<ConversationPlanningArtifacts> {
    const mode = this.resolveMode();

    if (mode.effective === 'heuristic') {
      return this.heuristicConversationPlannerService.planConversation(parsed);
    }

    try {
      return await this.liveConversationPlannerService.planConversation(parsed);
    } catch {
      return this.heuristicConversationPlannerService.planConversation(parsed);
    }
  }

  resolveMode(): ConversationPlannerMode {
    const configured = (process.env.CONVERSATION_PLANNER_MODE ??
      'auto') as ConversationPlannerMode['configured'];

    if (configured === 'heuristic') {
      return { configured, effective: 'heuristic' };
    }

    if (configured === 'live') {
      return {
        configured,
        effective: process.env.OPENAI_API_KEY ? 'live' : 'heuristic',
      };
    }

    return {
      configured: 'auto',
      effective: process.env.OPENAI_API_KEY ? 'live' : 'heuristic',
    };
  }

  getPlanner(
    effective: ConversationPlannerImplementation = this.resolveMode().effective,
  ): ConversationPlanner {
    return effective === 'live'
      ? this.liveConversationPlannerService
      : this.heuristicConversationPlannerService;
  }
}
