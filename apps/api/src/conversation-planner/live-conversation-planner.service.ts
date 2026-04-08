import { Injectable } from '@nestjs/common';
import type { ParsedKakaoExport } from '../kakao-import/kakao-export.types';
import { HeuristicConversationPlannerService } from './heuristic-conversation-planner.service';
import type {
  ConversationContentTemplate,
  ConversationPlanner,
  ConversationPlanningArtifacts,
  ConversationPlanningContext,
  ConversationRepresentativeLine,
  ConversationPlannerScene,
} from './conversation-planner.types';
import { KAKAO_CONVERSATION_BOOK_PRODUCT } from '../product-config/kakao-conversation-book-product';

type OpenAiSceneRefinementResponse = {
  coverTitle: string;
  heroPhotoLabel: string;
  finalizationNote: string;
  scenes: Array<{
    sourceSceneIds: string[];
    template: ConversationContentTemplate;
    title: string;
    body: string;
  }>;
};

type LivePlannerInputScene = {
  sceneId: string;
  episodeDate: string;
  messageCount: number;
  photoMessageCount: number;
  estimatedPageCount: number;
  heuristicTemplate: ConversationContentTemplate;
  heuristicTitle: string;
  heuristicBody: string;
  representativeLines: ConversationRepresentativeLine[];
};

type OpenAiResponsesApiPayload = {
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  error?: {
    message?: string;
  };
};

const OPENAI_RESPONSES_URL = 'https://api.openai.com/v1/responses';

const SYSTEM_PROMPT = `너는 카카오톡 대화를 SweetBook ${KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.theme} 포토북의 실제 본문 문장으로 다듬는 편집자다.

입력에는 이미 시간순으로 정렬된 날짜별 candidate scene들이 들어온다.
너의 역할은 candidate scene을 재정렬하지 않고, 각 날짜를 한 장면 흐름으로 다듬어 책 페이지 문장으로 정리하는 것이다.

중요 규칙:
- scene 순서를 바꾸지 마라.
- scene을 삭제하지 마라.
- sourceSceneIds는 입력 scene id를 시간순으로 한 번씩만 포함해야 한다.
- 서로 다른 episodeDate를 가진 scene끼리는 병합하지 마라.
- 날짜가 바뀌면 반드시 새로운 output scene을 시작하라.
- 각 episodeDate는 정확히 한 개의 output scene으로 남겨라.
- 입력에 minimumPageCount와 candidate scene별 estimatedPageCount가 주어진다. 최종 장면들의 예상 페이지 합이 minimumPageCount보다 작아지지 않게 scene 수를 유지하라.
- 페이지 수가 부족해질 수 있으면 요약을 줄이고 날짜별 scene을 그대로 유지하라.
- 날짜, 사건 순서, 관계를 바꾸지 마라.
- 입력에 없는 사건이나 감정을 꾸며내지 마라.
- title은 짧고 읽기 쉬운 한국어로 써라.
- body는 한국어로 작성하되 원문 사실을 보존하라.
- body는 "대화를 요약한 설명문"보다 "책 페이지에 바로 실리는 문장"처럼 보여야 한다.
- "이 장면은", "이 페이지는", "대화를 정리한", "기록한 페이지" 같은 메타 설명을 남발하지 마라.
- "좋아", "보내볼게", "정리해 보자", "설명적이지 않게" 같은 작업형 대화는 그대로 나열하지 말고, 장면의 감정이나 결심으로 흡수해 자연스럽게 다시 써라.
- 제목 후보, 메모, 정리, 설명 같은 메타 작업 대화가 많더라도 책 본문에서는 준비 과정이 아니라 그날의 분위기와 마음이 남도록 우선순위를 둬라.
- 장면의 앞부분만 기계적으로 잘라 붙이지 말고, 시작-전환-여운이 느껴지게 핵심을 다시 엮어라.
- diary-long-text(내지b)는 긴 본문용 페이지다. 필요하면 문장 길이가 조금 길어져도 괜찮다. 3~6문장의 문장형 회고록 문단으로 쓰거나, 4~7개의 짧은 대화 발췌로 구성하라.
- 대화 발췌를 사용할 때는 화자 라벨을 유지하라. 화자를 지우지 마라.
- 문장형 본문을 쓸 때도 대화에 드러난 관계와 말투가 느껴지도록 유지하라.
- 첫 문장 몇 개만 복사한 것처럼 보이면 안 된다. scene 전체를 읽고 대표 장면으로 다시 써라.
- 대화가 많은 날에는 앞부분 한두 줄만 쓰지 말고, 중간과 마지막 여운도 함께 반영하라.
- diary-gallery는 사진 중심 장면이다.
- diary-gallery의 body는 짧은 캡션처럼 절제해서 쓴다. 긴 설명문으로 만들지 마라.
- diary-cover-photo는 대표 사진 한 장과 함께 읽히는 짧은 본문 장면이다.
- diary-cover-photo는 사진 아래에 붙는 짧은 에디토리얼 카피처럼 쓴다.
- 여러 날짜를 한꺼번에 한 scene으로 뭉쳐서 page count를 잃지 마라.
- coverTitle과 heroPhotoLabel도 함께 정리하라.
- 응답은 JSON만 반환하라.`;

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    coverTitle: { type: 'string' },
    heroPhotoLabel: { type: 'string' },
    finalizationNote: { type: 'string' },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sourceSceneIds: {
            type: 'array',
            items: { type: 'string' },
            minItems: 1,
          },
          template: {
            type: 'string',
            enum: ['diary-cover-photo', 'diary-gallery', 'diary-long-text'],
          },
          title: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['sourceSceneIds', 'template', 'title', 'body'],
        additionalProperties: false,
      },
    },
  },
  required: ['coverTitle', 'heroPhotoLabel', 'finalizationNote', 'scenes'],
  additionalProperties: false,
} as const;

