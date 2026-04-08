import fs from 'node:fs';
import path from 'node:path';
import { ParsedArtifact, RawSource } from '@prisma/client';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import { DemoBookPrintClient } from '../bookprint/demo-bookprint.client';
import { LiveBookPrintClient } from '../bookprint/live-bookprint.client';
import { DemoFixturesService } from '../demo-fixtures/demo-fixtures.service';
import { EpisodeGroupingService } from '../episodes/episode-grouping.service';
import { KakaoArtifactPipelineService } from './kakao-artifact-pipeline.service';
import { KakaoExportParserService } from './kakao-export-parser.service';
import { KakaoRawSourceService } from './kakao-raw-source.service';
import { PrismaService } from '../prisma/prisma.service';

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..', '..');
}

function createDemoFixturesService() {
  const demoBookPrintClient = new DemoBookPrintClient();
  const runtime = new BookPrintRuntimeService(
    demoBookPrintClient,
    new LiveBookPrintClient(),
  );

  return new DemoFixturesService(runtime);
}

type RawSourceRecord = RawSource;
type ParsedArtifactRecord = ParsedArtifact;

function createInMemoryPrisma() {
  const rawSources = new Map<string, RawSourceRecord>();
  const parsedArtifacts = new Map<string, ParsedArtifactRecord>();
  let rawSourceSequence = 1;
  let artifactSequence = 1;

  return {
    state: {
      rawSources,
      parsedArtifacts,
    },
    rawSource: {
      create: jest.fn((args: unknown) => {
        const input = args as {
          data: {
            provider: string;
            format: string;
            originKind: string;
            originalFilename: string;
            sourcePath?: string;
            checksumSha256: string;
            content: string;
            metadata: object | null;
            parsedArtifacts: {
              create: {
                artifactType: string;
                schemaVersion: number;
                messageCount: number;
                payload: object;
              };
            };
          };
          include?: {
            parsedArtifacts?: boolean;
          };
        };
        const now = new Date(
          `2026-04-06T00:00:${String(rawSourceSequence).padStart(2, '0')}.000Z`,
        );
        const rawSourceId = `raw-source-${String(rawSourceSequence).padStart(3, '0')}`;
        rawSourceSequence += 1;
        const rawSource = {
          id: rawSourceId,
          provider: input.data.provider,
          format: input.data.format,
          originKind: input.data.originKind,
          originalFilename: input.data.originalFilename,
          sourcePath: input.data.sourcePath ?? null,
          checksumSha256: input.data.checksumSha256,
          content: input.data.content,
          metadata: input.data.metadata,
          createdAt: now,
          updatedAt: now,
        } satisfies RawSourceRecord;
        const artifactId = `artifact-${String(artifactSequence).padStart(3, '0')}`;
        artifactSequence += 1;
        const parsedArtifact = {
          id: artifactId,
          rawSourceId,
          artifactType: input.data.parsedArtifacts.create.artifactType,
          schemaVersion: input.data.parsedArtifacts.create.schemaVersion,
          messageCount: input.data.parsedArtifacts.create.messageCount,
          payload: input.data.parsedArtifacts.create.payload,
          createdAt: now,
          updatedAt: now,
        } satisfies ParsedArtifactRecord;

        rawSources.set(rawSourceId, rawSource);
        parsedArtifacts.set(
          `${rawSourceId}:${parsedArtifact.artifactType}`,
          parsedArtifact,
        );

        return Promise.resolve({
          ...rawSource,
          parsedArtifacts: input.include?.parsedArtifacts
            ? [parsedArtifact]
            : [],
        });
      }),
      findUnique: jest.fn((args: unknown) => {
        const input = args as {
          where: {
            id: string;
          };
        };

        return Promise.resolve(rawSources.get(input.where.id) ?? null);
      }),
    },
    parsedArtifact: {
      upsert: jest.fn((args: unknown) => {
        const input = args as {
          where: {
            rawSourceId_artifactType: {
              rawSourceId: string;
              artifactType: string;
            };
          };
          create: {
            rawSourceId: string;
            artifactType: string;
            schemaVersion: number;
            messageCount: number;
            payload: object;
          };
          update: {
            schemaVersion: number;
            messageCount: number;
            payload: object;
          };
        };
        const key = `${input.where.rawSourceId_artifactType.rawSourceId}:${input.where.rawSourceId_artifactType.artifactType}`;
        const existing = parsedArtifacts.get(key);

        if (existing) {
          const updated = {
            ...existing,
            schemaVersion: input.update.schemaVersion,
            messageCount: input.update.messageCount,
            payload: input.update.payload,
            updatedAt: new Date('2026-04-06T00:10:00.000Z'),
          } satisfies ParsedArtifactRecord;

          parsedArtifacts.set(key, updated);

          return Promise.resolve(updated);
        }

        const created = {
          id: `artifact-${String(artifactSequence).padStart(3, '0')}`,
          rawSourceId: input.create.rawSourceId,
          artifactType: input.create.artifactType,
          schemaVersion: input.create.schemaVersion,
          messageCount: input.create.messageCount,
          payload: input.create.payload,
          createdAt: new Date('2026-04-06T00:10:00.000Z'),
          updatedAt: new Date('2026-04-06T00:10:00.000Z'),
        } satisfies ParsedArtifactRecord;
        artifactSequence += 1;
        parsedArtifacts.set(key, created);

        return Promise.resolve(created);
      }),
    },
  };
}

