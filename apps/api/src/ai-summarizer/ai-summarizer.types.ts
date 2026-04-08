export type DemoSummaryEpisode = {
  episodeId: string;
  date: string;
  title: string;
  summary: string;
  quotes: string[];
};

export type DemoSummaryPayload = {
  fixtureId: string;
  summaryVersion: number;
  episodes: DemoSummaryEpisode[];
};

export type DemoPagePlanPage = {
  pageId: string;
  type: string;
  episodeId: string | null;
  usesPhoto: boolean;
};

export type DemoPagePlanPayload = {
  fixtureId: string;
  pagePlanVersion: number;
  cover: {
    title: string;
    coverStyle: string;
  };
  pages: DemoPagePlanPage[];
};

export type AiSummarizerMode = {
  configured: 'auto' | 'live' | 'mock';
  effective: 'live' | 'mock';
};

export type AiSummarizerArtifacts = {
  fixtureId: string;
  implementation: 'mock' | 'live';
  summary: DemoSummaryPayload;
  pagePlan: DemoPagePlanPayload;
};

export interface AiSummarizer {
  summarizeFixture(fixtureId: string): Promise<AiSummarizerArtifacts>;
}
