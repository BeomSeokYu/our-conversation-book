import fs from 'node:fs';
import path from 'node:path';
import { ParsedArtifact, RawSource } from '@prisma/client';
import { KakaoExportParserService } from './kakao-export-parser.service';
import { KakaoRawSourceService } from './kakao-raw-source.service';
import { PrismaService } from '../prisma/prisma.service';

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..', '..');
}

type RawSourceCreateResult = RawSource & {
  parsedArtifacts: ParsedArtifact[];
};

type RawSourceCreateArgs = {
  data: {
    provider: string;
    format: string;
    originKind: string;
    originalFilename: string;
    sourcePath?: string;
    checksumSha256: string;
    content: string;
    metadata: {
      conversationTitle: string | null;
      exportedAt: string | null;
    };
    parsedArtifacts: {
      create: {
        artifactType: string;
        schemaVersion: number;
        messageCount: number;
        payload: {
          provider: string;
          format: string;
          metadata: {
            conversationTitle: string | null;
            exportedAt: string | null;
          };
          messages: Array<{
            speaker: string;
            sentAt: string;
            kind: string;
          }>;
        };
      };
    };
  };
};

function firstCreateArgs(
  mock: jest.Mock<Promise<RawSourceCreateResult>, [unknown]>,
) {
  const firstCall = mock.mock.calls[0];

  if (!firstCall) {
    throw new Error('expected prisma.rawSource.create to be called');
  }

  return firstCall[0] as RawSourceCreateArgs;
}

describe('KakaoRawSourceService', () => {
  let prisma: {
    rawSource: {
      create: jest.Mock<Promise<RawSourceCreateResult>, [unknown]>;
    };
  };
  let service: KakaoRawSourceService;

  beforeEach(() => {
    prisma = {
      rawSource: {
        create: jest.fn<Promise<RawSourceCreateResult>, [unknown]>(),
      },
    };

    service = new KakaoRawSourceService(
      new KakaoExportParserService(),
      prisma as unknown as PrismaService,
    );
  });

  it('ingests a CSV fixture and persists a linked parsed artifact', async () => {
    const csvPath = 'fixtures/kakao/format-samples/macos-export.csv';
    const content = fs.readFileSync(path.join(projectRoot(), csvPath), 'utf8');

    prisma.rawSource.create.mockImplementation((args) => {
      const input = args as RawSourceCreateArgs;
      const parsedArtifact = {
        id: 'artifact-csv-001',
        rawSourceId: 'raw-csv-001',
        artifactType: input.data.parsedArtifacts.create.artifactType,
        schemaVersion: input.data.parsedArtifacts.create.schemaVersion,
        messageCount: input.data.parsedArtifacts.create.messageCount,
        payload: input.data.parsedArtifacts.create.payload,
        createdAt: new Date('2026-04-06T00:00:00.000Z'),
        updatedAt: new Date('2026-04-06T00:00:00.000Z'),
      } satisfies ParsedArtifact;

      return Promise.resolve({
        id: 'raw-csv-001',
        provider: input.data.provider,
        format: input.data.format,
        originKind: input.data.originKind,
        originalFilename: input.data.originalFilename,
        sourcePath: input.data.sourcePath ?? null,
        checksumSha256: input.data.checksumSha256,
        content: input.data.content,
        metadata: input.data.metadata,
        createdAt: new Date('2026-04-06T00:00:00.000Z'),
        updatedAt: new Date('2026-04-06T00:00:00.000Z'),
        parsedArtifacts: [parsedArtifact],
      });
    });

    const result = await service.ingestFixture(csvPath);
    const createArgs = firstCreateArgs(prisma.rawSource.create);

    expect(prisma.rawSource.create).toHaveBeenCalledTimes(1);
    expect(createArgs.data.provider).toBe('kakao');
    expect(createArgs.data.format).toBe('csv');
    expect(createArgs.data.originKind).toBe('fixture');
    expect(createArgs.data.originalFilename).toBe('macos-export.csv');
    expect(createArgs.data.sourcePath).toBe(csvPath);
    expect(createArgs.data.content).toBe(content);
    expect(createArgs.data.parsedArtifacts.create.artifactType).toBe(
      'normalized_messages',
    );
    expect(createArgs.data.parsedArtifacts.create.schemaVersion).toBe(1);
    expect(createArgs.data.parsedArtifacts.create.messageCount).toBe(8);
    expect(createArgs.data.parsedArtifacts.create.payload.format).toBe('csv');
    expect(
      createArgs.data.parsedArtifacts.create.payload.messages[0],
    ).toMatchObject({
      speaker: '민아',
      sentAt: '2025-03-14T18:02:11+09:00',
    });
    expect(result.rawSource.id).toBe('raw-csv-001');
    expect(result.parsedArtifact.id).toBe('artifact-csv-001');
    expect(result.parsedArtifact.rawSourceId).toBe(result.rawSource.id);
    expect(result.parsed.messages).toHaveLength(8);
  });

  it('ingests TXT content directly with the same normalized artifact contract', async () => {
    prisma.rawSource.create.mockImplementation((args) => {
      const input = args as RawSourceCreateArgs;
      const parsedArtifact = {
        id: 'artifact-txt-001',
        rawSourceId: 'raw-txt-001',
        artifactType: input.data.parsedArtifacts.create.artifactType,
        schemaVersion: input.data.parsedArtifacts.create.schemaVersion,
        messageCount: input.data.parsedArtifacts.create.messageCount,
        payload: input.data.parsedArtifacts.create.payload,
        createdAt: new Date('2026-04-06T00:00:00.000Z'),
        updatedAt: new Date('2026-04-06T00:00:00.000Z'),
      } satisfies ParsedArtifact;

      return Promise.resolve({
        id: 'raw-txt-001',
        provider: input.data.provider,
        format: input.data.format,
        originKind: input.data.originKind,
        originalFilename: input.data.originalFilename,
        sourcePath: input.data.sourcePath ?? null,
        checksumSha256: input.data.checksumSha256,
        content: input.data.content,
        metadata: input.data.metadata,
        createdAt: new Date('2026-04-06T00:00:00.000Z'),
        updatedAt: new Date('2026-04-06T00:00:00.000Z'),
        parsedArtifacts: [parsedArtifact],
      });
    });

    const txtContent = fs.readFileSync(
      path.join(
        projectRoot(),
        'fixtures/kakao/format-samples/windows-export.txt',
      ),
      'utf8',
    );
    const result = await service.ingestRawSource({
      fileName: 'windows-export.txt',
      content: txtContent,
      format: 'txt',
      originKind: 'upload',
    });
    const createArgs = firstCreateArgs(prisma.rawSource.create);

    expect(createArgs.data.provider).toBe('kakao');
    expect(createArgs.data.format).toBe('txt');
    expect(createArgs.data.originKind).toBe('upload');
    expect(createArgs.data.originalFilename).toBe('windows-export.txt');
    expect(createArgs.data.parsedArtifacts.create.messageCount).toBe(13);
    expect(createArgs.data.parsedArtifacts.create.payload.format).toBe('txt');
    expect(createArgs.data.parsedArtifacts.create.payload.metadata).toEqual({
      conversationTitle: '민아 님과 카카오톡 대화',
      exportedAt: '2026-04-06T21:40:12+09:00',
    });
    expect(result.parsedArtifact.rawSourceId).toBe(result.rawSource.id);
    expect(result.parsed.messages[2]?.kind).toBe('photo');
    expect(result.parsed.messages[3]?.kind).toBe('file');
  });
});
