import { Injectable } from '@nestjs/common';
import { EpisodeGroupingInput, DerivedEpisode } from './episode.types';

@Injectable()
export class EpisodeGroupingService {
  groupEpisodes(input: EpisodeGroupingInput): DerivedEpisode[] {
    if (input.messages.length === 0) {
      return [];
    }

    const groups = new Map<
      string,
      {
        messageIds: string[];
      }
    >();

    for (const message of input.messages) {
      const episodeDate = this.calendarDate(message.sentAt);
      const group = groups.get(episodeDate) ?? {
        messageIds: [],
      };

      group.messageIds.push(message.id);
      groups.set(episodeDate, group);
    }

    return Array.from(groups.entries()).map(([episodeDate, group], index) => {
      const matchedPhotoAssetIds = input.photoAssets
        .filter((photoAsset) => photoAsset.photoDate === episodeDate)
        .map((photoAsset) => photoAsset.assetId);
      const heroPhotoAssetId = matchedPhotoAssetIds[0] ?? null;

      return {
        episodeId: this.episodeId(input.episodeIdPrefix, index + 1),
        episodeDate,
        messageIds: group.messageIds,
        heroPhotoAssetId,
        matchedPhotoAssetIds,
        estimatedPageCount: this.estimatedPageCount(
          matchedPhotoAssetIds.length,
        ),
      };
    });
  }

  private calendarDate(sentAt: string) {
    return sentAt.slice(0, 10);
  }

  private episodeId(prefix: string | undefined, index: number) {
    const stableIndex = String(index).padStart(2, '0');

    if (!prefix) {
      return `episode-${stableIndex}`;
    }

    return `${prefix}-episode-${stableIndex}`;
  }

  private estimatedPageCount(photoMatchCount: number) {
    return photoMatchCount > 0 ? 2 : 1;
  }
}