describe('KakaoArtifactPipelineService integration', () => {
  it('derives normalized messages and episode artifacts for a fixture raw source', async () => {
    const prisma = createInMemoryPrisma();
    const demoFixturesService = createDemoFixturesService();
    const kakaoExportParserService = new KakaoExportParserService();
    const kakaoRawSourceService = new KakaoRawSourceService(
      kakaoExportParserService,
      prisma as unknown as PrismaService,
    );
    const service = new KakaoArtifactPipelineService(
      demoFixturesService,
      new EpisodeGroupingService(),
      kakaoExportParserService,
      prisma as unknown as PrismaService,
    );

    const ingested = await kakaoRawSourceService.ingestFixture(
      'fixtures/kakao/txt-photo/chat.txt',
    );
    const result = await service.deriveArtifactsForSource(
      ingested.rawSource.id,
    );
    const derivedArtifact = prisma.state.parsedArtifacts.get(
      `${ingested.rawSource.id}:derived_episodes`,
    );

    expect(result.rawSource.id).toBe(ingested.rawSource.id);
    expect(result.parsed.messages).toHaveLength(12);
    expect(result.episodes).toHaveLength(2);
    expect(result.episodes[1]).toMatchObject({
      episodeDate: '2023-08-12',
      heroPhotoAssetId: 'txt-photo-photo-02',
      draftConnection: {
        draftSeedId: `draft-${ingested.rawSource.id}`,
        episodeOrder: 2,
      },
    });
    expect(result.parsedMessagesArtifact.messageCount).toBe(12);
    expect(result.episodeArtifact.artifactType).toBe('derived_episodes');
    expect(derivedArtifact?.payload).toMatchObject({
      sourceArtifactType: 'normalized_messages',
      episodes: [
        expect.objectContaining({
          episodeDate: '2023-08-11',
          matchedPhotoAssetIds: ['txt-photo-photo-01'],
        }),
        expect.objectContaining({
          episodeDate: '2023-08-12',
          heroPhotoAssetId: 'txt-photo-photo-02',
          draftConnection: {
            draftSeedId: `draft-${ingested.rawSource.id}`,
            episodeOrder: 2,
          },
        }),
      ],
    });
    expect(
      Array.from(prisma.state.parsedArtifacts.values())
        .filter((artifact) => artifact.rawSourceId === ingested.rawSource.id)
        .map((artifact) => artifact.artifactType)
        .sort(),
    ).toEqual(['derived_episodes', 'normalized_messages']);
  });

  it('keeps parser and grouping regressions visible through message and episode counts', async () => {
    const prisma = createInMemoryPrisma();
    const demoFixturesService = createDemoFixturesService();
    const kakaoExportParserService = new KakaoExportParserService();
    const kakaoRawSourceService = new KakaoRawSourceService(
      kakaoExportParserService,
      prisma as unknown as PrismaService,
    );
    const service = new KakaoArtifactPipelineService(
      demoFixturesService,
      new EpisodeGroupingService(),
      kakaoExportParserService,
      prisma as unknown as PrismaService,
    );
    const content = fs.readFileSync(
      path.join(
        projectRoot(),
        'fixtures/kakao/format-samples/macos-export.csv',
      ),
      'utf8',
    );
    const ingested = await kakaoRawSourceService.ingestRawSource({
      fileName: 'macos-export.csv',
      content,
      format: 'csv',
      originKind: 'fixture',
      sourcePath: 'fixtures/kakao/format-samples/macos-export.csv',
    });

    const result = await service.deriveArtifactsForSource(
      ingested.rawSource.id,
    );

    expect(result.parsed.messages).toHaveLength(8);
    expect(result.episodes).toHaveLength(2);
    expect(result.episodes[0]?.draftConnection).toEqual({
      draftSeedId: `draft-${ingested.rawSource.id}`,
      episodeOrder: 1,
    });
    expect(result.episodes[0]?.heroPhotoAssetId).toBeNull();
    expect(result.episodes[1]?.heroPhotoAssetId).toBeNull();
  });
});
