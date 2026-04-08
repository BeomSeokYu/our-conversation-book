import { Injectable, NotFoundException } from '@nestjs/common';
import { ParsedArtifact, Prisma, RawSource } from '@prisma/client';
import {
  DemoFixtureRecord,
  DemoFixturesService,
} from '../demo-fixtures/demo-fixtures.service';
import { ConnectedEpisode, DerivedEpisode } from '../episodes/episode.types';
import { EpisodeGroupingService } from '../episodes/episode-grouping.service';
import { KakaoExportFormat, ParsedKakaoExport } from './kakao-export.types';
import { KakaoExportParserService } from './kakao-export-parser.service';
import { PrismaService } from '../prisma/prisma.service';

type DerivedArtifactsForSource = {
  rawSource: RawSource;
  parsedMessagesArtifact: ParsedArtifact;
  episodeArtifact: ParsedArtifact;
  parsed: ParsedKakaoExport;
  episodes: ConnectedEpisode[];
};

@Injectable()
export class KakaoArtifactPipelineService {
  constructor(
    private readonly demoFixturesService: DemoFixturesService,
    private readonly episodeGroupingService: EpisodeGroupingService,
    private readonly kakaoExportParserService: KakaoExportParserService,
    private readonly prisma: PrismaService,
  ) {}

  async deriveArtifactsForSource(
    sourceId: string,
  ): Promise<DerivedArtifactsForSource> {
    const rawSource = await this.prisma.rawSource.findUnique({
      where: {
        id: sourceId,
      },
    });

    if (!rawSource) {
      throw new NotFoundException(`raw source not found: ${sourceId}`);
    }

    const parsed = this.kakaoExportParserService.parse({
      fileName: rawSource.originalFilename,
      content: rawSource.content,
      format: rawSource.format as KakaoExportFormat,
    });
    const fixture = this.resolveFixture(rawSource);
    const photoAssets = fixture
      ? this.demoFixturesService.getFixturePhotoAssets(fixture.id)
      : [];
    const groupedEpisodes = this.episodeGroupingService.groupEpisodes({
      episodeIdPrefix: fixture?.id,
      messages: parsed.messages,
      photoAssets,
    });
    const episodes = this.connectEpisodes(rawSource, groupedEpisodes);
    const parsedMessagesArtifact = await this.upsertParsedArtifact({
      rawSourceId: rawSource.id,
      artifactType: 'normalized_messages',
      messageCount: parsed.messages.length,
      payload: {
        provider: parsed.provider,
        format: parsed.format,
        metadata: parsed.metadata,
        messages: parsed.messages,
      },
    });
    const episodeArtifact = await this.upsertParsedArtifact({
      rawSourceId: rawSource.id,
      artifactType: 'derived_episodes',
      messageCount: parsed.messages.length,
      payload: {
        sourceArtifactType: 'normalized_messages',
        photoAssets,
        episodes,
      },
    });

    return {
      rawSource,
      parsedMessagesArtifact,
      episodeArtifact,
      parsed,
      episodes,
    };
  }

  private resolveFixture(rawSource: RawSource): DemoFixtureRecord | null {
    if (rawSource.originKind !== 'fixture' || !rawSource.sourcePath) {
      return null;
    }

    return this.demoFixturesService.findFixtureByChatPath(rawSource.sourcePath);
  }

  private connectEpisodes(
    rawSource: RawSource,
    episodes: DerivedEpisode[],
  ): ConnectedEpisode[] {
    const draftSeedId = `draft-${rawSource.id}`;

    return episodes.map((episode, index) => ({
      ...episode,
      draftConnection: {
        draftSeedId,
        episodeOrder: index + 1,
      },
    }));
  }

  private upsertParsedArtifact(input: {
    rawSourceId: string;
    artifactType: string;
    messageCount: number;
    payload: Prisma.InputJsonValue;
  }) {
    return this.prisma.parsedArtifact.upsert({
      where: {
        rawSourceId_artifactType: {
          rawSourceId: input.rawSourceId,
          artifactType: input.artifactType,
        },
      },
      create: {
        rawSourceId: input.rawSourceId,
        artifactType: input.artifactType,
        schemaVersion: 1,
        messageCount: input.messageCount,
        payload: input.payload,
      },
      update: {
        schemaVersion: 1,
        messageCount: input.messageCount,
        payload: input.payload,
      },
    });
  }
}
