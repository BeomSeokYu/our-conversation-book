import fs from 'node:fs';
import { Injectable } from '@nestjs/common';
import { DemoFixturesService } from '../demo-fixtures/demo-fixtures.service';
import type {
  AiSummarizer,
  AiSummarizerArtifacts,
  DemoPagePlanPayload,
  DemoSummaryPayload,
} from './ai-summarizer.types';

@Injectable()
export class MockAiSummarizer implements AiSummarizer {
  constructor(private readonly demoFixturesService: DemoFixturesService) {}

  summarizeFixture(fixtureId: string): Promise<AiSummarizerArtifacts> {
    const fixture = this.demoFixturesService.getFixtureRecord(fixtureId);
    const summary = JSON.parse(
      fs.readFileSync(
        this.demoFixturesService.resolveFixturePath(fixture.mockSummary),
        'utf8',
      ),
    ) as DemoSummaryPayload;
    const pagePlan = JSON.parse(
      fs.readFileSync(
        this.demoFixturesService.resolveFixturePath(fixture.mockPagePlan),
        'utf8',
      ),
    ) as DemoPagePlanPayload;

    return Promise.resolve({
      fixtureId,
      implementation: 'mock',
      summary,
      pagePlan,
    });
  }
}
