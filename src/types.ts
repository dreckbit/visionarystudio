/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Analisis {
  id?: number;
  producto: string;
  fecha: string;
  plataforma: string;
  enlaceProducto: string;
  palabrasClave: string;
  foto: string; // base64 representation of product image
  precioProveedor: number;
  proveedores: string[];
  precioVentaSugerido: number;
  precioVentaReal: number;
  cantidadCompetidores: 'Menos de 2' | 'Entre 2 y 3' | 'Mas de 3' | string;
  precioCompetencia: number;
  disponibleCatalogo: boolean | 'Si' | 'No';
  puedeImportar: boolean | 'Si' | 'No';
  ticket: 'Bajo' | 'Medio' | 'Alto' | string;
  supleNecesidad: boolean | 'Si' | 'No';
  necesidadSuple: string;
  efectoWOW: boolean | 'Si' | 'No';
  anuncioCautivador: boolean | 'Si' | 'No';
  altaPercepcionValor: boolean | 'Si' | 'No';
  esBlack: boolean | 'Si' | 'No';
  tienda: string;
  linkVideo: string;
  anguloVenta: string;
  campanasCP: string;
  accionPT: string;
  coleccion: string;
  estadoCampana: 'APAGADO' | 'ENCENDIDO' | string;
  quienDesarrolla: string;
  notas: string;
  devNombreReferencia?: string;
  devDescripcionInput?: string;
  devReviewsInput?: string;
  devRecursosGraficos?: string;
  devRecursosVideo?: string;
  
  country?: Country;

  // Computed & Metadata properties
  score: number;
  resultado: string;
  categoria: string;
  mensajeMarketplace: string;
  fechaCreacion?: string;
  fechaModificacion?: string;
}

export type Country = string;

export interface CalcParams {
  country: Country;
  precioProveedor: number;
  fleteBase: number | null;
  costAdm: number;
  fullfilment: number;
  pctUtilidad: number;
  pctEfectividad: number;
  pctCPA: number;
  pctCancelados: number;
  pctImpuestos: number;
  cpa2: number | null;
}

export interface CalcResults {
  fleteBase: number;
  fleteDev: number;
  cpaParam: number;
  cpa2: number;
  cpaCosteado: number;
  impuestos: number;
  costosTotales: number;
  utilidad: number;
  precioSugerido: number;
  utilidadReal: number;
  pctUtilidadReal: number;
  cpaBreakeven: number;
  oferta2U: {
    valorVenta: number;
    utilidad: number;
  };
  oferta3U: {
    valorVenta: number;
    utilidad: number;
  };
}

export interface ListConfig {
  clave: string;
  valor: string[];
}

export interface KeywordSeguimiento {
  id: string;
  texto: string;
  usado: boolean;
}

/* ═══════════════════════════════════════════════════════
   PRODUCT LAUNCH (Desarrollo de Producto)
   ═══════════════════════════════════════════════════════ */

export type LaunchStatus = 'en_desarrollo' | 'pausado' | 'lanzado' | 'cancelado';
export type LaunchStageType = 'mercado' | 'videos' | 'covers' | 'landing' | 'campaign' | 'checkout';

export const LAUNCH_STAGES: { type: LaunchStageType; nombre: string; orden: number; defaultItems: string[] }[] = [
  {
    type: 'mercado',
    nombre: 'Estudio de Mercado',
    orden: 0,
    defaultItems: [
      'Estudio de mercado completado',
      'Guiones de video escritos',
      'Voz en off grabada',
      'Música seleccionada',
      'Piezas gráficas fabricadas'
    ]
  },
  {
    type: 'videos',
    nombre: 'Videos',
    orden: 1,
    defaultItems: [
      'Ángulo de Beneficio Específico',
      'Ángulo Emocional',
      'Ángulo de Comparación',
      'Ángulo de Validación (expertos/doctores/testimonios)',
      'Ángulo de Testimonio'
    ]
  },
  {
    type: 'covers',
    nombre: 'Covers',
    orden: 2,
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
    nombre: 'Landing Page',
    orden: 3,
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
    type: 'campaign',
    nombre: 'Campaña',
    orden: 4,
    defaultItems: [
      'Facebook Ads configurado',
      'TikTok Ads configurado',
      'Segmentación definida',
      'Presupuesto diario asignado'
    ]
  },
  {
    type: 'checkout',
    nombre: 'Checkout / Releaf',
    orden: 5,
    defaultItems: [
      'Ofertas de cantidad configuradas',
      'Descuento al cerrar ventana',
      'App de ventas configurada',
      'Flujo de pago probado'
    ]
  }
];

export interface LaunchStageItem {
  id: string;
  descripcion: string;
  completado: boolean;
  fechaCompletado?: string;
  costo?: number;
  notas?: string;
}

export interface LaunchStage {
  id: string;
  type: LaunchStageType;
  nombre: string;
  orden: number;
  items: LaunchStageItem[];
  deadline?: string;
  completado: boolean;
  ejecutor?: string;
}

export interface LaunchLogEntry {
  fecha: string;
  accion: string;
  detalle?: string;
}

export interface ProductLaunch {
  id: number;
  producto: string;
  analysisId: number;
  tienda: string;
  campaignName: string;
  adAccount: string;
  ejecutor: string;
  fechaInicio: string;
  fechaLanzamiento?: string;
  estado: LaunchStatus;
  stages: LaunchStage[];
  costoTotal: number;
  country: Country;
  stockVerificado: boolean;
  proveedorConfirmado: boolean;
  log: LaunchLogEntry[];
}

export interface TiendaSeguimiento {
  id: string;
  fechaVisualizacion: string;
  nombreProducto: string;
  nombreTienda: string;
  linkTienda?: string;
  fanPage: string;
  linkFanPage: string;
  linkAdLibraryFB: string;
  linkAdLibraryTikTok: string;
  comentario: string;
  foto?: string;
}
