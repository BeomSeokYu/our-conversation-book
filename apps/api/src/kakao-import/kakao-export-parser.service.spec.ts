import fs from 'node:fs';
import path from 'node:path';
import { KakaoExportParserService } from './kakao-export-parser.service';

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..', '..');
}

describe('KakaoExportParserService', () => {
  const service = new KakaoExportParserService();

  function readFixture(relativePath: string) {
    return fs.readFileSync(path.join(projectRoot(), relativePath), 'utf8');
  }

  it('parses the macOS CSV export sample into normalized messages', () => {
    const parsed = service.parse({
      fileName: 'macos-export.csv',
      content: readFixture('fixtures/kakao/format-samples/macos-export.csv'),
    });

    expect(parsed.format).toBe('csv');
    expect(parsed.messages).toHaveLength(8);
    expect(parsed.messages[0]).toEqual({
      id: 'kakao-csv-0001',
      speaker: '민아',
      sentAt: '2025-03-14T18:02:11+09:00',
      text: '내일 카페 먼저 갈까?',
      kind: 'text',
      source: {
        format: 'csv',
        row: 2,
      },
    });
    expect(parsed.messages[2]?.kind).toBe('photo');
    expect(parsed.messages[3]?.kind).toBe('file');
    expect(parsed.messages[4]?.text).toBe(
      '그럼 일정은 이렇게 적어둘게.\n1. 카페\n2. 서점\n3. 저녁 산책',
    );
  });

  it('parses the Windows TXT export sample into normalized messages', () => {
    const parsed = service.parse({
      fileName: 'windows-export.txt',
      content: readFixture('fixtures/kakao/format-samples/windows-export.txt'),
    });

    expect(parsed.format).toBe('txt');
    expect(parsed.metadata).toEqual({
      conversationTitle: '민아 님과 카카오톡 대화',
      exportedAt: '2026-04-06T21:40:12+09:00',
    });
    expect(parsed.messages).toHaveLength(13);
    expect(parsed.messages[0]).toEqual({
      id: 'kakao-txt-0001',
      speaker: '민아',
      sentAt: '2025-03-14T18:02:00+09:00',
      text: '내일 카페 먼저 갈까?',
      kind: 'text',
      source: {
        format: 'txt',
        line: 5,
      },
    });
    expect(parsed.messages[2]?.kind).toBe('photo');
    expect(parsed.messages[3]?.kind).toBe('file');
    expect(parsed.messages[12]?.text).toBe('그 문장은 꼭 남겨두자.');
  });

  it('supports the existing simplified TXT fixture shape as the same message model', () => {
    const parsed = service.parse({
      fileName: 'chat.txt',
      content: readFixture('fixtures/kakao/txt-only/chat.txt'),
    });

    expect(parsed.metadata).toEqual({
      conversationTitle: '카카오톡 대화',
      exportedAt: '2026-04-06T10:00:00+09:00',
    });
    expect(parsed.messages).toHaveLength(12);
    expect(parsed.messages[0]?.speaker).toBe('민준');
    expect(parsed.messages[0]?.sentAt).toBe('2023-06-14T19:12:00+09:00');
    expect(parsed.messages[11]?.text).toBe('중요한 문장들은 그대로 살려보자.');
  });
});
