# Product Data Model & Variable Reference

This guide maps every variable that crosses the **Product Analysis**, **Cost Calculator**, and **Product Launch** stages. It is a reference for maintainers who need to know which fields exist, what they store, and how they are inherited when a product moves from analysis to launch.

## Quick Navigation

```
Analysis (input data)
    │
    ├─→ Cost Calculator (price / margin / CPA)
    │       └─ CalcParams, CalcResults
    │
    └─→ Product Launch (execution pipeline)
            ├─ LaunchStage (8 stages)
            ├─ LaunchStageItem (tasks / AI content)
            ├─ MarketInsight (shared AI context)
            └─ UnifiedStudio (single-call AI output)
```

---

## 1. Product Analysis (`Analysis`)

Stored in IndexedDB object store `analysis` (`src/db.ts`). `id` is the primary key. Computed fields are produced by `ProductScorer`.

| Field | Type | What it stores | Used by / Linked to |
|-------|------|----------------|---------------------|
| `id` | `number` | Primary key (auto-increment) | Referenced by `ProductLaunch.analysisId` |
| `productName` | `string` | Product name | Copied to `ProductLaunch.productName`; used in AI prompts |
| `date` | `string` | Analysis date (ISO) | Display only |
| `platform` | `string` | Source platform (Dropi, Mercado Libre, Shopify, Otra) | Display / filtering |
| `productLink` | `string` | Supplier/catalog URL or ID | Display only |
| `keywords` | `string` | Comma-separated keywords | Injected into AI prompts |
| `photo` | `string` | Main product image (base64) | Display only (not sent to AI as image) |
| `supplierPrice` | `number` | Purchase price | Feeds `CalcParams.supplierPrice`; drives pricing |
| `suppliers` | `string[]` | Parsed supplier list | Display / persistence |
| `suggestedPrice` | `number` | Suggested sell price (from calculator) | Display / persistence |
| `sellPrice` | `number` | Final sell price | Injected into AI prompts as `{{sellPrice}}` |
| `competitorCount` | `string` | Competitor density | Display / scoring |
| `competitorPrice` | `number` | Average competitor price | Display / scoring |
| `catalogAvailable` | `boolean \| 'Si' \| 'No'` | Public catalog availability | Display / scoring |
| `canImport` | `boolean \| 'Si' \| 'No'` | Importability | Display / scoring |
| `aov` | `string` | Ticket size (Bajo / Medio / Alto) | Injected into AI prompts as `{{aov}}` |
| `satisfiesNeed` | `boolean \| 'Si' \| 'No'` | Need satisfaction | Scoring |
| `needFulfilled` | `string` | Description of the need solved | Injected into AI prompts as `{{needFulfilled}}` |
| `wowEffect` | `boolean \| 'Si' \| 'No'` | WOW factor | Scoring |
| `captivatingAd` | `boolean \| 'Si' \| 'No'` | Captivating ad quality | Scoring |
| `highValuePerception` | `boolean \| 'Si' \| 'No'` | High perceived value | Scoring |
| `isBlackProduct` | `boolean \| 'Si' \| 'No'` | Black-niche / censorship risk | Scoring |
| `store` | `string` | Target store | Copied to `ProductLaunch.store`; prompt variable `{{store}}` |
| `videoLink` | `string` | Ad video link | Display only |
| `sellingAngle` | `string` | Main selling angle | Fallback for `chosenPromise`; prompt variable `{{sellingAngle}}` |
| `campaignName` | `string` | Ad campaign name | Copied to `ProductLaunch.campaignName` |
| `testAction` | `string` | Test action (TESTEAR, DESARROLLAR, etc.) | Display / filtering |
| `collection` | `string` | Store collection | Prompt variable `{{collection}}` |
| `campaignStatus` | `string` | APAGADO / ENCENDIDO | Display / filtering |
| `developer` | `string` | Assigned executor | Copied to `ProductLaunch.assignee` |
| `notes` | `string` | Free notes | Display only |
| `devReferenceName` | `string` | Reference product on Amazon/marketplace | Prompt variable `{{devReferenceName}}` |
| `devDescription` | `string` | Technical / gathered description | Prompt variable `{{devDescription}}` / `{{productDescription}}` |
| `devReviews` | `string` | Target audience reviews | Prompt variable `{{devReviews}}` |
| `devGraphicResources` | `string` | Graphic resource links | Display only |
| `devVideoResources` | `string` | Video resource links | Display only |
| `offerType` | `string` | Selected offer strategy | Prompt variable `{{offerType}}` |
| `offerDetails` | `string` | Offer parameters | Prompt variable `{{offerDetails}}` |
| `referenceImages` | `string[]` | Up to 4 reference images (base64) | Sent as AI image attachments; marker `{{referenceImages}}` |
| `country` | `Country` | Destination country | Copied to `ProductLaunch.country`; drives `CalcParams.country` and constants |
| `score` | `number` | Final score (computed) | Display / filtering |
| `result` | `string` | Qualitative result (computed) | Display |
| `category` | `string` | Computed category | Display / filtering |
| `marketplaceMessage` | `string` | Marketplace message (computed) | Display |
| `createdAt` | `string` | Creation timestamp | Sorting / metadata |
| `updatedAt` | `string` | Update timestamp | Metadata |

