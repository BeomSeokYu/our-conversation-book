import { Injectable } from '@nestjs/common';
import { EpisodeGroupingService } from '../episodes/episode-grouping.service';
import type {
  ConversationContentTemplate,
  ConversationPlanner,
  ConversationPlannerScene,
  ConversationPlanningArtifacts,
  ConversationPlanningContext,
  ConversationPlanningPagePlanItem,
  ConversationRepresentativeLine,
  ConversationSceneCandidate,
} from './conversation-planner.types';
import { CONVERSATION_BOOK_REQUIREMENTS } from './conversation-planner.types';
import { KAKAO_CONVERSATION_BOOK_PRODUCT } from '../product-config/kakao-conversation-book-product';
import type {
  ParsedKakaoExport,
  ParsedKakaoMessage,
} from '../kakao-import/kakao-export.types';

type SceneMetrics = {
  messageCount: number;
  textMessageCount: number;
  photoMessageCount: number;
  textCharCount: number;
};

@Injectable()
export class HeuristicConversationPlannerService implements ConversationPlanner {
  constructor(
    private readonly episodeGroupingService: EpisodeGroupingService,
  ) {}

  planConversation(
    parsed: ParsedKakaoExport,
  ): Promise<ConversationPlanningArtifacts> {
    const context = this.buildPlanningContext(parsed);

    return Promise.resolve(
      this.materializePlan(context, {
        implementation: 'heuristic',
      }),
    );
  }

  buildPlanningContext(parsed: ParsedKakaoExport): ConversationPlanningContext {
    const rawEpisodes = this.episodeGroupingService.groupEpisodes({
      messages: parsed.messages,
      photoAssets: [],
    });
    const participants = Array.from(
      new Set(parsed.messages.map((message) => message.speaker)),
    );
    const totalPhotoCount = parsed.messages.filter(
      (message) => message.kind === 'photo',
    ).length;
    const longestTextMessage =
      [...parsed.messages]
        .filter((message) => message.kind === 'text')
        .sort((left, right) => right.text.length - left.text.length)[0]?.text ??
      null;
    const messagesById = new Map(
      parsed.messages.map((message) => [message.id, message]),
    );
    const candidateScenes: ConversationSceneCandidate[] = [];

    rawEpisodes.forEach((episode) => {
      const episodeMessages = episode.messageIds
        .map((messageId) => messagesById.get(messageId))
        .filter(
          (message): message is ParsedKakaoMessage => message !== undefined,
        );

      this.splitEpisodeIntoScenes(episodeMessages).forEach((sceneMessages) => {
        const metrics = this.collectSceneMetrics(sceneMessages);
        const heuristicTemplate = this.chooseTemplate({
          totalPhotoCount,
          candidateIndex: candidateScenes.length,
          metrics,
        });

        candidateScenes.push({
          sceneId: `scene-${String(candidateScenes.length + 1).padStart(2, '0')}`,
          episodeDate: episode.episodeDate,
          firstSentAt:
            sceneMessages[0]?.sentAt ?? `${episode.episodeDate}T00:00:00+09:00`,
          lastSentAt:
            sceneMessages[sceneMessages.length - 1]?.sentAt ??
            `${episode.episodeDate}T23:59:59+09:00`,
          messageCount: metrics.messageCount,
          photoMessageCount: metrics.photoMessageCount,
          estimatedPageCount: this.estimatePageCount(
            heuristicTemplate,
            metrics.photoMessageCount,
          ),
          heuristicTemplate,
          heuristicTitle: this.buildSceneTitle(
            sceneMessages,
            episode.episodeDate,
            metrics.photoMessageCount,
          ),
          heuristicBody:
            heuristicTemplate === 'diary-long-text'
              ? this.buildDialogueBody(sceneMessages)
              : this.buildNarrativeBody(sceneMessages),
          representativeLines: this.buildRepresentativeLines(sceneMessages),
        });
      });
    });

    if (candidateScenes.length === 0 && parsed.messages.length > 0) {
      const metrics = this.collectSceneMetrics(parsed.messages);
      const heuristicTemplate = this.chooseTemplate({
        totalPhotoCount,
        candidateIndex: 0,
        metrics,
      });

      candidateScenes.push({
        sceneId: 'scene-01',
        episodeDate: parsed.messages[0]?.sentAt.slice(0, 10) ?? '2025-01-01',
        firstSentAt: parsed.messages[0]?.sentAt ?? '2025-01-01T00:00:00+09:00',
        lastSentAt:
          parsed.messages[parsed.messages.length - 1]?.sentAt ??
          '2025-01-01T23:59:59+09:00',
        messageCount: metrics.messageCount,
        photoMessageCount: metrics.photoMessageCount,
        estimatedPageCount: this.estimatePageCount(
          heuristicTemplate,
          metrics.photoMessageCount,
        ),
        heuristicTemplate,
        heuristicTitle: this.buildSceneTitle(
          parsed.messages,
          parsed.messages[0]?.sentAt.slice(0, 10) ?? '2025-01-01',
          metrics.photoMessageCount,
        ),
        heuristicBody:
          heuristicTemplate === 'diary-long-text'
            ? this.buildDialogueBody(parsed.messages)
            : this.buildNarrativeBody(parsed.messages),
        representativeLines: this.buildRepresentativeLines(parsed.messages),
      });
    }

    return {
      parsed,
      participants,
      totalPhotoCount,
      longestTextMessage,
      parsedSummary: {
        format: parsed.format,
        participantNames: participants,
        messageCount: parsed.messages.length,
        kindCounts: {
          text: parsed.messages.filter((message) => message.kind === 'text')
            .length,
          photo: totalPhotoCount,
          file: parsed.messages.filter((message) => message.kind === 'file')
            .length,
        },
        dateRange: {
          start: parsed.messages[0]?.sentAt.slice(0, 10) ?? null,
          end:
            parsed.messages[parsed.messages.length - 1]?.sentAt.slice(0, 10) ??
            null,
        },
        episodes: rawEpisodes.map((episode) => ({
          episodeDate: episode.episodeDate,
          messageCount: episode.messageIds.length,
          photoMessageCount: episode.messageIds.filter((messageId) => {
            const message = messagesById.get(messageId);

            return message?.kind === 'photo';
          }).length,
          estimatedPageCount: episode.estimatedPageCount,
        })),
      },
      candidateScenes,
    };
  }

