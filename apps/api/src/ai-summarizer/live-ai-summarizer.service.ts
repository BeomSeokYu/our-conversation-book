import { Injectable } from '@nestjs/common';
import { MockAiSummarizer } from './mock-ai-summarizer.service';
import type {
  AiSummarizer,
  AiSummarizerArtifacts,
} from './ai-summarizer.types';

@Injectable()
export class LiveAiSummarizer implements AiSummarizer {
  constructor(private readonly mockAiSummarizer: MockAiSummarizer) {}

  async summarizeFixture(fixtureId: string): Promise<AiSummarizerArtifacts> {
    // Until the real live generation pipeline is connected, the live path
    // replays deterministic fixture artifacts behind the same interface.
    const artifacts = await this.mockAiSummarizer.summarizeFixture(fixtureId);

    return {
      ...artifacts,
      implementation: 'live',
    };
  }
}