---

## 2. Cost Calculator

### 2.1 Inputs (`CalcParams`)

| Field | Type | What it stores | Default / Source |
|-------|------|----------------|------------------|
| `country` | `Country` | Destination country | Inherited from `Analysis.country` (or `localStorage.selectedCountry`) |
| `supplierPrice` | `number` | Purchase price | Shared with `Analysis.supplierPrice` |
| `baseFreight` | `number \| null` | Base freight | `null` → `FREIGHT_BASE[country]` |
| `costAdm` | `number` | Administrative cost | Configurable per country |
| `fulfillmentCost` | `number` | Fulfillment / logistics cost | Configurable per country |
| `profitPct` | `number` | Desired profit % | Default `15` |
| `effectivenessPct` | `number` | Delivery effectiveness % | Default `75` |
| `pctCPA` | `number` | CPA commercial % | Default `20` |
| `cancellationPct` | `number` | Cancellation % | Default `10` |
| `taxPct` | `number` | Tax % | Default `0` |
| `cpa2` | `number \| null` | Minimum support CPA | `null` → `CPA2_BY_COUNTRY[country]` |

### 2.2 Outputs (`CalcResults`)

| Field | Type | What it stores | Link to analysis/launch |
|-------|------|----------------|-------------------------|
| `baseFreight` | `number` | Effective base freight | Display |
| `returnFreight` | `number` | Freight with returns prorated | Display |
| `cpaParam` | `number` | Parametric CPA | Display |
| `cpa2` | `number` | Effective minimum CPA | Display |
| `cpaCosted` | `number` | Net CPA after cancellation | Display / `breakEvenCpa` input |
| `taxes` | `number` | Taxes | Display |
| `totalCosts` | `number` | Total costs | Display |
| `profit` | `number` | Expected net profit | Display |
| `suggestedPrice` | `number` | Recommended sell price | Displayed in analysis form; can be copied to `Analysis.suggestedPrice` |
| `actualProfit` | `number` | Real profit on actual sell price | Display |
| `actualProfitPct` | `number` | Real profit % | Display |
| `breakEvenCpa` | `number` | Campaign CPA breakeven | Display |
| `twoUnitOffer` | `{ sellingPrice, profit }` | Bundle of 2 (-20%) | Display |
| `threeUnitOffer` | `{ sellingPrice, profit }` | Bundle of 3 (-30%) | Display |

### 2.3 Country Defaults (`src/utils/calculator.ts`)

| Country | `FREIGHT_BASE` | `CPA2_BY_COUNTRY` | Currency |
|---------|----------------|-------------------|----------|
| Colombia | 15500 | 18000 | `$` es-CO |
| Mexico | 180 | 90 | `$` es-MX |
| Ecuador | 7 | 4 | `$` es-EC |
| España | 5 | 7 | `€` es-ES |
| Chile | 6500 | 4400 | `$` es-CL |
| Peru | 15 | 17 | `S/` es-PE |

---

## 3. Product Launch (`ProductLaunch`)

Stored in IndexedDB object store `configuration` under key `product_launches` (`src/db.ts`). Each entry is a JSON string in an array.

### 3.1 Root fields

| Field | Type | What it stores | Source / Link |
|-------|------|----------------|---------------|
| `id` | `number` | Launch ID (sequential) | `getNextLaunchId()` |
| `productName` | `string` | Product name | `Analysis.productName` |
| `analysisId` | `number` | Related analysis ID | `Analysis.id` (1:1 relationship) |
| `store` | `string` | Target store | `Analysis.store` |
| `campaignName` | `string` | Campaign name | `Analysis.campaignName` |
| `adAccount` | `string` | Ad account selected in launch | New field, set in UI |
| `assignee` | `string` | Launch owner | `Analysis.developer` |
| `startDate` | `string` | Launch creation timestamp | `new Date().toISOString()` |
| `launchDate` | `string?` | Actual launch date | Set when status becomes `lanzado` |
| `status` | `LaunchStatus` | `en_desarrollo \| pausado \| lanzado \| cancelado` | UI / auto-updated |
| `stages` | `LaunchStage[]` | 8 execution stages | Generated from `LAUNCH_STAGES` |
| `totalCost` | `number` | Sum of all item costs | Recalculated on every item change |
| `country` | `Country` | Country | `Analysis.country`, default `Colombia` |
| `stockVerified` | `boolean` | Stock verified | Confirmed in start dialog |
| `supplierConfirmed` | `boolean` | Supplier confirmed | Confirmed in start dialog |
| `log` | `LaunchLogEntry[]` | Activity log | Appended on every action |
| `aiResults` | `AiGeneratedContent?` | Legacy per-stage AI raw output | Generated per stage |
| `studio` | `UnifiedStudio?` | Single-call AI output | Generated by unified studio flow |
| `chosenName` | `string?` | Selected product name | Generated by `naming` stage |
| `chosenPromise` | `string?` | Selected promise | Generated by `naming` stage |
| `marketInsight` | `MarketInsight?` | Market study result | Generated by `mercado` stage |

