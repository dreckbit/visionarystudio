/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Analysis {
  id?: number;
  productName: string;
  date: string;
  platform: string;
  productLink: string;
  keywords: string;
  photo: string; // base64 representation of product image
  supplierPrice: number;
  suppliers: string[];
  suggestedPrice: number;
  sellPrice: number;
  competitorCount: 'Menos de 2' | 'Entre 2 y 3' | 'Mas de 3' | string;
  competitorPrice: number;
  catalogAvailable: boolean | 'Si' | 'No';
  canImport: boolean | 'Si' | 'No';
  aov: 'Bajo' | 'Medio' | 'Alto' | string;
  satisfiesNeed: boolean | 'Si' | 'No';
  needFulfilled: string;
  wowEffect: boolean | 'Si' | 'No';
  captivatingAd: boolean | 'Si' | 'No';
  highValuePerception: boolean | 'Si' | 'No';
  isBlackProduct: boolean | 'Si' | 'No';
  store: string;
  videoLink: string;
  sellingAngle: string;
  campaignName: string;
  testAction: string;
  collection: string;
  campaignStatus: 'APAGADO' | 'ENCENDIDO' | string;
  developer: string;
  notes: string;
  devReferenceName?: string;
  devDescription?: string;
  devReviews?: string;
  devGraphicResources?: string;
  devVideoResources?: string;
  offerType?: string;
  offerDetails?: string;
  referenceImages?: string[];

  country?: Country;

  // Computed & Metadata properties
  score: number;
  result: string;
  category: string;
  marketplaceMessage: string;
  createdAt?: string;
  updatedAt?: string;
}

export type Country = string;

export interface CalcParams {
  country: Country;
  supplierPrice: number;
  baseFreight: number | null;
  costAdm: number;
  fulfillmentCost: number;
  profitPct: number;
  effectivenessPct: number;
  pctCPA: number;
  cancellationPct: number;
  taxPct: number;
  cpa2: number | null;
}

export interface CalcResults {
  baseFreight: number;
  returnFreight: number;
  cpaParam: number;
  cpa2: number;
  cpaCosted: number;
  taxes: number;
  totalCosts: number;
  profit: number;
  suggestedPrice: number;
  actualProfit: number;
  actualProfitPct: number;
  breakEvenCpa: number;
  twoUnitOffer: {
    sellingPrice: number;
    profit: number;
  };
  threeUnitOffer: {
    sellingPrice: number;
    profit: number;
  };
}

export interface ListConfig {
  key: string;
  value: string[];
}

export interface KeywordTrackingEntry {
  id: string;
  text: string;
  used: boolean;
}

/* ═══════════════════════════════════════════════════════
   PRODUCT LAUNCH (Desarrollo de Producto)
   ═══════════════════════════════════════════════════════ */

export type LaunchStatus = 'en_desarrollo' | 'pausado' | 'lanzado' | 'cancelado';
export type LaunchStageType = 'mercado' | 'naming' | 'assets' | 'copy' | 'covers' | 'landing' | 'checkout' | 'campaign';

export const LAUNCH_STAGES: { type: LaunchStageType; name: string; order: number; defaultItems: string[] }[] = [
  {
    type: 'mercado',
    name: 'Estudio de Mercado',
    order: 0,
    defaultItems: [
      'Estudio de Mercado'
    ]
  },
  {
    type: 'naming',
    name: 'Naming & Promesa',
    order: 1,
    defaultItems: []
  },
  {
    type: 'assets',
    name: 'Assets Creativos',
    order: 2,
    defaultItems: [
      'Ángulo de Beneficio Específico',
      'Ángulo Emocional',
      'Ángulo de Comparación',
      'Ángulo de Validación',
      'Ángulo de Testimonio',
      'Voz en off grabada',
      'Música seleccionada'
    ]
  },
  {
    type: 'copy',
    name: 'Ad Copy',
    order: 3,
    defaultItems: [
      'Beneficio Específico',
      'Emocional',
      'Comparación',
      'Validación',
      'Testimonio'
    ]
  },
  {
    type: 'covers',
    name: 'Covers',
    order: 4,
    defaultItems: [
      'Cover - Beneficio Específico',
      'Cover - Emocional',
      'Cover - Comparación',
      'Cover - Validación',
      'Cover - Testimonio'
    ]
  },
  {
    type: 'landing',
    name: 'Landing Page',
    order: 5,
    defaultItems: [
      'Above the fold con oferta clara',
      'GIF / imagen principal',
      'Beneficios del producto claros',
      'Reviews / comentarios con foto',
      'Tabla comparativa',
      'Botones CTA'
    ]
  },
  {
    type: 'checkout',
    name: 'Checkout / Releaf',
    order: 6,
    defaultItems: [
      'Ofertas de cantidad configuradas',
      'Descuento al cerrar ventana',
      'App de ventas configurada',
      'Flujo de pago probado'
    ]
  },
  {
    type: 'campaign',
    name: 'Campaña',
    order: 7,
    defaultItems: [
      'Facebook Ads configurado',
      'TikTok Ads configurado',
      'Segmentación definida',
      'Presupuesto diario asignado'
    ]
  }
];

