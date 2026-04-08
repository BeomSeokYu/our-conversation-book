import { EpisodeGroupingService } from '../episodes/episode-grouping.service';
import { HeuristicConversationPlannerService } from './heuristic-conversation-planner.service';
import type { ParsedKakaoExport } from '../kakao-import/kakao-export.types';

describe('HeuristicConversationPlannerService', () => {
  it('splits long same-day conversations into multiple planning scenes', async () => {
    const service = new HeuristicConversationPlannerService(
      new EpisodeGroupingService(),
    );
    const parsed: ParsedKakaoExport = {
      provider: 'kakao',
      format: 'txt',
      metadata: {
        conversationTitle: '민아 님과 카카오톡 대화',
        exportedAt: null,
      },
      messages: [
        {
          id: 'msg-01',
          speaker: '민아',
          sentAt: '2026-03-14T09:00:00+09:00',
          text: '오늘 아침에 문득 네 생각이 났어.',
          kind: 'text',
          source: { format: 'txt', line: 1 },
        },
        {
          id: 'msg-02',
          speaker: '도윤',
          sentAt: '2026-03-14T09:03:00+09:00',
          text: '나도 그 말 하려던 참이었어.',
          kind: 'text',
          source: { format: 'txt', line: 2 },
        },
        {
          id: 'msg-03',
          speaker: '민아',
          sentAt: '2026-03-14T09:06:00+09:00',
          text: '어제 산책길 이야기를 다시 꺼내고 싶었거든.',
          kind: 'text',
          source: { format: 'txt', line: 3 },
        },
        {
          id: 'msg-04',
          speaker: '민아',
          sentAt: '2026-03-14T18:40:00+09:00',
          text: '저녁이 되니까 카페 창가 자리도 같이 떠올랐어.',
          kind: 'text',
          source: { format: 'txt', line: 4 },
        },
        {
          id: 'msg-05',
          speaker: '도윤',
          sentAt: '2026-03-14T18:42:00+09:00',
          text: '그때 네가 적어둔 문장을 아직도 저장해뒀지.',
          kind: 'text',
          source: { format: 'txt', line: 5 },
        },
        {
          id: 'msg-06',
          speaker: '민아',
          sentAt: '2026-03-14T18:45:00+09:00',
          text: '이번엔 그 대화를 책처럼 남겨보면 좋겠다는 생각도 했어.',
          kind: 'text',
          source: { format: 'txt', line: 6 },
        },
      ],
    };

    const result = await service.planConversation(parsed);

    expect(result.implementation).toBe('heuristic');
    expect(result.parsed.episodes).toHaveLength(1);
    expect(result.assemblyDraft.episodesPreview).toHaveLength(2);
    expect(result.assemblyDraft.contentPlan[0]).toMatchObject({
      suggestedContentTemplate: 'diary-long-text',
      contentTitle: '오늘 아침에 문득 네 생각이 났어.',
    });
    expect(result.assemblyDraft.contentPlan[0]?.contentBody).toContain('민아:');
    expect(result.assemblyDraft.contentPlan[0]?.contentBody).toContain('도윤:');
    expect(result.validation.estimatedPageCount).toBeGreaterThan(0);
  });
});