### 3.2 Launch Stage (`LaunchStage`)

| Field | Type | What it stores |
|-------|------|----------------|
| `id` | `string` | Stage identifier (`stage-${type}`) |
| `type` | `LaunchStageType` | `mercado`, `naming`, `assets`, `copy`, `covers`, `landing`, `checkout`, `campaign` |
| `name` | `string` | Human-readable stage name |
| `order` | `number` | Sequence order |
| `items` | `LaunchStageItem[]` | Stage content / tasks |
| `deadline` | `string?` | Optional deadline |
| `completed` | `boolean` | Stage completion state |
| `assignee` | `string?` | Stage owner |

### 3.3 Launch Stage Item (`LaunchStageItem`)

| Field | Type | What it stores | Stage |
|-------|------|----------------|-------|
| `id` | `string` | Item identifier | All |
| `description` | `string` | Title / angle name | All |
| `completed` | `boolean` | Done state | All |
| `completedAt` | `string?` | Completion timestamp | All |
| `imageUrl` | `string?` | Generated image (base64) | `covers`, `landing` |
| `cost` | `number?` | Numeric cost | `assets` mainly |
| `costType` | `'cop' \| 'token'` | Cost currency/type | `assets` |
| `costLabel` | `string?` | Human-readable cost label | `assets` |
| `notes` | `string?` | Free notes | All |
| `source` | `'manual' \| 'ai'` | Origin of the item | All |
| `aiContent` | `string?` | Raw AI output | All AI stages |
| `scene` | `string?` | Visual description | `assets` |
| `sampleContext` | `string?` | Voice-over tone/pacing context | `assets` |
| `script` | `string?` | Voice-over script with `[tag]` markers | `assets` |
| `music` | `string?` | Selected music track/style | `assets` (first item) |
| `itemType` | `'angle' \| 'checklist'` | Angle vs. control task | `assets` |
| `imagePrompt` | `string?` | Image generation prompt (Spanish) | `covers`, `landing` |
| `imagePromptEn` | `string?` | Curated image prompt (English) | `covers` |
| `metaCopy` | `string?` | Meta ad copy | `copy` |
| `tiktokCopy` | `string?` | TikTok ad copy | `copy` |

---

## 4. How Entities Link Together

### 4.1 Analysis → Calculator

```
Analysis.supplierPrice  ──► CalcParams.supplierPrice
Analysis.country        ──► CalcParams.country
                          │
                          ▼
                    CalcResults.suggestedPrice
                          │
                          ▼ (displayed, may be persisted as)
                    Analysis.suggestedPrice
```

- `CalcParams` does **not** persist on its own; it lives in React state (`App.tsx`) and is rebuilt from `Analysis` values when a product is loaded.
- The selected `country` is cached in `localStorage.selectedCountry` to pre-fill the calculator for new analyses.
- Cost defaults (`freightCosts`, `adminCosts`, `fulfillmentCosts`) are stored in IndexedDB `configuration` store.

### 4.2 Analysis → Launch

When the user clicks **Iniciar Desarrollo** and confirms the start dialog, `createLaunchFromAnalysis` (`useLaunches.ts`) creates a `ProductLaunch` with this direct mapping:

| Analysis field | Launch field |
|----------------|--------------|
| `productName` | `productName` |
| `id` | `analysisId` |
| `store` | `store` |
| `campaignName` | `campaignName` |
| `developer` | `assignee` |
| `country` | `country` (default `Colombia`) |
| — | `adAccount` (new, empty) |
| — | `status` (new, `en_desarrollo`) |
| — | `stages` (new, from `LAUNCH_STAGES`) |
| — | `stockVerified` (confirmed by user) |
| — | `supplierConfirmed` (confirmed by user) |

### 4.3 Launch → AI Stages

