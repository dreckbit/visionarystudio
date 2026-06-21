/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analisis, TiendaSeguimiento, KeywordSeguimiento, ProductLaunch, LAUNCH_STAGES } from './types';

const DB_NAME = 'AnalizadorProductos';
const DB_VERSION = 2;
const STORE_NAME = 'analisis';
const CONFIG_STORE = 'configuracion';

export const DEVELOPERS_DEFAULT = ['Juan', 'María', 'Carlos', 'Pedro', 'Ana'];
export const AD_ACCOUNTS_DEFAULT = ['Ads Manager Principal', 'Cuenta Backup', 'Agencia Externa'];
export const STORES_DEFAULT = ['Tienda Propia', 'Amazon', 'Mercado Libre', 'Shopify', 'Linio'];
export const COLLECTIONS_DEFAULT = ['Hogar', 'Cuidado Personal', 'Accesorios', 'Tecnología', 'Deportes', 'Otro'];
export const ACTIONS_DEFAULT = ['TESTEAR', 'DESARROLLAR', 'ESCALAR', 'PAUSADO', 'SIN ACCIÓN'];
export const PLATFORMS_DEFAULT = ['Dropi', 'Mercado Libre', 'Shopify', 'Otra'];
export const FLETES_DEFAULT = ['CO - 15500', 'MX - 180', 'EC - 7', 'ES - 5', 'CL - 6500', 'PE - 15'];
export const PAISES_DEFAULT = ['Colombia', 'Mexico', 'Ecuador', 'España', 'Chile', 'Peru'];
export const COSTOS_ADM_DEFAULT = ['CO - 2000', 'MX - 20', 'EC - 2', 'ES - 1', 'CL - 800', 'PE - 2'];
export const FULFILLMENTS_DEFAULT = ['CO - 4500', 'MX - 35', 'EC - 3', 'ES - 2', 'CL - 1500', 'PE - 3'];

export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        });
        store.createIndex('producto', 'producto', { unique: false });
        store.createIndex('fecha', 'fecha', { unique: false });
        store.createIndex('coleccion', 'coleccion', { unique: false });
        store.createIndex('score', 'score', { unique: false });
      }
      if (!db.objectStoreNames.contains(CONFIG_STORE)) {
        db.createObjectStore(CONFIG_STORE, {
          keyPath: 'clave',
        });
      }
    };

    request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
    request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
  });
}

export function validateAnalisis(data: Partial<Analisis>): void {
  if (!data.producto || !data.producto.trim()) {
    throw new Error('El nombre del producto es obligatorio');
  }
  if (!data.fecha) {
    throw new Error('La fecha es obligatoria');
  }
}

export function sanitizeAnalisis(data: Partial<Analisis>): Analisis {
  const getBoolValue = (val: any): boolean | 'Si' | 'No' => {
    if (val === true || val === 'Si' || val === 'Sí') return 'Si';
    return 'No';
  };

  return {
    producto: data.producto || '',
    fecha: data.fecha || '',
    plataforma: data.plataforma || '',
    enlaceProducto: data.enlaceProducto || '',
    palabrasClave: data.palabrasClave || '',
    foto: data.foto || '',
    precioProveedor: Number(data.precioProveedor) || 0,
    proveedores: Array.isArray(data.proveedores) ? data.proveedores : [],
    precioVentaSugerido: Number(data.precioVentaSugerido) || 0,
    precioVentaReal: Number(data.precioVentaReal) || 0,
    cantidadCompetidores: data.cantidadCompetidores || 'Menos de 2',
    precioCompetencia: Number(data.precioCompetencia) || 0,
    disponibleCatalogo: getBoolValue(data.disponibleCatalogo),
    puedeImportar: getBoolValue(data.puedeImportar),
    ticket: data.ticket || 'Bajo',
    supleNecesidad: getBoolValue(data.supleNecesidad),
    necesidadSuple: data.necesidadSuple || '',
    efectoWOW: getBoolValue(data.efectoWOW),
    anuncioCautivador: getBoolValue(data.anuncioCautivador),
    altaPercepcionValor: getBoolValue(data.altaPercepcionValor),
    esBlack: getBoolValue(data.esBlack),
    tienda: data.tienda || '',
    linkVideo: data.linkVideo || '',
    anguloVenta: data.anguloVenta || '',
    campanasCP: data.campanasCP || '',
    accionPT: data.accionPT || '',
    coleccion: data.coleccion || '',
    estadoCampana: data.estadoCampana || 'APAGADO',
    quienDesarrolla: data.quienDesarrolla || '',
    notas: data.notas || '',
    devNombreReferencia: data.devNombreReferencia || '',
    devDescripcionInput: data.devDescripcionInput || '',
    devReviewsInput: data.devReviewsInput || '',
    devRecursosGraficos: data.devRecursosGraficos || '',
    devRecursosVideo: data.devRecursosVideo || '',
    // Computed fields
    score: Number(data.score) || 0,
    resultado: data.resultado || '',
    categoria: data.categoria || '',
    mensajeMarketplace: data.mensajeMarketplace || '',
    // Metadata
    fechaCreacion: data.fechaCreacion || new Date().toISOString(),
    fechaModificacion: new Date().toISOString(),
  };
}