  materializePlan(
    context: ConversationPlanningContext,
    input: {
      implementation: ConversationPlanningArtifacts['implementation'];
      coverTitle?: string | null;
      heroPhotoLabel?: string | null;
      finalizationNote?: string | null;
      scenes?: ConversationPlannerScene[];
    },
  ): ConversationPlanningArtifacts {
    const scenes =
      input.scenes ??
      context.candidateScenes.map((scene) => ({
        sourceSceneIds: [scene.sceneId],
        episodeDate: scene.episodeDate,
        title: scene.heuristicTitle,
        body: scene.heuristicBody,
        template: scene.heuristicTemplate,
        messageCount: scene.messageCount,
        photoMessageCount: scene.photoMessageCount,
        estimatedPageCount: scene.estimatedPageCount,
      }));
    const coverTitle =
      this.cleanSingleLine(input.coverTitle) ??
      this.buildCoverTitle(context.parsed, context.participants);
    const heroPhotoLabel =
      this.cleanSingleLine(input.heroPhotoLabel) ??
      this.buildHeroPhotoLabel(context.participants, context.totalPhotoCount);
    const finalizationNote =
      this.cleanMultiline(input.finalizationNote) ??
      `${context.parsed.format.toUpperCase()} 업로드에서 ${context.parsed.messages.length}개 메시지와 ${context.participants.length}명의 화자를 확인했습니다. scene ${scenes.length}개 기준으로 cover/date/content 초깃값을 정리했습니다.`;
    const leadScene = scenes[0] ?? null;
    const pagePlan = this.buildPagePlan({
      coverTitle,
      participants: context.participants,
      scenes,
    });

    return {
      implementation: input.implementation,
      product: {
        code: KAKAO_CONVERSATION_BOOK_PRODUCT.code,
        displayName: KAKAO_CONVERSATION_BOOK_PRODUCT.displayName,
        description: KAKAO_CONVERSATION_BOOK_PRODUCT.description,
        theme: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.theme,
        bookSpecUid: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecUid,
        bookSpecName: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecName,
        minimumPageCount:
          KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.minimumPageCount,
      },
      parsed: context.parsedSummary,
      assemblyDraft: {
        suggestedCoverTitle: coverTitle,
        suggestedDateRange: this.toDateRange(
          context.parsed.messages[0]?.sentAt ?? null,
          context.parsed.messages[context.parsed.messages.length - 1]?.sentAt ??
            null,
        ),
        suggestedHeroPhotoLabel: heroPhotoLabel,
        suggestedContentTemplate: leadScene?.template ?? 'diary-long-text',
        suggestedContentDate: leadScene
          ? this.toDiaryDate(leadScene.episodeDate)
          : null,
        suggestedContentTitle: leadScene?.title ?? coverTitle,
        suggestedContentBody:
          leadScene?.body ??
          context.longestTextMessage?.slice(0, 180) ??
          context.parsed.messages[0]?.text.slice(0, 180) ??
          '',
        suggestedFinalizationNote: finalizationNote,
        txtPreview:
          context.longestTextMessage?.slice(0, 140) ??
          context.parsed.messages[0]?.text.slice(0, 140) ??
          null,
        episodesPreview: scenes.map((scene) => ({
          episodeDate: scene.episodeDate,
          title: scene.title,
          body: scene.body,
          messageCount: scene.messageCount,
          photoMessageCount: scene.photoMessageCount,
          estimatedPageCount: scene.estimatedPageCount,
        })),
        contentPlan: scenes.map((scene) => ({
          episodeDate: scene.episodeDate,
          suggestedContentTemplate: scene.template,
          contentDate: this.toDiaryDate(scene.episodeDate),
          contentTitle: scene.title,
          contentBody: scene.body,
          estimatedPageCount: scene.estimatedPageCount,
        })),
        pagePlan,
      },
      validation: this.buildUploadValidation(pagePlan),
    };
  }

