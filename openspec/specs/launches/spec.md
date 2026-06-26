# Spec: Fix Launch AI Card Collapse

> Promoted from delta spec `openspec/changes/fix-launch-ai-card-collapse/spec.md` on 2026-06-26.

## Functional Requirements

### Requirement: Stable launch-state callbacks

The AI generation and launch-mutation callbacks in `ProductLaunchPanel` MUST close over the current `launches` state so that state updates operate on the latest in-memory array.

#### Scenario: Generate AI content inside a substage

- GIVEN a product card is expanded in a substage
- AND the launch list has finished loading from persistent storage
- WHEN the user clicks "Generar con IA"
- THEN the AI request is initiated
- AND the product card remains expanded during and after generation
- AND the generated content appears in the launch without a page reload

#### Scenario: Generate AI content before launches finish loading

- GIVEN the launch list is still initializing (empty array)
- WHEN the user triggers AI generation
- THEN the callback MUST capture the eventual non-empty `launches` array
- AND the post-generation state update MUST preserve all existing launches

#### Scenario: Delete a launch

- GIVEN a launch exists in the list
- WHEN the user deletes the launch
- THEN the launch is removed from the in-memory list
- AND the remaining launches stay visible

#### Scenario: Regenerate AI content for an existing launch

- GIVEN an existing launch already has AI-generated content
- WHEN the user regenerates content for that launch
- THEN the updated content replaces the previous content
- AND other launches in the list remain unchanged

## Acceptance Criteria

- [ ] Clicking "Generar con IA" inside a substage keeps the product card expanded.
- [ ] The product remains visible in the launch list immediately after generation completes.
- [ ] Generated AI content is reflected without requiring a page reload.
- [ ] Deleting a launch updates the list correctly and does not collapse other expanded cards.
- [ ] `pnpm test` and `pnpm build` pass without regressions.

## Verification Criteria

- Automated tests covering the affected callbacks pass.
- Manual workflow check confirms the expanded card persists after AI generation.
- No new console warnings or errors appear during the affected workflows.
- Existing launch persistence behavior remains unchanged.

## Out of Scope / Non-Goals

- UI redesign or copy changes.
- Backend or AI service changes.
- New features such as optimistic updates, undo, or bulk generation.
- Refactoring the custom `setLaunches` dispatcher into a ref-based or parent-functional-updater pattern.

## Technical Implementation Notes

- Add `setLaunches` and `launches` to the dependency arrays of the following `useCallback` hooks in `src/components/ProductLaunch.tsx`:
  - `handleGenerateAllAi`
  - `handleGenerateStageAi`
  - `handleSaveAiContent`
  - `handleDeleteLaunch`
- Audit every consumer of the custom `setLaunches` dispatcher in the same file for the same stale-closure pattern and correct any findings in the same pass.
- The fix keeps callback identities consistent with the latest controlled `launches` prop, preventing the updater from running against a stale empty array.
