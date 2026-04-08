import fs from 'node:fs';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';
import { DemoBookPrintClient } from '../bookprint/demo-bookprint.client';
import { LiveBookPrintClient } from '../bookprint/live-bookprint.client';
import { DemoFixturesService } from '../demo-fixtures/demo-fixtures.service';
import { KakaoExportParserService } from '../kakao-import/kakao-export-parser.service';
import { EpisodeGroupingService } from './episode-grouping.service';

function createDemoFixturesService() {
  const demoBookPrintClient = new DemoBookPrintClient();
  const runtime = new BookPrintRuntimeService(
    demoBookPrintClient,
    new LiveBookPrintClient(),
  );

  return new DemoFixturesService(runtime);
}

describe('EpisodeGroupingService', () => {
  const demoFixturesService = createDemoFixturesService();
  const kakaoExportParserService = new KakaoExportParserService();
  const service = new EpisodeGroupingService();

  it('groups the txt-only fixture by calendar date without splitting by time gaps', () => {
    const fixture = demoFixturesService.getFixtureRecord('txt-only');
    const parsed = kakaoExportParserService.parse({
      fileName: 'chat.txt',
      content: fs.readFileSync(
        demoFixturesService.resolveFixturePath(fixture.chatTxt),
        'utf8',
      ),
      format: 'txt',
    });

    const episodes = service.groupEpisodes({
      episodeIdPrefix: fixture.id,
      messages: parsed.messages,
      photoAssets: demoFixturesService.getFixturePhotoAssets(fixture.id),
    });

    expect(episodes).toEqual([
      {
        episodeId: 'txt-only-episode-01',
        episodeDate: '2023-06-14',
        messageIds: [
          'kakao-txt-0001',
          'kakao-txt-0002',
          'kakao-txt-0003',
          'kakao-txt-0004',
        ],
        heroPhotoAssetId: null,
        matchedPhotoAssetIds: [],
        estimatedPageCount: 1,
      },
      {
        episodeId: 'txt-only-episode-02',
        episodeDate: '2023-06-21',
        messageIds: [
          'kakao-txt-0005',
          'kakao-txt-0006',
          'kakao-txt-0007',
          'kakao-txt-0008',
        ],
        heroPhotoAssetId: null,
        matchedPhotoAssetIds: [],
        estimatedPageCount: 1,
      },
      {
        episodeId: 'txt-only-episode-03',
        episodeDate: '2023-07-02',
        messageIds: [
          'kakao-txt-0009',
          'kakao-txt-0010',
          'kakao-txt-0011',
          'kakao-txt-0012',
        ],
        heroPhotoAssetId: null,
        matchedPhotoAssetIds: [],
        estimatedPageCount: 1,
      },
    ]);
  });

  it('matches photo assets only when photoDate equals episodeDate', () => {
    const fixture = demoFixturesService.getFixtureRecord('txt-photo');
    const parsed = kakaoExportParserService.parse({
      fileName: 'chat.txt',
      content: fs.readFileSync(
        demoFixturesService.resolveFixturePath(fixture.chatTxt),
        'utf8',
      ),
      format: 'txt',
    });

    const episodes = service.groupEpisodes({
      episodeIdPrefix: fixture.id,
      messages: parsed.messages,
      photoAssets: demoFixturesService.getFixturePhotoAssets(fixture.id),
    });

    expect(episodes).toEqual([
      {
        episodeId: 'txt-photo-episode-01',
        episodeDate: '2023-08-11',
        messageIds: [
          'kakao-txt-0001',
          'kakao-txt-0002',
          'kakao-txt-0003',
          'kakao-txt-0004',
        ],
        heroPhotoAssetId: 'txt-photo-photo-01',
        matchedPhotoAssetIds: ['txt-photo-photo-01'],
        estimatedPageCount: 2,
      },
      {
        episodeId: 'txt-photo-episode-02',
        episodeDate: '2023-08-12',
        messageIds: [
          'kakao-txt-0005',
          'kakao-txt-0006',
          'kakao-txt-0007',
          'kakao-txt-0008',
          'kakao-txt-0009',
          'kakao-txt-0010',
          'kakao-txt-0011',
          'kakao-txt-0012',
        ],
        heroPhotoAssetId: 'txt-photo-photo-02',
        matchedPhotoAssetIds: ['txt-photo-photo-02'],
        estimatedPageCount: 2,
      },
    ]);
  });
});
