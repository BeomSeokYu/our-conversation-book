import crypto from 'node:crypto';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import { ConversationPlannerRuntimeService } from '../conversation-planner/conversation-planner-runtime.service';
import { CustomerAccessService } from '../customer/customer-access.service';
import { KakaoExportParserService } from '../kakao-import/kakao-export-parser.service';
import { KakaoRawSourceService } from '../kakao-import/kakao-raw-source.service';
import { KAKAO_CONVERSATION_BOOK_PRODUCT } from '../product-config/kakao-conversation-book-product';
import { PrismaService } from '../prisma/prisma.service';
import type {
  BookCreationJobInput,
  BookCreationJobPreview,
  BookCreationJobRecord,
  BookCreationJobSummary,
} from './book-creation-job.types';

const FALLBACK_PHOTO_URL =
  'https://placehold.co/1200x1200/png?text=our+conversation+book';
const PRODUCT_BUNDLE = KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook;
const GALLERY_PAGE_SIZE = 4;

type UploadedJobPhoto = {
  name: string;
  mimeType: string;
  bytesBase64: string;
  capturedOn: string | null;
  fileName: string;
};

type JobAssemblyPage =
  | {
      kind: 'divider';
      chapterNum: string;
      seasonTitle: string;
      year: string;
    }
  | {
      kind: 'publish';
      title: string;
      publishDate: string;
      author: string;
      hashtags: string;
      publisher: string;
    }
  | {
      kind: 'content';
      suggestedContentTemplate:
        | 'diary-cover-photo'
        | 'diary-gallery'
        | 'diary-long-text';
      contentDate: string;
      contentTitle: string;
      contentBody: string;
      photoFileName?: string | null;
      galleryPhotoFileNames?: string[];
    };

@Injectable()
export class BookCreationJobService {
  private readonly logger = new Logger(BookCreationJobService.name);
  private readonly jobUpdateChains = new Map<string, Promise<void>>();

  constructor(
    private readonly bookPrintRuntimeService: BookPrintRuntimeService,
    private readonly kakaoExportParserService: KakaoExportParserService,
    private readonly conversationPlannerRuntimeService: ConversationPlannerRuntimeService,
    private readonly kakaoRawSourceService: KakaoRawSourceService,
    private readonly customerAccessService: CustomerAccessService,
    private readonly prisma: PrismaService,
  ) {}

  async createJob(
    input: BookCreationJobInput,
    actor: {
      authorization?: string;
      guestSessionToken?: string;
    } = {},
  ) {
    const inputPhotos = this.resolveInputPhotos(input);
    const parsedFormat =
      input.format ??
      (input.fileName.toLowerCase().endsWith('.csv') ? 'csv' : 'txt');
    const preview =
      input.preview ?? (await this.buildPreviewFromInput(input, parsedFormat));
    const now = new Date().toISOString();
    const jobId = `job_${crypto.randomUUID()}`;
    const record: BookCreationJobRecord = {
      jobId,
      status: 'processing',
      phase: 'planning',
      progress: 5,
      createdAt: now,
      updatedAt: now,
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
      input: {
        fileName: input.fileName,
        format: parsedFormat,
        hasPhoto: inputPhotos.length > 0,
      },
      preview,
    };
    await this.persistJobStart(record, input, actor);
    this.logger.log(
      `started job ${jobId} for ${input.fileName} (${parsedFormat}, photos=${inputPhotos.length})`,
    );
    void this.processJob(jobId, input);

    return record;
  }