export type AssetCostType = 'cop' | 'token';

export interface LaunchStageItem {
  id: string;
  description: string;
  completed: boolean;
  completedAt?: string;
  imageUrl?: string;
  cost?: number;
  /** Assets Creativos: tipo de costo (COP, tokens o trueque físico) */
  costType?: AssetCostType;
  /** Assets Creativos: etiqueta legible del costo (ej: "15,000 COP", "2 Licuadoras") */
  costLabel?: string;
  notes?: string;
  source?: 'manual' | 'ai';
  aiContent?: string;
  /** Assets Creativos: visual scene description */
  scene?: string;
  /** Assets Creativos: voice-over sample context (tone, emotion, pacing) */
  sampleContext?: string;
  /** Assets Creativos: written voice-over script with [tag] markers */
  script?: string;
  /** Assets Creativos: main hook for the angle. */
  hook?: string;
  /** Assets Creativos: why this angle works. */
  rationale?: string;
  /** Assets Creativos: selected music track/style (stage-level, stored on 1st item) */
  music?: string;
  /** Assets Creativos: discrimina ítems de ángulo de venta de tareas de control */
  itemType?: 'angle' | 'checklist';
  /** Cover/Landing: explicit image generation prompt (preferred over regex extraction from aiContent). */
  imagePrompt?: string;
  /** Cover: English version of the image generation prompt. */
  imagePromptEn?: string;
  /** Ad Copy: editable Meta copy for this angle. */
  metaCopy?: string;
  /** Ad Copy: editable TikTok copy for this angle. */
  tiktokCopy?: string;
  /** Ad Copy: primary text for Meta Ads. */
  primaryText?: string;
  /** Ad Copy: headline for Meta Ads. */
  headline?: string;
  /** Ad Copy: CTA button text for Meta Ads. */
  cta?: string;
  /** Ad Copy: visual hook description for TikTok. */
  visualHook?: string;
  /** Ad Copy: caption for TikTok. */
  caption?: string;
  /** Cover/Landing: raw prompt generated by the AI for "Copiar prompt" without calling an image provider. */
  generatedPrompt?: string;
  /** Cover/Landing: original structured JSON returned by the AI before rendering. */
  generatedJson?: string;
}

export interface LaunchStage {
  id: string;
  type: LaunchStageType;
  name: string;
  order: number;
  items: LaunchStageItem[];
  deadline?: string;
  completed: boolean;
  assignee?: string;
}

export interface LaunchLogEntry {
  date: string;
  action: string;
  detail?: string;
}

export interface AiGeneratedContent {
  naming: string;
  mercado: string;
  assets: string;
  /** Ad Copy stage raw AI result. */
  copy: string;
  covers: string;
  landing: string;
}

export type LaunchAiStage = 'naming' | 'mercado' | 'assets' | 'copy' | 'covers' | 'landing';

/** Una opción de naming generada por IA. */
export interface NamingOption {
  name: string;
  promise: string;
  rationale: string;
}

export interface MarketInsight {
  painPoint?: string;
  dreamOutcome?: string;
  buyerAvatar?: string;
  buyerStrata?: string;
  localSlang?: string;
  fears?: string;
  objections?: string;
  /** Frase que cambia el enfoque de venta (sinónimo de sellingAngle). */
  sellingAngle?: string;
  verdict?: string;
  offerAngle?: string;
  /** Frase consolidada del ángulo de mercado, usada por las etapas posteriores. */
  marketAngle?: string;
}

export interface VisualIdentity {
  palette: {
    primary: string;
    secondary: string;
    accent: string;
    text: string;
  };
  typography: {
    display: string;
    body: string;
  };
  style: string;
  visualAvatar: string;
}

export interface ProductLaunch {
  id: number;
  productName: string;
  analysisId: number;
  store: string;
  campaignName: string;
  adAccount: string;
  assignee: string;
  startDate: string;
  launchDate?: string;
  status: LaunchStatus;
  stages: LaunchStage[];
  totalCost: number;
  country: Country;
  stockVerified: boolean;
  supplierConfirmed: boolean;
  log: LaunchLogEntry[];
  aiResults?: AiGeneratedContent;
  /**
   * Resultado del estudio unificado en una sola llamada. Convive con
   * `aiResults` (legacy per-stage) durante la transición. Cuando el
   * feature flag `USE_UNIFIED_STUDIO` está activo, este es el campo
   * que consume la UI para distribuir el contenido a cada stage.
   */
  studio?: UnifiedStudio;
  chosenName?: string;
  chosenPromise?: string;
  marketInsight?: MarketInsight;
  /** ADN Visual generated after the user selects a name/promise. */
  visualIdentity?: VisualIdentity;
}

