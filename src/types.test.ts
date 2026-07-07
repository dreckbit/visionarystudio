/**
 * Tests for the canonical launch stage ordering and ad-copy type shapes.
 */

import { describe, expect, it } from 'vitest';
import {
  LAUNCH_STAGES,
  COPY_ANGLES,
  COVER_ANGLES,
  type LaunchStageType,
  type LaunchAiStage,
  type AiGeneratedContent,
  type UnifiedStudio,
  type LaunchStageItem,
  type StudioAdCopyAngle,
  type VisualIdentity,
  type ProductLaunch,
} from './types';

describe('LAUNCH_STAGES ordering', () => {
  it('inserts copy at order 3 between assets and covers', () => {
    const copyStage = LAUNCH_STAGES.find(s => s.type === 'copy');
    expect(copyStage).toBeDefined();
    expect(copyStage!.order).toBe(3);
    expect(copyStage!.name).toBe('Ad Copy');
    expect(copyStage!.defaultItems).toEqual([
      'Beneficio Específico',
      'Emocional',
      'Comparación',
      'Validación',
      'Testimonio',
    ]);

    expect(LAUNCH_STAGES.find(s => s.type === 'assets')!.order).toBe(2);
    expect(LAUNCH_STAGES.find(s => s.type === 'covers')!.order).toBe(4);
    expect(LAUNCH_STAGES.find(s => s.type === 'landing')!.order).toBe(5);
    expect(LAUNCH_STAGES.find(s => s.type === 'checkout')!.order).toBe(6);
    expect(LAUNCH_STAGES.find(s => s.type === 'campaign')!.order).toBe(7);
  });

  it('shares canonical angles between copy and covers', () => {
    expect(COPY_ANGLES).toEqual(COVER_ANGLES);
  });
});

describe('Ad-copy type shapes', () => {
  it('includes copy in LaunchStageType union', () => {
    const stage: LaunchStageType = 'copy';
    expect(stage).toBe('copy');
  });

  it('includes copy in LaunchAiStage union', () => {
    const stage: LaunchAiStage = 'copy';
    expect(stage).toBe('copy');
  });

  it('requires copy in AiGeneratedContent', () => {
    const content: AiGeneratedContent = {
      naming: '',
      mercado: '',
      assets: '',
      copy: '',
      covers: '',
      landing: '',
    };
    expect(content.copy).toBe('');
  });

  it('includes metaCopy and tiktokCopy in LaunchStageItem', () => {
    const item: LaunchStageItem = {
      id: '1',
      description: 'Beneficio Específico',
      completed: false,
      metaCopy: 'Meta copy',
      tiktokCopy: 'TikTok copy',
    };
    expect(item.metaCopy).toBe('Meta copy');
    expect(item.tiktokCopy).toBe('TikTok copy');
  });

  it('requires adCopy in UnifiedStudio', () => {
    const studio: UnifiedStudio = {
      schemaVersion: 1,
      product: { name: 'x', chosenName: 'y', chosenPromise: 'z' },
      market: {
        painPoint: 'p',
        dreamOutcome: 'd',
        buyerAvatar: 'b',
        strata: 's',
        localSlang: ['l'],
        fears: ['f'],
        objections: ['o'],
        marketAngle: 'm',
        verdict: 'v',
      },
      assets: [],
      adCopy: [{ angle: 'Beneficio Específico', metaCopy: 'm1', tiktokCopy: 't1' }],
      covers: [],
      landing: [],
    };
    expect(studio.adCopy).toHaveLength(1);
  });

  it('uses CoverAngle for StudioAdCopyAngle.angle', () => {
    const angle: StudioAdCopyAngle = {
      angle: 'Emocional',
      metaCopy: 'm',
      tiktokCopy: 't',
    };
    expect(angle.angle).toBe('Emocional');
  });
});

describe('VisualIdentity type shape', () => {
  it('has palette, typography, style and visualAvatar', () => {
    const visualIdentity: VisualIdentity = {
      palette: {
        primary: '#3B82F6',
        secondary: '#10B981',
        accent: '#F59E0B',
        text: '#111827',
      },
      typography: {
        display: 'Montserrat',
        body: 'Inter',
      },
      style: 'Clean, premium product photography with warm lighting',
      visualAvatar: 'A smiling woman using a sewing machine with laser guide',
    };

    expect(visualIdentity.palette.primary).toBe('#3B82F6');
    expect(visualIdentity.typography.display).toBe('Montserrat');
    expect(visualIdentity.style).toContain('premium');
    expect(visualIdentity.visualAvatar).toContain('woman');
  });

  it('is optional on ProductLaunch', () => {
    const launch: ProductLaunch = {
      id: 1,
      productName: 'x',
      analysisId: 0,
      store: 's',
      campaignName: 'c',
      adAccount: 'a',
      assignee: 'u',
      startDate: '2024-01-01',
      status: 'en_desarrollo',
      stages: [],
      totalCost: 0,
      country: 'Colombia',
      stockVerified: true,
      supplierConfirmed: true,
      log: [],
    };

    expect(launch.visualIdentity).toBeUndefined();

    launch.visualIdentity = {
      palette: {
        primary: '#fff',
        secondary: '#000',
        accent: '#f00',
        text: '#333',
      },
      typography: { display: 'D', body: 'B' },
      style: 'minimal',
      visualAvatar: 'avatar',
    };

    expect(launch.visualIdentity).toBeDefined();
  });
});

describe('LaunchStageItem generated fields', () => {
  it('accepts generatedPrompt and generatedJson', () => {
    const item: LaunchStageItem = {
      id: '1',
      description: 'Cover',
      completed: false,
      generatedPrompt: 'Prompt for image generation',
      generatedJson: '{"prompt":"..."}',
    };

    expect(item.generatedPrompt).toBe('Prompt for image generation');
    expect(item.generatedJson).toBe('{"prompt":"..."}');
  });
});