  private splitEpisodeIntoScenes(messages: ParsedKakaoMessage[]) {
    if (messages.length === 0) {
      return [];
    }

    const groups: ParsedKakaoMessage[][] = [];
    let currentScene: ParsedKakaoMessage[] = [];

    for (const message of messages) {
      const previous = currentScene[currentScene.length - 1];

      if (
        previous &&
        this.shouldSplitScene({
          currentScene,
          previous,
          next: message,
        })
      ) {
        groups.push(currentScene);
        currentScene = [];
      }

      currentScene.push(message);
    }

    if (currentScene.length > 0) {
      groups.push(currentScene);
    }

    return this.mergeTinyScenes(groups);
  }

  private shouldSplitScene(input: {
    currentScene: ParsedKakaoMessage[];
    previous: ParsedKakaoMessage;
    next: ParsedKakaoMessage;
  }) {
    const gapMinutes =
      (Date.parse(input.next.sentAt) - Date.parse(input.previous.sentAt)) /
      (1000 * 60);
    const currentTextCharCount = input.currentScene.reduce((total, message) => {
      if (message.kind !== 'text') {
        return total;
      }

      return total + this.normalizeText(message.text).length;
    }, 0);

    if (gapMinutes >= 240 && input.currentScene.length >= 2) {
      return true;
    }

    if (input.currentScene.length >= 8) {
      return true;
    }

    if (currentTextCharCount >= 320) {
      return true;
    }

    if (
      (input.previous.kind === 'photo' || input.previous.kind === 'file') &&
      gapMinutes >= 45 &&
      input.currentScene.length >= 2
    ) {
      return true;
    }

    return false;
  }