```
mercado stage
    │
    ▼  generates
marketInsight (MarketInsight)
    │
    ├─► naming stage  ──► chosenName, chosenPromise
    │
    ├─► assets stage   ──► scene, sampleContext, script, music
    │
    ├─► copy stage      ──► metaCopy, tiktokCopy
    │
    ├─► covers stage    ──► imagePrompt, imagePromptEn, headline, composition, trigger
    │
    └─► landing stage   ──► copy, visualSuggestion
```

`marketInsight` is the shared context that all downstream stages consume. `chosenName` and `chosenPromise` are also shared once the `naming` stage is completed.

---

## 5. AI Prompt Variables (`{{variable}}`)

`LaunchAiService.fillPrompt` replaces `{{key}}` placeholders. The main variables and their sources:

| Prompt variable | Source field |
|-----------------|--------------|
| `{{productName}}` | `Analysis.productName` / `ProductLaunch.productName` |
| `{{chosenName}}` | `ProductLaunch.chosenName` → fallback `Analysis.productName` |
| `{{chosenPromise}}` | `ProductLaunch.chosenPromise` → fallback `Analysis.sellingAngle` |
| `{{devReferenceName}}` | `Analysis.devReferenceName` |
| `{{devDescription}}` | `Analysis.devDescription` |
| `{{devReviews}}` | `Analysis.devReviews` |
| `{{offerType}}` | `Analysis.offerType` |
| `{{offerDetails}}` | `Analysis.offerDetails` |
| `{{sellingAngle}}` | `Analysis.sellingAngle` |
| `{{sellPrice}}` | `Analysis.sellPrice` (formatted) |
| `{{aov}}` | `Analysis.aov` |
| `{{store}}` | `Analysis.store` / `ProductLaunch.store` |
| `{{collection}}` | `Analysis.collection` |
| `{{country}}` | `Analysis.country` / `ProductLaunch.country` |
| `{{keywords}}` | `Analysis.keywords` |
| `{{needFulfilled}}` | `Analysis.needFulfilled` |
| `{{painPoint}}` | `ProductLaunch.marketInsight.painPoint` |
| `{{dreamOutcome}}` | `ProductLaunch.marketInsight.dreamOutcome` |
| `{{buyerAvatar}}` | `ProductLaunch.marketInsight.buyerAvatar` |
| `{{buyerStrata}}` | `ProductLaunch.marketInsight.buyerStrata` |
| `{{localSlang}}` | `ProductLaunch.marketInsight.localSlang` |
| `{{fears}}` | `ProductLaunch.marketInsight.fears` |
| `{{objections}}` | `ProductLaunch.marketInsight.objections` |
| `{{marketAngle}}` | `ProductLaunch.marketInsight.marketAngle` → fallback `Analysis.sellingAngle` |
| `{{verdict}}` | `ProductLaunch.marketInsight.verdict` |
| `{{productDescription}}` | `Analysis.devDescription` / `Analysis.productName` |
| `{{referenceImages}}` | Marker used when up to 4 `Analysis.referenceImages` are attached |

---

## 6. Transition to Launch: Step-by-Step

1. **Trigger**: From the history list, the user clicks **Iniciar Desarrollo** on an analysis.
2. **Navigation**: `AppHistoryNavigator` sets `pendingLaunchAnalysis` and switches to the `launch` tab.
3. **Confirmation**: `LaunchManager` shows a dialog requiring two checkboxes:
   - `stockVerified`: stock / product verified.
   - `supplierConfirmed`: supplier confirmed.
4. **Creation**: `useLaunches.createLaunchFromAnalysis` builds the `ProductLaunch` object, inheriting the fields listed in §4.2 and generating 8 stages from `LAUNCH_STAGES`.
5. **Persistence**: `saveLaunch` serializes the launch into the `product_launches` configuration array in IndexedDB.
6. **Execution**: The user walks through the 8 stages. Each AI stage fills shared variables (`marketInsight`, `chosenName`, `chosenPromise`) and stores its own content in `LaunchStageItem` fields.
7. **Completion**: When every item in every stage is completed, `status` automatically changes to `lanzado` and `launchDate` is set. The user can also transition status manually.

---

## 7. Key Source Files

| Concept | File |
|---------|------|
| Data types | `src/types.ts` |
| Cost calculator | `src/utils/calculator.ts` |
| Persistence (IndexedDB) | `src/db.ts` |
| Launch creation hook | `src/presentation/launches/useLaunches.ts` |
| Launch start dialog | `src/presentation/launches/LaunchManager.tsx` |
| Launch UI panel | `src/components/ProductLaunch.tsx` |
| AI prompt filling | `src/application/ai/LaunchAiService.ts` |
| AI prompts | `public/ai-prompts/*.md` |
| Master marketing prompt | `public/ia_prompt/SISTEMA_MAESTRO_MARKETING_ECOM.md` |
