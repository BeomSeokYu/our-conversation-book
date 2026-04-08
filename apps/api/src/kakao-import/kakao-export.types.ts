export type KakaoExportFormat = 'txt' | 'csv';

export type KakaoSourceOriginKind = 'fixture' | 'upload';

export type KakaoMessageKind = 'text' | 'photo' | 'file';

export type KakaoMessageSource = {
  format: KakaoExportFormat;
  line?: number;
  row?: number;
};

export type KakaoConversationMetadata = {
  conversationTitle: string | null;
  exportedAt: string | null;
};

export type ParsedKakaoMessage = {
  id: string;
  speaker: string;
  sentAt: string;
  text: string;
  kind: KakaoMessageKind;
  source: KakaoMessageSource;
};

export type ParsedKakaoExport = {
  provider: 'kakao';
  format: KakaoExportFormat;
  metadata: KakaoConversationMetadata;
  messages: ParsedKakaoMessage[];
};

export type IngestKakaoRawSourceInput = {
  fileName: string;
  content: string;
  format?: KakaoExportFormat;
  originKind: KakaoSourceOriginKind;
  sourcePath?: string;
};
