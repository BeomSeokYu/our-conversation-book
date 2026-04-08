import { BadRequestException, Injectable } from '@nestjs/common';
import {
  KakaoConversationMetadata,
  KakaoExportFormat,
  KakaoMessageKind,
  ParsedKakaoExport,
  ParsedKakaoMessage,
} from './kakao-export.types';

type TxtDateParts = {
  year: number;
  month: number;
  day: number;
};

type PendingTxtMessage = {
  speaker: string;
  meridiem: '오전' | '오후';
  hour: number;
  minute: number;
  line: number;
  lines: string[];
};

type CsvRow = {
  fields: string[];
};

const TXT_DATE_HEADER_PATTERN =
  /^(?:-+\s*)?(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일(?:\s+\S+)?(?:\s*-+)?$/;
const TXT_BRACKET_MESSAGE_PATTERN =
  /^\[(.+?)\]\s+\[(오전|오후)\s+(\d{1,2}):(\d{2})\]\s*(.*)$/;
const TXT_SIMPLE_MESSAGE_PATTERN = /^(.+?)\s+(오전|오후)\s+(\d{1,2}):(\d{2})$/;
const ISO_TIMESTAMP_PATTERN =
  /^(\d{4})-(\d{1,2})-(\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const KOREAN_TIMESTAMP_PATTERN =
  /^(\d{4})년\s*(\d{1,2})월\s*(\d{1,2})일\s*(오전|오후)\s*(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

@Injectable()
export class KakaoExportParserService {
  parse(input: {
    fileName?: string;
    content: string;
    format?: KakaoExportFormat;
  }): ParsedKakaoExport {
    const content = this.normalizeContent(input.content);
    const format = input.format ?? this.detectFormat(input.fileName, content);

    if (format === 'csv') {
      return this.parseCsvExport(content);
    }

    return this.parseTxtExport(content);
  }

  private detectFormat(
    fileName: string | undefined,
    content: string,
  ): KakaoExportFormat {
    const extension = fileName?.split('.').pop()?.toLowerCase();

    if (extension === 'csv') {
      return 'csv';
    }

    if (extension === 'txt') {
      return 'txt';
    }

    const firstLine = content.split('\n', 1)[0]?.trim() ?? '';

    if (firstLine === 'Date,User,Message') {
      return 'csv';
    }

    if (content.includes('카카오톡 대화')) {
      return 'txt';
    }

    throw new BadRequestException('unsupported Kakao export format');
  }

  private parseCsvExport(content: string): ParsedKakaoExport {
    const rows = this.parseCsvRows(content).filter((row) =>
      row.fields.some((field) => field.length > 0),
    );

    if (rows.length < 2) {
      throw new BadRequestException('Kakao CSV export must include a header');
    }

    const header = rows[0]?.fields.map((field) => field.trim().toLowerCase());

    if (
      !header ||
      header[0] !== 'date' ||
      header[1] !== 'user' ||
      header[2] !== 'message'
    ) {
      throw new BadRequestException('unexpected Kakao CSV header');
    }

    const messages = rows.slice(1).map((row, index) => {
      const [rawDate = '', rawSpeaker = '', ...messageParts] = row.fields;
      const text = messageParts.join(',').replace(/\r\n?/g, '\n').trimEnd();
      const speaker = rawSpeaker.trim();

      if (!rawDate.trim() || !speaker) {
        throw new BadRequestException(
          `invalid Kakao CSV row at record ${index + 2}`,
        );
      }

      return {
        id: this.messageId('csv', index + 1),
        speaker,
        sentAt: this.parseIsoTimestamp(rawDate.trim()),
        text,
        kind: this.classifyMessage(text),
        source: {
          format: 'csv',
          row: index + 2,
        },
      } satisfies ParsedKakaoMessage;
    });

    return {
      provider: 'kakao',
      format: 'csv',
      metadata: {
        conversationTitle: null,
        exportedAt: null,
      },
      messages,
    };
  }

  private parseTxtExport(content: string): ParsedKakaoExport {
    const metadata: KakaoConversationMetadata = {
      conversationTitle: null,
      exportedAt: null,
    };
    const messages: ParsedKakaoMessage[] = [];
    const lines = content.split('\n');
    let currentDate: TxtDateParts | null = null;
    let pending: PendingTxtMessage | null = null;

    const flushPending = () => {
      if (!pending || !currentDate) {
        pending = null;
        return;
      }

      const messageLines = this.trimTrailingBlankLines(pending.lines);
      const text = messageLines.join('\n').trimEnd();

      if (!text) {
        pending = null;
        return;
      }

      messages.push({
        id: this.messageId('txt', messages.length + 1),
        speaker: pending.speaker,
        sentAt: this.composeTxtTimestamp(
          currentDate,
          pending.meridiem,
          pending.hour,
          pending.minute,
        ),
        text,
        kind: this.classifyMessage(text),
        source: {
          format: 'txt',
          line: pending.line,
        },
      });

      pending = null;
    };

    for (const [index, rawLine] of lines.entries()) {
      const line = rawLine.replace(/\r$/, '');
      const trimmed = line.trim();

      if (!trimmed) {
        if (pending && pending.lines[pending.lines.length - 1] !== '') {
          pending.lines.push('');
        }

        continue;
      }

      if (!metadata.conversationTitle && trimmed.includes('카카오톡 대화')) {
        metadata.conversationTitle = trimmed;
        continue;
      }

      const exportedAt = this.parseSavedAtLine(trimmed);

      if (exportedAt) {
        metadata.exportedAt = exportedAt;
        continue;
      }

      const nextDate = this.parseTxtDateHeader(trimmed);

      if (nextDate) {
        flushPending();
        currentDate = nextDate;
        continue;
      }

      if (!currentDate) {
        continue;
      }

      const bracketMessage = trimmed.match(TXT_BRACKET_MESSAGE_PATTERN);

      if (bracketMessage) {
        flushPending();
        pending = {
          speaker: bracketMessage[1]?.trim() ?? '',
          meridiem: (bracketMessage[2] as '오전' | '오후') ?? '오전',
          hour: Number(bracketMessage[3]),
          minute: Number(bracketMessage[4]),
          line: index + 1,
          lines: bracketMessage[5] ? [bracketMessage[5]] : [],
        };
        continue;
      }

      const simpleMessage = trimmed.match(TXT_SIMPLE_MESSAGE_PATTERN);

      if (simpleMessage) {
        flushPending();
        pending = {
          speaker: simpleMessage[1]?.trim() ?? '',
          meridiem: (simpleMessage[2] as '오전' | '오후') ?? '오전',
          hour: Number(simpleMessage[3]),
          minute: Number(simpleMessage[4]),
          line: index + 1,
          lines: [],
        };
        continue;
      }

      if (pending) {
        pending.lines.push(line);
      }
    }

    flushPending();

    return {
      provider: 'kakao',
      format: 'txt',
      metadata,
      messages,
    };
  }

  private normalizeContent(content: string) {
    return content.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  }

  private parseCsvRows(content: string): CsvRow[] {
    const rows: CsvRow[] = [];
    let fields: string[] = [];
    let field = '';
    let inQuotes = false;

    for (let index = 0; index < content.length; index += 1) {
      const character = content[index];

      if (!character) {
        continue;
      }

      if (inQuotes) {
        if (character === '"') {
          if (content[index + 1] === '"') {
            field += '"';
            index += 1;
          } else {
            inQuotes = false;
          }
        } else {
          field += character;
        }

        continue;
      }

      if (character === '"') {
        inQuotes = true;
        continue;
      }

      if (character === ',') {
        fields.push(field);
        field = '';
        continue;
      }

      if (character === '\n') {
        fields.push(field);
        rows.push({ fields });
        fields = [];
        field = '';
        continue;
      }

      field += character;
    }

    fields.push(field);
    rows.push({ fields });

    return rows.filter((row, index, collection) => {
      const isLastRow = index === collection.length - 1;
      return !isLastRow || row.fields.some((value) => value.length > 0);
    });
  }

  private parseTxtDateHeader(value: string): TxtDateParts | null {
    const match = value.match(TXT_DATE_HEADER_PATTERN);

    if (!match) {
      return null;
    }

    return {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
    };
  }

  private parseSavedAtLine(line: string) {
    const value = line.match(/^저장한 날짜\s*:\s*(.+)$/)?.[1]?.trim();

    if (!value) {
      return null;
    }

    return this.parseFlexibleTimestamp(value);
  }

  private parseFlexibleTimestamp(value: string) {
    const isoMatch = value.match(ISO_TIMESTAMP_PATTERN);

    if (isoMatch) {
      return this.formatTimestamp(
        Number(isoMatch[1]),
        Number(isoMatch[2]),
        Number(isoMatch[3]),
        Number(isoMatch[4]),
        Number(isoMatch[5]),
        Number(isoMatch[6] ?? '0'),
      );
    }

    const koreanMatch = value.match(KOREAN_TIMESTAMP_PATTERN);

    if (koreanMatch) {
      return this.formatTimestamp(
        Number(koreanMatch[1]),
        Number(koreanMatch[2]),
        Number(koreanMatch[3]),
        this.to24Hour(
          koreanMatch[4] as '오전' | '오후',
          Number(koreanMatch[5]),
        ),
        Number(koreanMatch[6]),
        Number(koreanMatch[7] ?? '0'),
      );
    }

    throw new BadRequestException(`unsupported Kakao timestamp: ${value}`);
  }

  private parseIsoTimestamp(value: string) {
    const match = value.match(ISO_TIMESTAMP_PATTERN);

    if (!match) {
      throw new BadRequestException(
        `unsupported Kakao CSV timestamp: ${value}`,
      );
    }

    return this.formatTimestamp(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
      Number(match[5]),
      Number(match[6] ?? '0'),
    );
  }

  private composeTxtTimestamp(
    date: TxtDateParts,
    meridiem: '오전' | '오후',
    hour: number,
    minute: number,
  ) {
    return this.formatTimestamp(
      date.year,
      date.month,
      date.day,
      this.to24Hour(meridiem, hour),
      minute,
      0,
    );
  }

  private to24Hour(meridiem: '오전' | '오후', hour: number) {
    if (meridiem === '오전') {
      return hour === 12 ? 0 : hour;
    }

    return hour === 12 ? 12 : hour + 12;
  }

  private classifyMessage(text: string): KakaoMessageKind {
    const trimmed = text.trim();

    if (/^사진(?:\s+\d+장)?$/.test(trimmed)) {
      return 'photo';
    }

    if (trimmed.startsWith('파일:')) {
      return 'file';
    }

    return 'text';
  }

  private trimTrailingBlankLines(lines: string[]) {
    const next = [...lines];

    while (next.length > 0 && next[next.length - 1] === '') {
      next.pop();
    }

    return next;
  }

  private messageId(format: KakaoExportFormat, index: number) {
    return `kakao-${format}-${String(index).padStart(4, '0')}`;
  }

  private formatTimestamp(
    year: number,
    month: number,
    day: number,
    hour: number,
    minute: number,
    second: number,
  ) {
    return `${String(year).padStart(4, '0')}-${String(month).padStart(
      2,
      '0',
    )}-${String(day).padStart(2, '0')}T${String(hour).padStart(
      2,
      '0',
    )}:${String(minute).padStart(2, '0')}:${String(second).padStart(
      2,
      '0',
    )}+09:00`;
  }
}