@Injectable()
export class LiveConversationPlannerService implements ConversationPlanner {
  constructor(
    private readonly heuristicConversationPlannerService: HeuristicConversationPlannerService,
  ) {}

  async planConversation(
    parsed: ParsedKakaoExport,
  ): Promise<ConversationPlanningArtifacts> {
    const context =
      this.heuristicConversationPlannerService.buildPlanningContext(parsed);
    const inputScenes = this.buildInputScenes(context);
    const response = await this.requestRefinement(context, inputScenes);

    return this.heuristicConversationPlannerService.materializePlan(context, {
      implementation: 'live',
      coverTitle: response.coverTitle,
      heroPhotoLabel: response.heroPhotoLabel,
      finalizationNote: response.finalizationNote,
      scenes: this.materializeScenes(inputScenes, response),
    });
  }

  private async requestRefinement(
    context: ConversationPlanningContext,
    inputScenes: LivePlannerInputScene[],
  ) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(OPENAI_RESPONSES_URL, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.getApiKey()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: this.getModel(),
          input: [
            {
              role: 'system',
              content: SYSTEM_PROMPT,
            },
            {
              role: 'user',
              content: JSON.stringify(
                this.buildPromptInput(context, inputScenes),
              ),
            },
          ],
          text: {
            format: {
              type: 'json_schema',
              name: 'conversation_book_plan',
              schema: RESPONSE_SCHEMA,
              strict: true,
            },
          },
        }),
        signal: controller.signal,
      });
      const payload = (await response.json()) as OpenAiResponsesApiPayload;

      if (!response.ok) {
        throw new Error(
          payload.error?.message ??
            `OpenAI conversation planner request failed (${response.status})`,
        );
      }

      const outputText = this.extractOutputText(payload);

      if (!outputText) {
        throw new Error('OpenAI conversation planner returned no output_text');
      }

      return this.validateResponse(
        JSON.parse(outputText) as OpenAiSceneRefinementResponse,
        inputScenes,
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('OpenAI conversation planner timed out');
      }

      throw error;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private buildPromptInput(
    context: ConversationPlanningContext,
    inputScenes: LivePlannerInputScene[],
  ) {
    return {
      schemaVersion: 1,
      productCode: KAKAO_CONVERSATION_BOOK_PRODUCT.code,
      productName: KAKAO_CONVERSATION_BOOK_PRODUCT.displayName,
      theme: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.theme,
      bookSpecUid: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecUid,
      minimumPageCount:
        KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.minimumPageCount,
      participants: context.participants,
      dateRange: context.parsedSummary.dateRange,
      dateCount: context.parsedSummary.episodes.length,
      candidateSceneCount: inputScenes.length,
      candidateScenes: inputScenes.map((scene) => ({
        sceneId: scene.sceneId,
        episodeDate: scene.episodeDate,
        messageCount: scene.messageCount,
        photoMessageCount: scene.photoMessageCount,
        estimatedPageCount: scene.estimatedPageCount,
        heuristicTemplate: scene.heuristicTemplate,
        heuristicTitle: scene.heuristicTitle,
        heuristicBody: this.truncatePromptText(scene.heuristicBody, 220),
        representativeLines: scene.representativeLines,
      })),
    };
  }

  private extractOutputText(payload: OpenAiResponsesApiPayload) {
    if (payload.output_text) {
      return payload.output_text;
    }

    for (const item of payload.output ?? []) {
      for (const content of item.content ?? []) {
        if (content.type === 'output_text' && content.text) {
          return content.text;
        }
      }
    }

    return null;
  }

  private validateResponse(
    response: OpenAiSceneRefinementResponse,
    inputScenes: LivePlannerInputScene[],
  ) {
    const orderedSceneIds = inputScenes.map((scene) => scene.sceneId);
    const flattenedSceneIds = response.scenes.flatMap(
      (scene) => scene.sourceSceneIds,
    );

    if (flattenedSceneIds.length !== orderedSceneIds.length) {
      throw new Error(
        'OpenAI conversation planner dropped or duplicated scenes',
      );
    }

    if (
      flattenedSceneIds.some(
        (sceneId, index) => sceneId !== orderedSceneIds[index],
      )
    ) {
      throw new Error(
        'OpenAI conversation planner reordered scenes or used invalid scene ids',
      );
    }

    if (response.scenes.length === 0) {
      throw new Error('OpenAI conversation planner returned no scenes');
    }

    return response;
  }

  private materializeScenes(
    inputScenes: LivePlannerInputScene[],
    response: OpenAiSceneRefinementResponse,
  ) {
    const candidateById = new Map(
      inputScenes.map((scene) => [scene.sceneId, scene]),
    );

    return response.scenes.map<ConversationPlannerScene>((scene, index) => {
      const sourceScenes = scene.sourceSceneIds
        .map((sceneId) => candidateById.get(sceneId))
        .filter(
          (candidate): candidate is NonNullable<typeof candidate> =>
            candidate !== undefined,
        );

      if (sourceScenes.length === 0) {
        throw new Error('OpenAI conversation planner returned an empty scene');
      }

      const episodeDates = new Set(
        sourceScenes.map((candidate) => candidate.episodeDate),
      );

      if (episodeDates.size !== 1) {
        throw new Error(
          'OpenAI conversation planner merged scenes across multiple dates',
        );
      }

      const photoMessageCount = sourceScenes.reduce(
        (total, candidate) => total + candidate.photoMessageCount,
        0,
      );

      return {
        sourceSceneIds: scene.sourceSceneIds,
        episodeDate: sourceScenes[0].episodeDate,
        title:
          this.cleanSingleLine(scene.title) ??
          sourceScenes[0].heuristicTitle ??
          `장면 ${index + 1}`,
        body:
          this.cleanMultiline(scene.body) ??
          sourceScenes[0].heuristicBody ??
          '그날의 대화를 한 장면으로 정리한 페이지입니다.',
        template: scene.template,
        messageCount: sourceScenes.reduce(
          (total, candidate) => total + candidate.messageCount,
          0,
        ),
        photoMessageCount,
        estimatedPageCount:
          this.heuristicConversationPlannerService.estimatePageCount(
            scene.template,
            photoMessageCount,
          ),
      };
    });
  }

  private buildInputScenes(context: ConversationPlanningContext) {
    const grouped = new Map<
      string,
      {
        sceneId: string;
        episodeDate: string;
        messageCount: number;
        photoMessageCount: number;
        estimatedPageCount: number;
        heuristicTitle: string;
        heuristicBodyParts: string[];
        representativeLines: ConversationRepresentativeLine[];
      }
    >();

    context.candidateScenes.forEach((scene) => {
      const existing = grouped.get(scene.episodeDate);

      if (!existing) {
        grouped.set(scene.episodeDate, {
          sceneId: `date-scene-${String(grouped.size + 1).padStart(2, '0')}`,
          episodeDate: scene.episodeDate,
          messageCount: scene.messageCount,
          photoMessageCount: scene.photoMessageCount,
          estimatedPageCount: scene.estimatedPageCount,
          heuristicTitle: scene.heuristicTitle,
          heuristicBodyParts: [scene.heuristicBody],
          representativeLines: [...scene.representativeLines],
        });
        return;
      }

      existing.messageCount += scene.messageCount;
      existing.photoMessageCount += scene.photoMessageCount;
      existing.estimatedPageCount += scene.estimatedPageCount;
      existing.heuristicBodyParts.push(scene.heuristicBody);
      existing.representativeLines = [
        ...existing.representativeLines,
        ...scene.representativeLines,
      ].slice(0, 6);
    });

    return Array.from(grouped.values()).map<LivePlannerInputScene>((scene) => ({
      sceneId: scene.sceneId,
      episodeDate: scene.episodeDate,
      messageCount: scene.messageCount,
      photoMessageCount: scene.photoMessageCount,
      estimatedPageCount: scene.estimatedPageCount,
      heuristicTemplate:
        scene.photoMessageCount >= 2
          ? 'diary-gallery'
          : scene.photoMessageCount === 1
            ? 'diary-cover-photo'
            : 'diary-long-text',
      heuristicTitle: scene.heuristicTitle,
      heuristicBody: this.truncatePromptText(
        scene.heuristicBodyParts.join('\n'),
        400,
      ),
      representativeLines: scene.representativeLines,
    }));
  }

  private getApiKey() {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error(
        'OPENAI_API_KEY is required for live conversation planning',
      );
    }

    return apiKey;
  }

  private getModel() {
    return process.env.OPENAI_CONVERSATION_PLANNER_MODEL ?? 'gpt-5.4-mini';
  }

  private cleanSingleLine(value?: string | null) {
    if (!value) {
      return null;
    }

    const normalized = value.replace(/\s+/g, ' ').trim();

    return normalized.length > 0 ? normalized : null;
  }

  private cleanMultiline(value?: string | null) {
    if (!value) {
      return null;
    }

    const normalized = value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n');

    return normalized.length > 0 ? normalized : null;
  }

  private truncatePromptText(value: string, maxLength: number) {
    if (value.length <= maxLength) {
      return value;
    }

    return `${value.slice(0, maxLength - 1)}…`;
  }
}
