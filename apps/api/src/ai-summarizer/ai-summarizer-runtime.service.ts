import { Injectable } from '@nestjs/common';
import { LiveAiSummarizer } from './live-ai-summarizer.service';
import { MockAiSummarizer } from './mock-ai-summarizer.service';
import type {
  AiSummarizer,
  AiSummarizerArtifacts,
  AiSummarizerMode,
} from './ai-summarizer.types';

export type DemoArtifactsResponse = {
  fixtureId: string;
  summarizerMode: AiSummarizerMode;
  summary: AiSummarizerArtifacts['summary'];
  pagePlan: AiSummarizerArtifacts['pagePlan'];
};

@Injectable()
export class AiSummarizerRuntimeService {
  constructor(
    private readonly mockAiSummarizer: MockAiSummarizer,
    private readonly liveAiSummarizer: LiveAiSummarizer,
  ) {}

  async summarizeFixture(fixtureId: string): Promise<DemoArtifactsResponse> {
    const summarizerMode = this.resolveMode();
    const summarizer = this.getSummarizer(summarizerMode.effective);
    const artifacts = await summarizer.summarizeFixture(fixtureId);

    return {
      fixtureId,
      summarizerMode,
      summary: artifacts.summary,
      pagePlan: artifacts.pagePlan,
    };
  }

  resolveMode(): AiSummarizerMode {
    const configured = (process.env.AI_MODE ??
      'auto') as AiSummarizerMode['configured'];

    if (configured === 'live') {
      return { configured, effective: 'live' };
    }

    if (configured === 'mock') {
      return { configured, effective: 'mock' };
    }

    return {
      configured: 'auto',
      effective: process.env.OPENAI_API_KEY ? 'live' : 'mock',
    };
  }

  private getSummarizer(
    effective: AiSummarizerMode['effective'],
  ): AiSummarizer {
    return effective === 'live' ? this.liveAiSummarizer : this.mockAiSummarizer;
  }
}
