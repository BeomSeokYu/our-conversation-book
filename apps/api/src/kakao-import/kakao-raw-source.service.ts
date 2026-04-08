import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Injectable } from '@nestjs/common';
import { ParsedArtifact, Prisma, RawSource } from '@prisma/client';
import {
  IngestKakaoRawSourceInput,
  KakaoExportFormat,
  ParsedKakaoExport,
} from './kakao-export.types';
import { KakaoExportParserService } from './kakao-export-parser.service';
import { PrismaService } from '../prisma/prisma.service';

type IngestedKakaoRawSource = {
  rawSource: RawSource;
  parsedArtifact: ParsedArtifact;
  parsed: ParsedKakaoExport;
};

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..', '..');
}

@Injectable()
export class KakaoRawSourceService {
  constructor(
    private readonly kakaoExportParserService: KakaoExportParserService,
    private readonly prisma: PrismaService,
  ) {}

  async ingestFixture(filePath: string): Promise<IngestedKakaoRawSource> {
    const absolutePath = this.resolveProjectPath(filePath);
    const relativePath = path
      .relative(projectRoot(), absolutePath)
      .split(path.sep)
      .join(path.posix.sep);

    return this.ingestRawSource({
      fileName: path.basename(absolutePath),
      content: fs.readFileSync(absolutePath, 'utf8'),
      format: this.detectFormat(relativePath),
      originKind: 'fixture',
      sourcePath: relativePath,
    });
  }

  async ingestRawSource(
    input: IngestKakaoRawSourceInput,
  ): Promise<IngestedKakaoRawSource> {
    const parsed = this.kakaoExportParserService.parse({
      fileName: input.fileName,
      content: input.content,
      format: input.format,
    });
    const payload = {
      provider: parsed.provider,
      format: parsed.format,
      metadata: parsed.metadata,
      messages: parsed.messages,
    } satisfies Prisma.InputJsonValue;

    const rawSourceRecord = await this.prisma.rawSource.create({
      data: {
        provider: parsed.provider,
        format: parsed.format,
        originKind: input.originKind,
        originalFilename: input.fileName,
        sourcePath: input.sourcePath,
        checksumSha256: this.checksum(input.content),
        content: input.content,
        metadata: parsed.metadata satisfies Prisma.InputJsonValue,
        parsedArtifacts: {
          create: {
            artifactType: 'normalized_messages',
            schemaVersion: 1,
            messageCount: parsed.messages.length,
            payload,
          },
        },
      },
      include: {
        parsedArtifacts: true,
      },
    });
    const parsedArtifact = rawSourceRecord.parsedArtifacts[0];

    if (!parsedArtifact) {
      throw new Error('parsed artifact was not created');
    }

    const rawSource: RawSource = {
      id: rawSourceRecord.id,
      provider: rawSourceRecord.provider,
      format: rawSourceRecord.format,
      originKind: rawSourceRecord.originKind,
      originalFilename: rawSourceRecord.originalFilename,
      sourcePath: rawSourceRecord.sourcePath,
      checksumSha256: rawSourceRecord.checksumSha256,
      content: rawSourceRecord.content,
      metadata: rawSourceRecord.metadata,
      createdAt: rawSourceRecord.createdAt,
      updatedAt: rawSourceRecord.updatedAt,
    };

    return {
      rawSource,
      parsedArtifact,
      parsed,
    };
  }

  private resolveProjectPath(filePath: string) {
    const root = projectRoot();
    const absolutePath = path.isAbsolute(filePath)
      ? path.resolve(filePath)
      : path.resolve(root, filePath);
    const relativePath = path.relative(root, absolutePath);

    if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
      throw new Error(`fixture path must stay inside the repo: ${filePath}`);
    }

    return absolutePath;
  }

  private detectFormat(filePath: string): KakaoExportFormat {
    const extension = path.extname(filePath).toLowerCase();

    if (extension === '.csv') {
      return 'csv';
    }

    return 'txt';
  }

  private checksum(content: string) {
    return crypto.createHash('sha256').update(content).digest('hex');
  }
}
