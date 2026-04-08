import fs from 'node:fs';
import path from 'node:path';
import { Injectable, NotFoundException } from '@nestjs/common';
import { BookPrintRuntimeService } from '../bookprint/bookprint-runtime.service';

export type DemoFixtureRecord = {
  id: string;
  label: string;
  mode: 'txt-only' | 'txt-plus-photo';
  description: string;
  chatTxt: string;
  photos: string[];
  mockSummary: string;
  mockPagePlan: string;
};

export type DemoFixturePhotoAsset = {
  assetId: string;
  path: string;
  photoDate: string;
};

type DemoFixtureIndex = {
  version: number;
  fixtures: DemoFixtureRecord[];
};

type DemoFixturePhotoIndex = {
  version: number;
  photos: DemoFixturePhotoAsset[];
};

export type EffectiveMode = {
  configured: 'auto' | 'live' | 'mock' | 'demo';
  effective: 'live' | 'mock' | 'demo';
};

export type DemoFixtureResponse = {
  fixture: {
    id: string;
    label: string;
    mode: 'txt-only' | 'txt-plus-photo';
    description: string;
    chatTxt: string;
    photos: string[];
    mockSummary: string;
    mockPagePlan: string;
  };
  modes: {
    ai: EffectiveMode;
    bookprint: EffectiveMode;
  };
};

function projectRoot() {
  return path.resolve(__dirname, '..', '..', '..', '..');
}

@Injectable()
export class DemoFixturesService {
  constructor(
    private readonly bookPrintRuntimeService: BookPrintRuntimeService,
  ) {}

  private readonly fixtureIndexPath = path.join(
    projectRoot(),
    'fixtures',
    'index.json',
  );

  getFixtureById(fixtureId: string): DemoFixtureResponse {
    const fixture = this.getFixtureRecord(fixtureId);

    return {
      fixture: {
        ...fixture,
      },
      modes: {
        ai: this.resolveAiMode(),
        bookprint: this.resolveBookPrintMode(),
      },
    };
  }

  getFixtureRecord(fixtureId: string): DemoFixtureRecord {
    const fixtureIndex = this.loadFixtureIndex();
    const fixture = fixtureIndex.fixtures.find(
      (entry) => entry.id === fixtureId,
    );

    if (!fixture) {
      throw new NotFoundException(`demo fixture not found: ${fixtureId}`);
    }

    return fixture;
  }

  resolveFixturePath(relativePath: string) {
    return path.join(projectRoot(), relativePath);
  }

  getFixturePhotoAssets(fixtureId: string): DemoFixturePhotoAsset[] {
    const fixture = this.getFixtureRecord(fixtureId);

    if (fixture.photos.length === 0) {
      return [];
    }

    const photoIndexPath = path.join(
      projectRoot(),
      'fixtures',
      'photos',
      fixtureId,
      'index.json',
    );
    const photoIndex = JSON.parse(
      fs.readFileSync(photoIndexPath, 'utf8'),
    ) as DemoFixturePhotoIndex;

    for (const photo of photoIndex.photos) {
      if (!fixture.photos.includes(photo.path)) {
        throw new NotFoundException(
          `fixture photo asset is not registered in fixtures/index.json: ${photo.path}`,
        );
      }
    }

    return photoIndex.photos;
  }

  findFixtureByChatPath(chatPath: string): DemoFixtureRecord | null {
    const fixtureIndex = this.loadFixtureIndex();

    return (
      fixtureIndex.fixtures.find((fixture) => fixture.chatTxt === chatPath) ??
      null
    );
  }

  private loadFixtureIndex(): DemoFixtureIndex {
    return JSON.parse(
      fs.readFileSync(this.fixtureIndexPath, 'utf8'),
    ) as DemoFixtureIndex;
  }

  private resolveAiMode(): EffectiveMode {
    const configured = (process.env.AI_MODE ??
      'auto') as EffectiveMode['configured'];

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

  private resolveBookPrintMode(): EffectiveMode {
    return this.bookPrintRuntimeService.resolveMode();
  }
}
