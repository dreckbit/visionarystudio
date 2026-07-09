# Delta Spec: AI Generation Pipeline Redesign

## ADDED Requirements

### Requirement: Model upgrade for creative text generation

All creative text generation calls in the launch workflow MUST use model `gemini-3.1-pro-preview` with temperature fixed at `0.7`.

#### Scenario: New market study uses upgraded model

- GIVEN a launch with no AI-generated content
- WHEN the user starts the market study stage
- THEN the request MUST use `gemini-3.1-pro-preview` at temperature `0.7`

### Requirement: Four-stage sequential pipeline

The system MUST execute the AI generation pipeline as four ordered stages: market study → naming → assets/landing → covers. A stage MUST complete successfully before the next stage becomes available.

#### Scenario: Pipeline advances only after stage success

- GIVEN a launch with a completed market study
- WHEN the naming stage finishes and the user accepts a name/promise
- THEN the assets/landing stage MUST unlock
- AND the covers stage MUST remain locked until assets/landing completes

### Requirement: Market study generation

The market study stage MUST consume launch context and analysis data and MUST output `marketInsight` and `marketAngle`.

#### Scenario: Market study starts from empty launch

- GIVEN a launch with no prior AI results
- WHEN the user clicks "Generar Estudio" in the market study stage
- THEN the system runs the market study stage
- AND persists `marketInsight` and `marketAngle`
- AND unlocks the naming stage

### Requirement: Naming generation and manual selection

The naming stage MUST generate exactly five naming options. The user MUST select `chosenName` and `chosenPromise` through the existing `NamingEditor`. Assets/landing generation MUST be blocked until a naming option is accepted.

#### Scenario: Naming options unlock after market study

- GIVEN the market study stage has completed
- WHEN the naming stage finishes loading
- THEN exactly five naming options MUST display in `NamingEditor`

#### Scenario: User selects and accepts a naming option

- GIVEN five naming options are displayed
- WHEN the user selects option 3 and clicks accept
- THEN `chosenName` and `chosenPromise` MUST be stored
- AND the naming stage MUST be marked complete
- AND the assets/landing stage MUST unlock

### Requirement: Promise and headline word-count limits

A promise MUST contain seven words or fewer. A cover headline MUST contain five words or fewer.

#### Scenario: Promise exceeds word limit

- GIVEN a generated promise has eight words
- WHEN the system validates naming output
- THEN the stage MUST fail validation
- AND the user MUST see an error message

### Requirement: Reference image forwarding

Reference images selected in `ImageGenerationModal` MUST flow through `ImageGenerationService` → `GeminiImageProvider` → `/api/ai/gemini-image/generate` → Gemini `interactions` API. The system MUST cap forwarded images at four.

#### Scenario: More than four reference images are selected

- GIVEN six reference images are selected
- WHEN covers are generated
- THEN only four images MUST be forwarded to the image model

#### Scenario: Cover generation uses reference images

- GIVEN the user has selected two reference images
- WHEN the covers stage runs
- THEN the image model MUST receive both images in its interactions payload

### Requirement: Cover prompt quality

Cover generation MUST analyze reference images visually, include few-shot examples from `SISTEMA_MAESTRO_MARKETING_ECOM.md`, and produce a bilingual `imagePrompt` with Spanish and English variants. The English variant MUST be sent to Gemini Image. Each cover MUST reflect its own angle and the consolidated `marketAngle`.

#### Scenario: Cover prompt includes bilingual output

- GIVEN the covers stage runs with valid context
- WHEN a cover is generated
- THEN the output MUST contain `imagePrompt.es` and `imagePrompt.en`
- AND `imagePrompt.en` MUST be used for image generation

#### Scenario: Cover reflects market angle

- GIVEN `marketAngle` is "premium convenience"
- WHEN a cover for the "lifestyle" angle is generated
- THEN the cover headline and prompt MUST convey both the lifestyle angle and premium convenience

### Requirement: Structural validation without automatic image retry

The system MUST validate each stage's output structure. When validation fails, the stage MUST stop and the user MUST be notified. The system MUST NOT automatically retry image generation.

#### Scenario: Invalid cover output structure

- GIVEN a cover output is missing `imagePrompt.en`
- WHEN structural validation runs
- THEN the covers stage MUST fail
- AND the user MUST be able to trigger a manual retry

## MODIFIED Requirements

### Requirement: Assets + landing generation

The assets/landing stage MUST use `chosenName`, `chosenPromise`, and `marketInsight` as inputs. Results MUST map to existing items by normalized title and stable order without duplication.

(Previously: assets stage reused a stage prompt without explicit name/promise/market inputs.)

#### Scenario: Assets/landing generates after naming selection

- GIVEN `chosenName`, `chosenPromise`, and `marketInsight` are set
- WHEN the user clicks the assets/landing stage "Generar" button
- THEN the stage prompt MUST include the chosen name, promise, and market insight
- AND the generated content MUST map to existing items by title and order
- AND no duplicate items MUST be created

#### Scenario: Repeated assets/landing generation replaces content

- GIVEN the assets/landing stage already has AI content
- WHEN the user clicks "Generar" again
- THEN existing matched items MUST update
- AND items without a match MUST remain unchanged

#### Scenario: Single substage generation updates only that item

- GIVEN the assets/landing stage has items A, B, and C
- WHEN the user clicks "Generar" on item B
- THEN only B MUST receive updated AI content
- AND A and C MUST remain unchanged

## Data Contract

| Stage | Inputs | Outputs |
|---|---|---|
| Market study | Launch context, linked analysis | `marketInsight`, `marketAngle` |
| Naming | `marketInsight` | Five options `{name, promise, rationale}` |
| Assets + landing | `chosenName`, `chosenPromise`, `marketInsight`, launch context | Mapped `assets`/`landing` items with `aiContent`, `scene`, `sampleContext`, `script`, `music` |
| Covers | `chosenName`, `chosenPromise`, `marketInsight`, `marketAngle`, up to 4 reference images, angle list | Cover array `{angle, headline, imagePrompt: {es, en}, strategy}` |

`marketInsight` flows to naming, assets/landing, and covers. `chosenName` and `chosenPromise` flow to assets/landing and covers. `marketAngle` flows to covers.

## Validation Rules

| Field | Rule |
|---|---|
| `chosenPromise` | MUST be ≤ 7 words |
| Cover `headline` | MUST be ≤ 5 words |
| Market study output | MUST include `marketInsight` and `marketAngle` |
| Naming output | MUST include exactly 5 options |
| Assets/landing output | MUST include at least one mapped item |
| Cover output | MUST include `angle`, `headline`, `imagePrompt.en` |
| Reference images | MUST be ≤ 4 images; non-image files MUST be rejected |

Word counts MUST be computed by splitting the trimmed text on whitespace.

## Error Handling

| Failure | Behavior | User-facing message |
|---|---|---|
| Stage call fails | Stage stops, prior successful results are preserved, retry is allowed | "Error al generar {stage}. Intentá de nuevo." |
| Output validation fails | Stage stops, next stage remains locked, no auto-retry | "El resultado de {stage} no es válido: {field}." |
| Reference image payload too large | Images are resized and capped at four before sending; if still invalid, stage fails | "Algunas imágenes no pudieron procesarse." |

Technical error details MUST be logged; toasts MUST show only user-friendly Spanish text.

## Delivery Notes

This change is expected to exceed the 400-line review budget. Implementation SHOULD be split into chained PRs by stage: (1) model upgrade and market study, (2) naming editor wiring, (3) assets/landing rewrite, (4) covers and reference-image forwarding.