  private mergeTinyScenes(groups: ParsedKakaoMessage[][]) {
    return groups.reduce<ParsedKakaoMessage[][]>((merged, group) => {
      if (merged.length === 0) {
        merged.push(group);
        return merged;
      }

      if (this.isTinyScene(group)) {
        merged[merged.length - 1] = [...merged[merged.length - 1], ...group];
        return merged;
      }

      merged.push(group);
      return merged;
    }, []);
  }

  private isTinyScene(scene: ParsedKakaoMessage[]) {
    const metrics = this.collectSceneMetrics(scene);

    return (
      metrics.photoMessageCount === 0 &&
      metrics.messageCount <= 2 &&
      metrics.textCharCount <= 48
    );
  }

  private collectSceneMetrics(messages: ParsedKakaoMessage[]): SceneMetrics {
    return messages.reduce<SceneMetrics>(
      (metrics, message) => ({
        messageCount: metrics.messageCount + 1,
        textMessageCount:
          metrics.textMessageCount + (message.kind === 'text' ? 1 : 0),
        photoMessageCount:
          metrics.photoMessageCount + (message.kind === 'photo' ? 1 : 0),
        textCharCount:
          metrics.textCharCount +
          (message.kind === 'text'
            ? this.normalizeText(message.text).length
            : 0),
      }),
      {
        messageCount: 0,
        textMessageCount: 0,
        photoMessageCount: 0,
        textCharCount: 0,
      },
    );
  }

  private chooseTemplate(input: {
    totalPhotoCount: number;
    candidateIndex: number;
    metrics: SceneMetrics;
  }): ConversationContentTemplate {
    if (input.metrics.photoMessageCount >= 2) {
      return 'diary-gallery';
    }

    if (input.metrics.photoMessageCount === 1) {
      return input.totalPhotoCount >= 4 && input.candidateIndex % 2 === 1
        ? 'diary-gallery'
        : 'diary-cover-photo';
    }

    if (input.metrics.textCharCount > 180 || input.metrics.messageCount >= 6) {
      return 'diary-long-text';
    }

    if (input.totalPhotoCount > 0 && input.candidateIndex % 3 === 0) {
      return 'diary-cover-photo';
    }

    return 'diary-long-text';
  }

  estimatePageCount(
    template: ConversationContentTemplate,
    photoMessageCount: number,
  ) {
    if (
      template === 'diary-gallery' ||
      template === 'diary-cover-photo' ||
      photoMessageCount > 0
    ) {
      return 2;
    }

    return 1;
  }

  private buildSceneTitle(
    messages: ParsedKakaoMessage[],
    episodeDate: string,
    photoMessageCount: number,
  ) {
    const firstText = messages.find(
      (message) => message.kind === 'text' && this.normalizeText(message.text),
    );

    if (firstText) {
      return this.truncateForPreview(firstText.text, 32);
    }

    if (photoMessageCount > 0) {
      return '사진으로 남긴 장면';
    }

    return `${episodeDate} 대화 기록`;
  }

  private buildNarrativeBody(messages: ParsedKakaoMessage[]) {
    const texts = messages
      .filter((message) => message.kind === 'text')
      .map((message) => this.normalizeText(message.text))
      .filter((text) => text.length > 0)
      .filter((text) => !this.isMetaPlanningText(text));
    const selectedTexts = this.pickRepresentativeTexts(texts, 5);

    if (selectedTexts.length === 0) {
      if (messages.some((message) => message.kind === 'photo')) {
        return '그날의 장면을 사진 중심으로 정리한 페이지입니다.';
      }

      return '그날의 대화를 한 장면으로 정리한 페이지입니다.';
    }

    return this.truncateForPreview(selectedTexts.join(' '), 320);
  }

  private buildDialogueBody(messages: ParsedKakaoMessage[]) {
    const lines = messages
      .filter((message) => message.kind === 'text')
      .map((message) => ({
        speaker: message.speaker,
        text: this.normalizeText(message.text),
      }))
      .filter((line) => line.text.length > 0)
      .filter((line) => !this.isMetaPlanningText(line.text));
    const selectedLines = this.pickRepresentativeItems(lines, 6).map(
      (line) => `${line.speaker}: ${this.truncateForPreview(line.text, 88)}`,
    );

    if (selectedLines.length < 2) {
      return this.buildNarrativeBody(messages);
    }

    return this.truncateMultiline(selectedLines.join('\n'), 360);
  }

