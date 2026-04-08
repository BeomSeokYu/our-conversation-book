export const KAKAO_CONVERSATION_BOOK_PRODUCT = {
  code: 'kakao-conversation-book-standard',
  displayName: '카카오톡 대화책 Standard',
  description:
    '카카오톡 대화를 SweetBook 일기장B 테마의 A4 소프트커버 포토북으로 정리하는 단일 상품 번들입니다.',
  sweetBook: {
    theme: '일기장B',
    bookSpecUid: 'PHOTOBOOK_A4_SC',
    bookSpecName: 'A4 소프트커버 포토북',
    minimumPageCount: 24,
    coverTemplateUid: '4QNiQs0CmBNZ',
    dividerTemplateUid: '6Kl8dkYEWUe5',
    publishTemplateUid: 'f9Z3RYjgfGed',
    contentTemplateUids: {
      'diary-cover-photo': '58edh76I0rYa',
      'diary-gallery': 'bclIBHO30JTf',
      'diary-long-text': '2NnpiJDM5Dar',
    },
  },
} as const;

export type KakaoConversationBookContentTemplate =
  keyof typeof KAKAO_CONVERSATION_BOOK_PRODUCT.sweetBook.contentTemplateUids;
