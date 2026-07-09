# Proposal: Add Naming & Promise Stage

## Intent

Add an AI-powered `naming` stage between `mercado` and `assets` so the team can generate, select, and refine a product name + promise before creative work. Aligns the launch flow with **FASE 2: NAMING & PROMESA** and removes the `analysis.productName` dependency downstream.

## Scope

### In Scope
- Add `naming` to stage types and ordering (`mercado` → `naming` → `assets`).
- Create `public/ai-prompts/naming-promise.md` (5 options, `[Name]™ - [Promise]` format).
- Generate and parse options; let users select and edit name/promise.
- Persist chosen name/promise and feed into `assets`, `covers`, `landing` prompts.
- Migrate existing launches; update modals, labels, tests.

### Out of Scope
- `checkout`, `campaign`, `video-scripts`, AI provider, or UI redesign changes.

## Capabilities

### New
- `launch-naming-stage`: generate, display, select, and edit 5 naming + promise options.

### Modified
- `launches`: include `naming` in ordering and AI result mapping.
- `launch-ai-prompts`: new prompt and downstream placeholders for chosen name/promise.

## Approach

1. Extend `types.ts`: add `'naming'` to stage/AI/content types; add `chosenName`/`chosenPromise` to `ProductLaunch`.
2. Add `naming-promise.md` and wire it through `promptLoaders.ts` and `LaunchAiService.ts`.
3. Add `namingResultToItems` to split the numbered list into 5 options.
4. Build selection/editing UI in the stage section.
5. Update prompt filler with `{{chosenName}}`/`{{chosenPromise}}`, falling back to `analysis.productName`/`sellingAngle`.
6. Migrate persisted launches on load: insert `naming` at order 1, renumber later stages, preserve IDs and completion.

## Affected Areas

| Area | Impact |
|------|--------|
| `src/types.ts` | New stage types, AI keys, chosen fields. |
| `public/ai-prompts/naming-promise.md` | New FASE 2 prompt. |
| `src/application/ai/*` | Load, generate, parse `naming`. |
| `src/components/ProductLaunch.tsx` | Render stage, selection, downstream flow. |
| `src/presentation/ai/LaunchAiModal.tsx` | Add `naming` tab. |
| `src/presentation/launches/useLaunches.ts` | Migration helper. |
| `public/ai-prompts/{assets,landing}.md` | Use chosen placeholders. |

## Risks

| Risk | Likelihood | Mitigation |
|------|------------|------------|
| Existing stage IDs/orders inconsistent. | Med | Load migration normalizes order and logs. |
| AI returns malformed list. | Med | Defensive parsing; editable raw `aiContent`. |
| Downstream prompts break if fields empty. | Low | Fallback to `analysis.productName`/`sellingAngle`. |
| Migration edge cases untested. | Med | Unit tests for migration and parsing. |

## Rollback Plan

Revert code; run reverse migration removing `naming` and renormalizing orders; restore from IndexedDB export if corruption is detected.

## Success Criteria

- [ ] `naming` appears between `mercado` and `assets` for new and migrated launches.
- [ ] AI generates 5 `[Name]™ - [Promise]` options.
- [ ] User selects one option and edits name/promise.
- [ ] `assets`, `covers`, `landing` prompts use chosen name/promise.
- [ ] Existing launches retain data and progress.
- [ ] `pnpm test` and `pnpm build` pass.
