import { describe, it, expect, vi } from 'vitest';
import { MasterPromptGenerator } from './MasterPromptGenerator';
import { Analysis } from '@/types';

const mockBuildMasterPrompt = vi.fn();

vi.mock('@/utils/promptBuilder', () => ({
  buildMasterPrompt: (...args: unknown[]) => mockBuildMasterPrompt(...args),
}));

const baseProduct: Analysis = {
  id: 1,
  productName: 'LáserTrack',
  date: '2024-01-15',
  platform: 'Dropi',
  productLink: '',
  keywords: '',
  photo: '',
  supplierPrice: 10000,
  suppliers: [],
  suggestedPrice: 15000,
  sellPrice: 129900,
  competitorCount: 'Menos de 2',
  competitorPrice: 0,
  catalogAvailable: 'Si',
  canImport: 'Si',
  aov: 'Bajo',
  satisfiesNeed: 'Si',
  needFulfilled: '',
  wowEffect: 'Si',
  captivatingAd: 'Si',
  highValuePerception: 'Si',
  isBlackProduct: 'No',
  store: 'Mi Tienda',
  videoLink: '',
  sellingAngle: '',
  campaignName: '',
  testAction: '',
  collection: 'Tecnología',
  campaignStatus: 'APAGADO',
  developer: '',
  notes: '',
  score: 85,
  result: '',
  category: 'Testeo fijo',
  marketplaceMessage: '',
  createdAt: '2024-01-15T10:00:00.000Z',
};

describe('MasterPromptGenerator', () => {
  it('delegates to buildMasterPrompt and returns the generated prompt', async () => {
    const generator = new MasterPromptGenerator();
    const expectedPrompt = '# Prompt maestro generado';
    mockBuildMasterPrompt.mockResolvedValue(expectedPrompt);

    const result = await generator.generate(baseProduct);

    expect(mockBuildMasterPrompt).toHaveBeenCalledTimes(1);
    expect(mockBuildMasterPrompt).toHaveBeenCalledWith(baseProduct);
    expect(result).toBe(expectedPrompt);
  });

  it('propagates errors from buildMasterPrompt', async () => {
    const generator = new MasterPromptGenerator();
    const error = new Error('Network failure');
    mockBuildMasterPrompt.mockRejectedValue(error);

    await expect(generator.generate(baseProduct)).rejects.toThrow('Network failure');
  });
});