export async function guardarAnalisis(data: Partial<Analisis>): Promise<number> {
  validateAnalisis(data);
  const clean = sanitizeAnalisis(data);
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    let request: IDBRequest;
    if (data.id && data.id > 0) {
      clean.id = Number(data.id);
      clean.fechaCreacion = data.fechaCreacion || new Date().toISOString();
      request = store.put(clean);
    } else {
      clean.fechaCreacion = new Date().toISOString();
      request = store.add(clean);
    }

    request.onsuccess = (event) => {
      resolve((event.target as IDBRequest).result as number);
    };

    request.onerror = (event) => {
      reject(new Error('Error al guardar: ' + (event.target as IDBRequest).error?.message));
    };

    tx.oncomplete = () => db.close();
  });
}

export async function obtenerTodos(): Promise<Analisis[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
      const items = ((event.target as IDBRequest).result || []) as Analisis[];
      items.sort((a, b) => {
        const dateA = new Date(a.fechaCreacion || 0).getTime();
        const dateB = new Date(b.fechaCreacion || 0).getTime();
        return dateB - dateA; // newest first
      });
      resolve(items);
    };

    request.onerror = (event) => {
      reject(new Error('Error al leer: ' + (event.target as IDBRequest).error?.message));
    };

    tx.oncomplete = () => db.close();
  });
}

export async function obtenerPorId(id: number): Promise<Analisis | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(Number(id));

    request.onsuccess = (event) => resolve(((event.target as IDBRequest).result || null) as Analisis | null);
    request.onerror = (event) => reject(new Error('Error al leer: ' + (event.target as IDBRequest).error?.message));

    tx.oncomplete = () => db.close();
  });
}

export async function eliminarAnalisis(id: number): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(Number(id));

    request.onsuccess = () => resolve(true);
    request.onerror = (event) => reject(new Error('Error al eliminar: ' + (event.target as IDBRequest).error?.message));

    tx.oncomplete = () => db.close();
  });
}

export async function limpiarTodo(): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve(true);
    request.onerror = (event) => reject(new Error('Error al limpiar: ' + (event.target as IDBRequest).error?.message));

    tx.oncomplete = () => db.close();
  });
}

export async function contarProductos(): Promise<number> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.count();

    request.onsuccess = (event) => resolve((event.target as IDBRequest).result as number);
    request.onerror = (event) => reject(new Error('Error al contar: ' + (event.target as IDBRequest).error?.message));

    tx.oncomplete = () => db.close();
  });
}

/* ═══════════════════════════════════════════════════════
   CONFIGURACIÓN (key-value store)
   ═══════════════════════════════════════════════════════ */

export async function saveConfig(clave: string, valor: string[]): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readwrite');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.put({ clave, valor });
    request.onsuccess = () => resolve(true);
    request.onerror = (event) => reject(new Error('Error al guardar config: ' + (event.target as IDBRequest).error?.message));
    tx.oncomplete = () => db.close();
  });
}

export async function getConfig(clave: string): Promise<string[] | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readonly');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.get(clave);
    request.onsuccess = (event) => {
      const result = (event.target as IDBRequest).result;
      resolve(result ? result.valor : null);
    };
    request.onerror = (event) => reject(new Error('Error al leer config: ' + (event.target as IDBRequest).error?.message));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteConfig(clave: string): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readwrite');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.delete(clave);
    request.onsuccess = () => resolve(true);
    request.onerror = (event) => reject(new Error('Error al eliminar config: ' + (event.target as IDBRequest).error?.message));
    tx.oncomplete = () => db.close();
  });
}

async function getStrList(key: string, defaults: string[]): Promise<string[]> {
  let list = await getConfig(key);
  if (!list || !Array.isArray(list) || list.length === 0) {
    await saveConfig(key, defaults);
    return [...defaults];
  }
  return list;
}

async function saveStrList(key: string, list: string[]): Promise<void> {
  if (!Array.isArray(list) || list.length === 0) {
    throw new Error('La lista no puede estar vacía');
  }
  await saveConfig(key, list);
}

export async function getDevelopers(): Promise<string[]> {
  return getStrList('developers', DEVELOPERS_DEFAULT);
}

export async function saveDevelopers(lista: string[]): Promise<void> {
  await saveStrList('developers', lista);
}

export async function getAdAccounts(): Promise<string[]> {
  return getStrList('adAccounts', AD_ACCOUNTS_DEFAULT);
}

export async function saveAdAccounts(lista: string[]): Promise<void> {
  await saveStrList('adAccounts', lista);
}

export async function getStores(): Promise<string[]> {
  return getStrList('stores', STORES_DEFAULT);
}

export async function saveStores(lista: string[]): Promise<void> {
  await saveStrList('stores', lista);
}

