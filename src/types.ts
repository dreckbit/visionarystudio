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
  
  // Computed & Metadata properties
  score: number;
  resultado: string;
  categoria: string;
  mensajeMarketplace: string;
  fechaCreacion?: string;
  fechaModificacion?: string;
}

export type PaisTienda = string;

export interface CalcParams {
  pais: PaisTienda;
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
