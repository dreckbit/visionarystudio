/**
 * Tests for the canonical launch stage ordering and ad-copy type shapes.
 */

import { describe, expect, it } from 'vitest';
import {
  LAUNCH_STAGES,
  COPY_ANGLES,
  COVER_ANGLES,
  type LaunchStageType,
  type AiGeneratedContent,
  type UnifiedStudio,
  type LaunchStageItem,
  type StudioAdCopyAngle,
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

  it('allows optional copy in AiGeneratedContent', () => {
    const withCopy: AiGeneratedContent = {
      naming: '',
      mercado: '',
      assets: '',
      copy: '',
      covers: '',
      landing: '',
    };
    const withoutCopy: AiGeneratedContent = {
      naming: '',
      mercado: '',
      assets: '',
      covers: '',
      landing: '',
    };
    expect(withCopy.copy).toBe('');
    expect(withoutCopy.copy).toBeUndefined();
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

  it('allows optional adCopy in UnifiedStudio', () => {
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
      covers: [],
      landing: [],
    };
    expect(studio.adCopy).toBeUndefined();

    const withAdCopy: UnifiedStudio = {
      ...studio,
      adCopy: [{ angle: 'Beneficio Específico', metaCopy: 'm1', tiktokCopy: 't1' }],
    };
    expect(withAdCopy.adCopy).toHaveLength(1);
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