export async function getCollections(): Promise<string[]> {
  return getStrList('collections', COLLECTIONS_DEFAULT);
}

export async function saveCollections(lista: string[]): Promise<void> {
  await saveStrList('collections', lista);
}

export async function getActions(): Promise<string[]> {
  return getStrList('actions', ACTIONS_DEFAULT);
}

export async function saveActions(lista: string[]): Promise<void> {
  await saveStrList('actions', lista);
}

export async function getPlatforms(): Promise<string[]> {
  return getStrList('platforms', PLATFORMS_DEFAULT);
}

export async function savePlatforms(lista: string[]): Promise<void> {
  await saveStrList('platforms', lista);
}

export async function getFletes(): Promise<string[]> {
  return getStrList('fletes', FLETES_DEFAULT);
}

export async function saveFletes(lista: string[]): Promise<void> {
  await saveStrList('fletes', lista);
}

export async function getPaisesDestino(): Promise<string[]> {
  return getStrList('paises_destino', PAISES_DEFAULT);
}

export async function savePaisesDestino(lista: string[]): Promise<void> {
  await saveStrList('paises_destino', lista);
}

export async function getCostosAdm(): Promise<string[]> {
  return getStrList('costos_adm', COSTOS_ADM_DEFAULT);
}

export async function saveCostosAdm(lista: string[]): Promise<void> {
  await saveStrList('costos_adm', lista);
}

export async function getFulfillments(): Promise<string[]> {
  return getStrList('fulfillments', FULFILLMENTS_DEFAULT);
}

export async function saveFulfillments(lista: string[]): Promise<void> {
  await saveStrList('fulfillments', lista);
}

export async function getSeguimientoTiendas(): Promise<TiendaSeguimiento[]> {
  const rawList = await getConfig('seguimiento_tiendas');
  if (!rawList || !Array.isArray(rawList)) return [];
  return rawList.map(str => {
    try {
      return JSON.parse(str) as TiendaSeguimiento;
    } catch {
      return null;
    }
  }).filter((x): x is TiendaSeguimiento => x !== null);
}

export async function saveSeguimientoTiendas(lista: TiendaSeguimiento[]): Promise<void> {
  const stringified = lista.map(item => JSON.stringify(item));
  await saveConfig('seguimiento_tiendas', stringified);
}

export async function getSeguimientoKeywords(): Promise<KeywordSeguimiento[]> {
  const rawList = await getConfig('seguimiento_keywords');
  if (!rawList || !Array.isArray(rawList)) return [];
  return rawList.map(str => {
    try {
      return JSON.parse(str) as KeywordSeguimiento;
    } catch {
      return null;
    }
  }).filter((x): x is KeywordSeguimiento => x !== null);
}

export async function saveSeguimientoKeywords(lista: KeywordSeguimiento[]): Promise<void> {
  const stringified = lista.map(item => JSON.stringify(item));
  await saveConfig('seguimiento_keywords', stringified);
}

/* ═══════════════════════════════════════════════════════
   PRODUCT LAUNCH
   ═══════════════════════════════════════════════════════ */

export async function getLaunches(): Promise<ProductLaunch[]> {
  const rawList = await getConfig('product_launches');
  if (!rawList || !Array.isArray(rawList)) return [];
  return rawList.map(str => {
    try {
      const data = JSON.parse(str);
      // Migrate legacy: rename adAccount → campaignName, add empty adAccount
      if ('adAccount' in data && !('campaignName' in data)) {
        data.campaignName = data.adAccount;
        data.adAccount = '';
      }
      // Migrate stage orden values to match current LAUNCH_STAGES definition
      if (data.stages && Array.isArray(data.stages)) {
        data.stages = data.stages.map((stage: any) => {
          const def = LAUNCH_STAGES.find(s => s.type === stage.type);
          if (def && stage.orden !== def.orden) {
            stage.orden = def.orden;
          }
          return stage;
        });
      }
      return data as ProductLaunch;
    } catch {
      return null;
    }
  }).filter((x): x is ProductLaunch => x !== null);
}

export async function saveLaunch(launch: ProductLaunch): Promise<void> {
  const launches = await getLaunches();
  const idx = launches.findIndex(l => l.id === launch.id);
  if (idx >= 0) {
    launches[idx] = launch;
  } else {
    launches.push(launch);
  }
  const stringified = launches.map(item => JSON.stringify(item));
  await saveConfig('product_launches', stringified);
}

export async function getLaunchByAnalysisId(analysisId: number): Promise<ProductLaunch | null> {
  const launches = await getLaunches();
  return launches.find(l => l.analysisId === analysisId) || null;
}

export async function deleteLaunch(id: number): Promise<void> {
  const launches = await getLaunches();
  const filtered = launches.filter(l => l.id !== id);
  const stringified = filtered.map(item => JSON.stringify(item));
  await saveConfig('product_launches', stringified);
}

export async function getNextLaunchId(): Promise<number> {
  const launches = await getLaunches();
  if (launches.length === 0) return 1;
  return Math.max(...launches.map(l => l.id)) + 1;
}