  private buildRepresentativeLines(messages: ParsedKakaoMessage[]) {
    const lines: ConversationRepresentativeLine[] = [];

    for (const message of messages) {
      if (lines.length >= 5) {
        break;
      }

      if (message.kind === 'text') {
        const text = this.normalizeText(message.text);

        if (text.length === 0) {
          continue;
        }

        lines.push({
          speaker: message.speaker,
          kind: 'text',
          text: this.truncateForPreview(text, 80),
        });
        continue;
      }

      if (message.kind === 'photo') {
        lines.push({
          speaker: message.speaker,
          kind: 'photo',
          text: '[사진]',
        });
        continue;
      }

      lines.push({
        speaker: message.speaker,
        kind: 'file',
        text: '[파일 공유]',
      });
    }

    return lines;
  }

  private buildPagePlan(input: {
    coverTitle: string;
    participants: string[];
    scenes: ConversationPlannerScene[];
  }) {
    const pagePlan: ConversationPlanningPagePlanItem[] = [];
    let dividerIndex = 0;
    let previousMonthKey: string | null = null;

    input.scenes.forEach((scene) => {
      const monthKey = scene.episodeDate.slice(0, 7);

      if (monthKey !== previousMonthKey) {
        dividerIndex += 1;
        previousMonthKey = monthKey;
        const [year = '2025', month = '01'] = monthKey.split('-');

        pagePlan.push({
          kind: 'divider',
          chapterNum: String(dividerIndex).padStart(2, '0'),
          seasonTitle: `${year}년 ${Number(month)}월`,
          year,
          estimatedPageCount: 1,
        });
      }

      if (scene.photoMessageCount >= 2) {
        pagePlan.push({
          kind: 'content',
          suggestedContentTemplate: 'diary-long-text',
          contentDate: this.toDiaryDate(scene.episodeDate),
          contentTitle: scene.title,
          contentBody: scene.body,
          estimatedPageCount: 1,
        });

        const galleryPageCount = Math.max(
          1,
          Math.ceil(scene.photoMessageCount / 4),
        );

        Array.from({ length: galleryPageCount }).forEach((_, galleryIndex) => {
          pagePlan.push({
            kind: 'content',
            suggestedContentTemplate: 'diary-gallery',
            contentDate: this.toDiaryDate(scene.episodeDate),
            contentTitle:
              galleryPageCount > 1
                ? `${scene.title} 사진 ${galleryIndex + 1}`
                : `${scene.title} 사진`,
            contentBody: scene.body,
            estimatedPageCount: 2,
          });
        });

        return;
      }

      pagePlan.push({
        kind: 'content',
        suggestedContentTemplate:
          scene.photoMessageCount === 1
            ? 'diary-cover-photo'
            : 'diary-long-text',
        contentDate: this.toDiaryDate(scene.episodeDate),
        contentTitle: scene.title,
        contentBody: scene.body,
        estimatedPageCount: scene.photoMessageCount === 1 ? 2 : 1,
      });
    });

    pagePlan.push({
      kind: 'publish',
      title: input.coverTitle,
      publishDate: this.toPublishDate(
        input.scenes[input.scenes.length - 1]?.episodeDate ?? '2025-01-01',
      ),
      author: input.participants.join(' · ') || '우리의 대화책',
      hashtags: '#우리의대화책 #sweetbook',
      publisher: '(주)스위트북',
      estimatedPageCount: 1,
    });

    return pagePlan;
  }

