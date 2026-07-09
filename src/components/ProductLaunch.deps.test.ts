import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * Regression test for the stale-closure bug in ProductLaunchPanel.
 *
 * The custom `setLaunches` dispatcher is recreated whenever `launches` changes.
 * Any `useCallback` that omits it from its dependency array captures a stale
 * dispatcher that closes over an older (often empty) launch array, which causes
 * cards to collapse and products to disappear after AI generation.
 */

describe('ProductLaunchPanel useCallback dependencies', () => {
  const filePath = path.resolve(__dirname, 'ProductLaunch.tsx');
  const source = fs.readFileSync(filePath, 'utf-8');

  const consumersRequiringSetLaunches = [
    'handleToggleItem',
    'handleUpdateItem',
    'handleDeleteItem',
    'handleUpdateStage',
    'handleUpdateLaunch',
    'handleChangeStatus',
    'handleDeleteLaunch',
    'handleUpdateAdAccount',
    'handleGenerateMarketStudy',
    'handleGenerateNaming',
    'handleGenerateAssets',
    'handleGenerateLanding',
    'handleGenerateCovers',
    'handleGenerateStageItem',
    'handleImageConfirm',
    'handleSaveAiContent'
  ];

  const consumersReadingLaunches = [
    'handleToggleItem',
    'handleUpdateItem',
    'handleDeleteItem',
    'handleUpdateStage',
    'handleUpdateLaunch',
    'handleChangeStatus',
    'handleDeleteLaunch',
    'handleUpdateAdAccount',
    'handleImageConfirm',
    'handleSaveAiContent'
  ];

  function parseDeps(callbackName: string): string[] {
    const pattern = new RegExp(
      `const ${callbackName} = useCallback\\((?:async\\s*)?\\([^)]*\\)\\s*=>\\s*\\{([\\s\\S]*?)\\},\\s*\\[([\\s\\S]*?)\\]\\);`,
      'm'
    );
    const match = source.match(pattern);
    if (!match) {
      throw new Error(`Could not find useCallback definition for ${callbackName}`);
    }
    return match[2]
      .split(',')
      .map(dep => dep.trim())
      .filter(Boolean);
  }

  it.each(consumersRequiringSetLaunches)(
    '%s closes over the current setLaunches dispatcher',
    (callbackName) => {
      const deps = parseDeps(callbackName);
      expect(deps).toContain('setLaunches');
    }
  );

  it.each(consumersReadingLaunches)(
    '%s closes over the current launches array',
    (callbackName) => {
      const deps = parseDeps(callbackName);
      expect(deps).toContain('launches');
    }
  );
});