/* ═══════════════════════════════════════════════════════
   STUDIO PIECE PATCH (regeneración puntual de una pieza)
   ═══════════════════════════════════════════════════════ */

/** Which section of the studio a single piece belongs to. */
export type StudioPieceType = 'asset' | 'cover' | 'landing';

/**
 * A single piece of the studio that the user asked to regenerate. The
 * `type` discriminant tells the validator which shape the `patch` field
 * must follow. Used by `regeneratePiece` to scope the request and by
 * `applyStudioPatch` to know which array index to update.
 */
export type StudioPiecePatch =
  | { type: 'asset'; index: number; patch: StudioAssetAngle }
  | { type: 'cover'; index: number; patch: StudioCoverSpec }
  | { type: 'landing'; index: number; patch: StudioLandingSection };

export interface StoreTrackingEntry {
  id: string;
  viewedAt: string;
  productName: string;
  storeName: string;
  storeLink?: string;
  fanPage: string;
  fanPageLink: string;
  fbAdLibraryLink: string;
  tiktokAdLibraryLink: string;
  comment: string;
  photo?: string;
}

/* ═══════════════════════════════════════════════════════
   UNIFIED STUDIO (estudio completo en una sola llamada)
   ═══════════════════════════════════════════════════════

   Modelo alternativo al flujo per-stage: un único prompt devuelve
   este JSON estricto y el sistema lo reparte a las variables
   compartidas (chosenName, marketInsight, etc.) y a los items de
   cada stage. Convive con el flujo legacy (`aiResults`) y vive en
   un campo aparte para permitir el feature flag `USE_UNIFIED_STUDIO`.
*/

/** Estilos de composición A–E para los covers (definidos en covers-generic.md). */
export type CompositionStyle = 'A' | 'B' | 'C' | 'D' | 'E';

/** Los 5 ángulos canónicos del flujo de covers/ads. */
export const COPY_ANGLES = [
  'Beneficio Específico',
  'Emocional',
  'Comparación',
  'Validación',
  'Testimonio',
] as const;

/** Los 5 ángulos canónicos del flujo de covers/ads. */
export const COVER_ANGLES = [
  'Beneficio Específico',
  'Emocional',
  'Comparación',
  'Validación',
  'Testimonio',
] as const;
export type CoverAngle = (typeof COVER_ANGLES)[number];

/** Las 7 secciones canónicas de la landing page. */
export const LANDING_SECTIONS = [
  'Above the Fold',
  'Agitación del Dolor',
  'Solución + Demostración',
  'Autoridad Técnica',
  'Tabla Comparativa',
  'Prueba Social',
  'Cierre + FAQ + CTA',
] as const;
export type LandingSectionKey = (typeof LANDING_SECTIONS)[number];

/** Sección del bloque "producto" del estudio unificado. */
export interface StudioProduct {
  name: string;
  chosenName: string;
  chosenPromise: string;
}

/** Sección del bloque "mercado" del estudio unificado. */
export interface StudioMarket {
  painPoint: string;
  dreamOutcome: string;
  buyerAvatar: string;
  strata: string;
  localSlang: string[];
  fears: string[];
  objections: string[];
  marketAngle: string;
  verdict: string;
}

/** Un ángulo de assets creativos (voice-over + visual scene). */
export interface StudioAssetAngle {
  angle: string;
  scene: string;
  sampleContext: string;
  script: string;
}

/** Un ángulo de ad copy con versiones para Meta y TikTok. */
export interface StudioAdCopyAngle {
  angle: CoverAngle;
  metaCopy: string;
  tiktokCopy: string;
}

/** Una especificación de cover (ads) con el prompt de imagen curado. */
export interface StudioCoverSpec {
  angle: CoverAngle;
  trigger: string;
  composition: CompositionStyle;
  /** Titular del cover, ≤ 5 palabras. */
  headline: string;
  /** Prompt de imagen en español (lo que se envía al generador de imágenes). */
  imagePrompt: string;
  /** Versión refinada en inglés (opcional, preferida por el image provider). */
  imagePromptEn?: string;
}

/** Cover generado por la etapa dedicada del pipeline; el prompt en inglés es obligatorio. */
export type GeneratedCoverSpec = Required<Pick<StudioCoverSpec, 'imagePromptEn'>> & StudioCoverSpec;

/** Una sección de la landing page con su copy y el visual sugerido. */
export interface StudioLandingSection {
  section: LandingSectionKey;
  copy: string;
  visualSuggestion: string;
}

/**
 * Documento raíz que produce el prompt maestro del estudio unificado.
 * Validado con `parseAndValidateStudio` en `studioSchema.ts` antes de
 * ser repartido al lanzamiento.
 */
export interface UnifiedStudio {
  schemaVersion: 1;
  product: StudioProduct;
  market: StudioMarket;
  assets: StudioAssetAngle[];
  /** Ad Copy angles for the copy stage. */
  adCopy: StudioAdCopyAngle[];
  covers: StudioCoverSpec[];
  landing: StudioLandingSection[];
}
