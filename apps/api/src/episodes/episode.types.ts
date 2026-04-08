import { ParsedKakaoMessage } from '../kakao-import/kakao-export.types';

export type EpisodePhotoAsset = {
  assetId: string;
  path: string;
  photoDate: string;
};

export type EpisodeGroupingInput = {
  episodeIdPrefix?: string;
  messages: ParsedKakaoMessage[];
  photoAssets: EpisodePhotoAsset[];
};

export type DerivedEpisode = {
  episodeId: string;
  episodeDate: string;
  messageIds: string[];
  heroPhotoAssetId: string | null;
  matchedPhotoAssetIds: string[];
  estimatedPageCount: number;
};

export type EpisodeDraftConnection = {
  draftSeedId: string;
  episodeOrder: number;
};

export type ConnectedEpisode = DerivedEpisode & {
  draftConnection: EpisodeDraftConnection;
};