  private buildUploadValidation(
    pagePlan: ConversationPlanningPagePlanItem[],
  ): ConversationPlanningArtifacts['validation'] {
    const estimatedPageCount = pagePlan.reduce(
      (total, page) => total + page.estimatedPageCount,
      0,
    );
    const missingPageCount = Math.max(
      CONVERSATION_BOOK_REQUIREMENTS.minimumPageCount - estimatedPageCount,
      0,
    );
    const canStartBookCreation = missingPageCount === 0;

    return {
      productCode: CONVERSATION_BOOK_REQUIREMENTS.productCode,
      productName: CONVERSATION_BOOK_REQUIREMENTS.productName,
      bookSpecUid: CONVERSATION_BOOK_REQUIREMENTS.bookSpecUid,
      bookSpecName: CONVERSATION_BOOK_REQUIREMENTS.bookSpecName,
      estimatedPageCount,
      minimumPageCount: CONVERSATION_BOOK_REQUIREMENTS.minimumPageCount,
      missingPageCount,
      canStartBookCreation,
      reasonCode: canStartBookCreation ? null : 'insufficient-pages',
      message: canStartBookCreation
        ? '업로드 직후 책 만들기를 시작할 수 있습니다.'
        : `현재 예상 ${estimatedPageCount}페이지로 계산되어 최소 ${CONVERSATION_BOOK_REQUIREMENTS.minimumPageCount}페이지가 필요합니다. 대화를 더 추가해 주세요.`,
    };
  }

  private buildCoverTitle(parsed: ParsedKakaoExport, participants: string[]) {
    if (participants.length >= 2) {
      return `${participants[0]}와 ${participants[1]}의 기록`;
    }

    return (
      this.normalizeConversationTitle(parsed.metadata.conversationTitle) ??
      '우리의 대화 기록'
    );
  }

  private buildHeroPhotoLabel(participants: string[], totalPhotoCount: number) {
    if (totalPhotoCount > 0) {
      return `${totalPhotoCount}장의 사진 중 대표 장면`;
    }

    return `${participants[0] ?? '대화'}의 대표 장면`;
  }

  private normalizeConversationTitle(value: string | null) {
    if (!value) {
      return null;
    }

    return value.replace(/\s*님과 카카오톡 대화$/, '').trim();
  }

  private toDateRange(start: string | null, end: string | null) {
    if (!start || !end) {
      return null;
    }

    const format = (value: string) => value.slice(0, 10).replace(/-/g, '.');

    return `${format(start)} -\n${format(end)}`;
  }

  private toDiaryDate(value: string) {
    const [, month = '01', day = '01'] = value.split('-');

    return `${Number(month)}.${day}`;
  }

  private toPublishDate(value: string) {
    const [year = '2025', month = '01', day = '01'] = value.split('-');

    return `${year}년 ${Number(month)}월 ${Number(day)}일`;
  }

  private truncateForPreview(value: string, maxLength: number) {
    const normalized = this.normalizeText(value);

    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength - 1)}…`;
  }

  private truncateMultiline(value: string, maxLength: number) {
    const normalized = value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .join('\n');

    if (normalized.length <= maxLength) {
      return normalized;
    }

    return `${normalized.slice(0, maxLength - 1)}…`;
  }

  private normalizeText(value: string) {
    return value.replace(/\s+/g, ' ').trim();
  }

  private cleanSingleLine(value?: string | null) {
    if (!value) {
      return null;
    }

    const normalized = this.normalizeText(value);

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

  private isMetaPlanningText(text: string) {
    return /(후보|메모|정리해 보자|정리해보자|정리하자|보내볼게|설명적이지 않게|설명적이지 않게|설명적이지|제목 후보|제목후보)/.test(
      text,
    );
  }

  private pickRepresentativeTexts(texts: string[], maxItems: number) {
    return this.pickRepresentativeItems(texts, maxItems);
  }

  private pickRepresentativeItems<T>(items: T[], maxItems: number) {
    if (items.length <= maxItems) {
      return items;
    }

    const lastIndex = items.length - 1;
    const selectedIndices = new Set<number>();

    for (let slot = 0; slot < maxItems; slot += 1) {
      const ratio = maxItems === 1 ? 0 : slot / (maxItems - 1);
      selectedIndices.add(Math.round(lastIndex * ratio));
    }

    return [...selectedIndices]
      .sort((left, right) => left - right)
      .map((index) => items[index])
      .filter((item): item is T => item !== undefined);
  }
}