  async listJobs(): Promise<BookCreationJobSummary[]> {
    const drafts = await this.prisma.draft.findMany({
      where: {
        sourceType: 'kakao_upload',
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return drafts.map((draft) => this.toJobSummary(draft));
  }

  async getJob(jobId: string): Promise<BookCreationJobRecord> {
    const draft = await this.prisma.draft.findUnique({
      where: {
        id: jobId,
      },
    });

    if (!draft) {
      throw new NotFoundException(`book creation job not found: ${jobId}`);
    }

    return this.toJobRecord(draft);
  }

  private async processJob(jobId: string, input: BookCreationJobInput) {
    try {
      this.logger.log(`processing job ${jobId}`);
      const preview = (await this.getJob(jobId)).preview;
      const client = this.bookPrintRuntimeService.getClient();
      const inputPhotos = this.resolveInputPhotos(input);

      await this.updateJob(jobId, {
        phase: 'creating_book',
        progress: 15,
      });
      const created = await client.createBook({
        draftId: jobId,
        title: preview.assemblyDraft.suggestedCoverTitle,
        bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
      });

      let coverPhotoReference = FALLBACK_PHOTO_URL;
      let uploadedPhotos: UploadedJobPhoto[] = [];

      if (inputPhotos.length > 0) {
        await this.updateJob(jobId, {
          phase: 'uploading_photo',
          progress: 30,
        });
        uploadedPhotos = await Promise.all(
          inputPhotos.map(async (photo, index) => {
            const uploaded = await client.uploadPhoto({
              bookUid: created.bookUid,
              originalName: photo.name || `${jobId}-${index + 1}.png`,
              mimeType: photo.mimeType || 'image/png',
              bytesBase64: photo.bytesBase64,
            });

            return {
              ...photo,
              capturedOn: photo.capturedOn ?? null,
              fileName: uploaded.fileName,
            };
          }),
        );
        coverPhotoReference = uploadedPhotos[0]?.fileName ?? FALLBACK_PHOTO_URL;
      }

      await this.updateJob(jobId, {
        phase: 'building_cover',
        progress: 40,
      });
      await client.upsertCover({
        bookUid: created.bookUid,
        bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
        theme: PRODUCT_BUNDLE.theme,
        templateUid: PRODUCT_BUNDLE.coverTemplateUid,
        parameters: {
          frontPhoto: coverPhotoReference,
          backPhoto: coverPhotoReference,
          dateRange:
            preview.assemblyDraft.suggestedDateRange ??
            '2025.01.01 -\n2025.01.02',
          spineTitle: preview.assemblyDraft.suggestedCoverTitle,
        },
      });

      await this.updateJob(jobId, {
        phase: 'building_pages',
        progress: 55,
      });
      const contentTemplateSequence: string[] = [];
      let latestContentResult: Awaited<
        ReturnType<typeof client.appendContent>
      > | null = null;
      const assemblyPages =
        input.pagePlanOverride && input.pagePlanOverride.length > 0
          ? this.buildAssemblyPagesFromOverride({
              pagePlanOverride: input.pagePlanOverride,
              uploadedPhotos,
            })
          : this.buildAssemblyPagesFromPlannedPagePlan({
              pagePlan: preview.assemblyDraft.pagePlan,
              uploadedPhotos,
            });

      for (const page of assemblyPages) {
        latestContentResult = await this.appendPage({
          client,
          bookUid: created.bookUid,
          coverPhotoReference,
          page,
          title: preview.assemblyDraft.suggestedCoverTitle,
          author:
            preview.parsed.participantNames.join(' · ') || '우리의 대화책',
        });
        contentTemplateSequence.push(latestContentResult.templateUid);
      }

      const currentPageCount = latestContentResult?.pageCount ?? 0;

      if (currentPageCount < PRODUCT_BUNDLE.minimumPageCount) {
        await this.updateJob(jobId, {
          status: 'ready',
          phase: 'ready',
          progress: 100,
          result: {
            implementation: created.implementation,
            bookUid: created.bookUid,
            bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
            bookSpecName: PRODUCT_BUNDLE.bookSpecName,
            title: preview.assemblyDraft.suggestedCoverTitle,
            pageCount: currentPageCount,
            finalizedAt: null,
            canOrder: false,
            minimumPageCount: PRODUCT_BUNDLE.minimumPageCount,
            missingPageCount:
              PRODUCT_BUNDLE.minimumPageCount - currentPageCount,
            contentTemplateSequence,
          },
        });
        return;
      }

      await this.updateJob(jobId, {
        phase: 'finalizing',
        progress: 85,
      });
      const finalized = await client.finalizeBook({
        bookUid: created.bookUid,
      });

      await this.updateJob(jobId, {
        status: 'ready',
        phase: 'ready',
        progress: 100,
        result: {
          implementation: finalized.implementation,
          bookUid: finalized.bookUid,
          bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
          bookSpecName: PRODUCT_BUNDLE.bookSpecName,
          title: preview.assemblyDraft.suggestedCoverTitle,
          pageCount: finalized.pageCount,
          finalizedAt: finalized.finalizedAt,
          canOrder: true,
          minimumPageCount: PRODUCT_BUNDLE.minimumPageCount,
          missingPageCount: 0,
          contentTemplateSequence,
        },
      });
    } catch (error) {
      this.logger.error(
        `job ${jobId} failed: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      await this.updateJob(jobId, {
        status: 'failed',
        phase: 'failed',
        progress: 100,
        errorMessage:
          error instanceof Error ? error.message : 'book creation job failed',
      });
    }
  }

  private async buildPreviewFromInput(
    input: BookCreationJobInput,
    parsedFormat: 'txt' | 'csv',
  ): Promise<BookCreationJobPreview> {
    const parsed = this.kakaoExportParserService.parse({
      fileName: input.fileName,
      content: input.content,
      format: parsedFormat,
    });
    const planning =
      await this.conversationPlannerRuntimeService.planConversation(parsed);

    return {
      parsed: planning.parsed,
      assemblyDraft: planning.assemblyDraft,
    };
  }

  private updateJob(
    jobId: string,
    patch: Partial<
      Pick<
        BookCreationJobRecord,
        'status' | 'phase' | 'progress' | 'result' | 'errorMessage'
      >
    >,
  ) {
    if (patch.phase || patch.status) {
      const summary = [
        patch.status ? `status=${patch.status}` : null,
        patch.phase ? `phase=${patch.phase}` : null,
        patch.progress !== undefined ? `progress=${patch.progress}` : null,
      ]
        .filter(Boolean)
        .join(' ');

      if (patch.status === 'failed') {
        this.logger.error(`job ${jobId} update ${summary}`);
      } else {
        this.logger.log(`job ${jobId} update ${summary}`);
      }
    }

    const previous = this.jobUpdateChains.get(jobId) ?? Promise.resolve();
    const next = previous
      .catch(() => undefined)
      .then(() => this.persistJobUpdate(jobId, patch));

    this.jobUpdateChains.set(jobId, next);
    void next.finally(() => {
      if (this.jobUpdateChains.get(jobId) === next) {
        this.jobUpdateChains.delete(jobId);
      }
    });

    return next;
  }

  private async persistJobStart(
    record: BookCreationJobRecord,
    input: BookCreationJobInput,
    actor: {
      authorization?: string;
      guestSessionToken?: string;
    },
  ) {
    const owner = await this.resolveOwner(record.jobId, actor);
    const ingested = await this.kakaoRawSourceService.ingestRawSource({
      fileName: input.fileName,
      content: input.content,
      format: record.input.format,
      originKind: 'upload',
    });

    await this.prisma.draft.create({
      data: {
        id: record.jobId,
        title: record.preview.assemblyDraft.suggestedCoverTitle,
        summary: `${record.input.fileName} · 메시지 ${record.preview.parsed.messageCount}개${
          record.input.hasPhoto ? ' · 사진 포함' : ''
        }`,
        sourceType: 'kakao_upload',
        sourceFileName: record.input.fileName,
        format: record.input.format,
        rawSourceId: ingested.rawSource.id,
        status: record.status,
        phase: record.phase,
        progress: record.progress,
        productCode: record.product.code,
        productName: record.product.displayName,
        previewPayload: record.preview as Prisma.InputJsonValue,
        customerId: owner.customerId,
        guestSessionId: owner.guestSessionId,
      },
    });
  }

  private async persistJobUpdate(
    jobId: string,
    patch: Partial<
      Pick<
        BookCreationJobRecord,
        'status' | 'phase' | 'progress' | 'result' | 'errorMessage'
      >
    >,
  ) {
    const current = await this.getJob(jobId);
    const next: BookCreationJobRecord = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
    };

    await this.prisma.draft.update({
      where: {
        id: jobId,
      },
      data: {
        title: next.preview.assemblyDraft.suggestedCoverTitle,
        summary: `${next.input.fileName} · 메시지 ${next.preview.parsed.messageCount}개${
          next.input.hasPhoto ? ' · 사진 포함' : ''
        }`,
        status: next.status,
        phase: next.phase,
        progress: next.progress,
        bookUid: next.result?.bookUid ?? current.result?.bookUid ?? null,
        pageCount: next.result?.pageCount ?? current.result?.pageCount ?? null,
        minimumPageCount:
          next.result?.minimumPageCount ??
          current.result?.minimumPageCount ??
          null,
        canOrder: next.result?.canOrder ?? current.result?.canOrder ?? null,
        lockedAt:
          next.phase === 'finalizing' || next.result?.finalizedAt
            ? new Date()
            : null,
        errorMessage: next.errorMessage ?? null,
        resultPayload: next.result
          ? (next.result as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
    });
  }

  private async resolveOwner(
    jobId: string,
    actor: {
      authorization?: string;
      guestSessionToken?: string;
    },
  ) {
    if (actor.authorization) {
      try {
        const customerId =
          await this.customerAccessService.requireMemberCustomerId(
            actor.authorization,
          );

        return {
          customerId,
          guestSessionId: null as string | null,
        };
      } catch {
        // Fall through to guest ownership when the access token is missing or stale.
      }
    }

    const browserKey =
      actor.guestSessionToken ??
      `guest-session-${crypto.randomUUID()}-${jobId}`;
    const guestSession = await this.prisma.guestSession.upsert({
      where: {
        browserKey,
      },
      update: {},
      create: {
        browserKey,
      },
    });

    return {
      customerId: null as string | null,
      guestSessionId: guestSession.id,
    };
  }

  private toJobSummary(
    draft: Awaited<ReturnType<PrismaService['draft']['findMany']>>[number],
  ): BookCreationJobSummary {
    const preview = this.parsePreviewPayload(draft.previewPayload);
    const result = this.parseResultPayload(draft.resultPayload);

    return {
      jobId: draft.id,
      status: this.normalizeStatus(draft.status),
      phase: this.normalizePhase(draft.phase),
      progress: draft.progress,
      createdAt: draft.createdAt.toISOString(),
      updatedAt: draft.updatedAt.toISOString(),
      title: draft.title,
      summary:
        draft.summary ??
        `${draft.sourceFileName ?? draft.id} · 메시지 ${preview?.parsed.messageCount ?? 0}개`,
      productCode: draft.productCode ?? KAKAO_CONVERSATION_BOOK_PRODUCT.code,
      productName:
        draft.productName ?? KAKAO_CONVERSATION_BOOK_PRODUCT.displayName,
      canOrder: result?.canOrder ?? draft.canOrder ?? null,
      pageCount: result?.pageCount ?? draft.pageCount ?? null,
      minimumPageCount:
        result?.minimumPageCount ?? draft.minimumPageCount ?? null,
    };
  }

  private toJobRecord(
    draft: Awaited<ReturnType<PrismaService['draft']['findUnique']>>,
  ): BookCreationJobRecord {
    if (!draft) {
      throw new NotFoundException('book creation job not found');
    }

    const preview = this.parsePreviewPayload(draft.previewPayload);
    const result = this.parseResultPayload(draft.resultPayload);

    if (!preview) {
      throw new NotFoundException(
        `book creation preview payload missing: ${draft.id}`,
      );
    }

    return {
      jobId: draft.id,
      status: this.normalizeStatus(draft.status),
      phase: this.normalizePhase(draft.phase),
      progress: draft.progress,
      createdAt: draft.createdAt.toISOString(),
      updatedAt: draft.updatedAt.toISOString(),
      product: {
        code: draft.productCode ?? KAKAO_CONVERSATION_BOOK_PRODUCT.code,
        displayName:
          draft.productName ?? KAKAO_CONVERSATION_BOOK_PRODUCT.displayName,
        description: KAKAO_CONVERSATION_BOOK_PRODUCT.description,
        theme: KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.theme,
        bookSpecUid:
          result?.bookSpecUid ??
          KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecUid,
        bookSpecName:
          result?.bookSpecName ??
          KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.bookSpecName,
        minimumPageCount:
          result?.minimumPageCount ??
          draft.minimumPageCount ??
          KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.minimumPageCount,
      },
      input: {
        fileName: draft.sourceFileName ?? draft.id,
        format: (draft.format as 'txt' | 'csv') ?? 'txt',
        hasPhoto: preview.parsed.kindCounts.photo > 0,
      },
      preview,
      result,
      errorMessage: draft.errorMessage ?? undefined,
    };
  }

  private parsePreviewPayload(
    payload: Prisma.JsonValue | null,
  ): BookCreationJobRecord['preview'] | null {
    if (!payload) {
      return null;
    }

    return payload as BookCreationJobRecord['preview'];
  }

  private parseResultPayload(
    payload: Prisma.JsonValue | null,
  ): BookCreationJobRecord['result'] | undefined {
    if (!payload) {
      return undefined;
    }

    return payload as BookCreationJobRecord['result'];
  }

  private normalizeStatus(status: string): BookCreationJobRecord['status'] {
    return status === 'ready' || status === 'failed' ? status : 'processing';
  }

  private normalizePhase(phase: string): BookCreationJobRecord['phase'] {
    const allowed: BookCreationJobRecord['phase'][] = [
      'parsing',
      'planning',
      'creating_book',
      'uploading_photo',
      'building_cover',
      'building_pages',
      'finalizing',
      'ready',
      'failed',
    ];

    return allowed.includes(phase as BookCreationJobRecord['phase'])
      ? (phase as BookCreationJobRecord['phase'])
      : 'planning';
  }

  private async appendPage(input: {
    client: ReturnType<BookPrintRuntimeService['getClient']>;
    bookUid: string;
    coverPhotoReference: string;
    page: JobAssemblyPage;
    title: string;
    author: string;
  }) {
    if (input.page.kind === 'divider') {
      return input.client.appendContent({
        bookUid: input.bookUid,
        bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
        theme: PRODUCT_BUNDLE.theme,
        templateUid: PRODUCT_BUNDLE.dividerTemplateUid,
        templateKind: 'divider',
        breakBefore: 'page',
        parameters: {
          chapterNum: input.page.chapterNum,
          seasonTitle: input.page.seasonTitle,
          year: input.page.year,
        },
      });
    }

    if (input.page.kind === 'publish') {
      return input.client.appendContent({
        bookUid: input.bookUid,
        bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
        theme: PRODUCT_BUNDLE.theme,
        templateUid: PRODUCT_BUNDLE.publishTemplateUid,
        templateKind: 'publish',
        breakBefore: 'page',
        parameters: {
          photo: input.coverPhotoReference,
          title: input.page.title,
          publishDate: input.page.publishDate,
          author: input.page.author || input.author,
          hashtags: input.page.hashtags,
          publisher: input.page.publisher,
        },
      });
    }

    const templateUid =
      PRODUCT_BUNDLE.contentTemplateUids[input.page.suggestedContentTemplate];

    return input.client.appendContent({
      bookUid: input.bookUid,
      bookSpecUid: PRODUCT_BUNDLE.bookSpecUid,
      theme: PRODUCT_BUNDLE.theme,
      templateUid,
      templateKind: 'content',
      breakBefore: 'page',
      parameters:
        input.page.suggestedContentTemplate === 'diary-gallery'
          ? {
              date: input.page.contentDate,
              collagePhotos: input.page.galleryPhotoFileNames?.length
                ? input.page.galleryPhotoFileNames
                : [input.coverPhotoReference],
            }
          : input.page.suggestedContentTemplate === 'diary-long-text'
            ? {
                date: input.page.contentDate,
                title: input.page.contentTitle,
                diaryText: input.page.contentBody,
              }
            : {
                photo1: input.page.photoFileName ?? input.coverPhotoReference,
                date: input.page.contentDate,
                title: input.page.contentTitle,
                diaryText: input.page.contentBody,
              },
    });
  }

  private resolveInputPhotos(input: BookCreationJobInput) {
    if (input.photoAssets?.length) {
      return input.photoAssets.map((photo) => ({
        ...photo,
        capturedOn: photo.capturedOn ?? null,
      }));
    }

    if (!input.primaryPhotoBytesBase64) {
      return [];
    }

    return [
      {
        name: input.primaryPhotoName ?? 'cover.png',
        mimeType: input.primaryPhotoMimeType ?? 'image/png',
        bytesBase64: input.primaryPhotoBytesBase64,
        capturedOn: null,
      },
    ];
  }

  private buildAssemblyPagesFromPlannedPagePlan(input: {
    pagePlan: BookCreationJobRecord['preview']['assemblyDraft']['pagePlan'];
    uploadedPhotos: UploadedJobPhoto[];
  }): JobAssemblyPage[] {
    const datedPhotosByMonthDay = new Map<string, UploadedJobPhoto[]>();
    const undatedPhotos: UploadedJobPhoto[] = [];

    for (const photo of input.uploadedPhotos) {
      const dayKey = this.normalizeCapturedMonthDay(photo.capturedOn);

      if (!dayKey) {
        undatedPhotos.push(photo);
        continue;
      }

      const current = datedPhotosByMonthDay.get(dayKey) ?? [];
      current.push(photo);
      datedPhotosByMonthDay.set(dayKey, current);
    }

    return input.pagePlan.map<JobAssemblyPage>((page) => {
      if (page.kind === 'divider') {
        return page;
      }

      if (page.kind === 'publish') {
        return page;
      }

      const datedPhotos = this.takeDatedPhotosForContentDate(
        datedPhotosByMonthDay,
        page.contentDate,
        page.suggestedContentTemplate === 'diary-gallery'
          ? GALLERY_PAGE_SIZE
          : 1,
      );
      const fallbackPhotos = this.takeFallbackPhotos(
        undatedPhotos,
        page.suggestedContentTemplate === 'diary-gallery'
          ? GALLERY_PAGE_SIZE
          : 1,
      );
      const resolvedPhotos = [...datedPhotos, ...fallbackPhotos];

      return {
        kind: 'content',
        suggestedContentTemplate: page.suggestedContentTemplate,
        contentDate: page.contentDate,
        contentTitle: page.contentTitle,
        contentBody: page.contentBody,
        photoFileName: resolvedPhotos[0]?.fileName ?? null,
        galleryPhotoFileNames: resolvedPhotos.map((photo) => photo.fileName),
      };
    });
  }

  private buildAssemblyPagesFromOverride(input: {
    pagePlanOverride: NonNullable<BookCreationJobInput['pagePlanOverride']>;
    uploadedPhotos: UploadedJobPhoto[];
  }): JobAssemblyPage[] {
    const fileNameByOriginalName = new Map(
      input.uploadedPhotos.map((photo) => [photo.name, photo.fileName]),
    );

    return input.pagePlanOverride.map<JobAssemblyPage>((page) => {
      if (page.kind === 'divider') {
        return page;
      }

      if (page.kind === 'publish') {
        return page;
      }

      const resolvedPhotoFileNames = (page.assignedPhotoNames ?? [])
        .map((name) => fileNameByOriginalName.get(name))
        .filter((value): value is string => Boolean(value));

      return {
        kind: 'content',
        suggestedContentTemplate: page.suggestedContentTemplate,
        contentDate: page.contentDate,
        contentTitle: page.contentTitle,
        contentBody: page.contentBody,
        photoFileName: resolvedPhotoFileNames[0] ?? null,
        galleryPhotoFileNames: resolvedPhotoFileNames,
      };
    });
  }

  private normalizeCapturedMonthDay(value?: string | null) {
    if (!value) {
      return null;
    }

    const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
    if (!match) {
      return null;
    }

    const [, month = '01', day = '01'] = match[1].split('-');
    return `${month}-${day}`;
  }

  private normalizeContentDateToMonthDay(value: string) {
    const match = value.trim().match(/^(\d{1,2})\.(\d{1,2})$/);

    if (!match) {
      return null;
    }

    const [, month, day] = match;
    return `${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }

  private takeDatedPhotosForContentDate(
    datedPhotosByMonthDay: Map<string, UploadedJobPhoto[]>,
    contentDate: string,
    count: number,
  ) {
    const monthDay = this.normalizeContentDateToMonthDay(contentDate);

    if (!monthDay) {
      return [];
    }

    const datedPhotos = datedPhotosByMonthDay.get(monthDay) ?? [];
    const selected = datedPhotos.splice(0, count);

    if (datedPhotos.length === 0) {
      datedPhotosByMonthDay.delete(monthDay);
    }

    return selected;
  }

  private takeFallbackPhotos(undatedPhotos: UploadedJobPhoto[], count: number) {
    const selected: UploadedJobPhoto[] = [];

    while (selected.length < count && undatedPhotos.length > 0) {
      const next = undatedPhotos.shift();

      if (next) {
        selected.push(next);
      }
    }

    return selected;
  }

  private toPublishDate(value: string) {
    const [year = '2025', month = '01', day = '01'] = value.split('-');

    return `${year}년 ${Number(month)}월 ${Number(day)}일`;
  }

  private chunkPhotoFileNames(fileNames: string[], size: number) {
    const chunks: string[][] = [];

    for (let index = 0; index < fileNames.length; index += size) {
      chunks.push(fileNames.slice(index, index + size));
    }

    return chunks;
  }
}
