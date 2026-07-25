/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Analysis, StoreTrackingEntry, KeywordTrackingEntry, ProductLaunch, LAUNCH_STAGES } from './types';

const CHECKLIST_ITEM_DESCRIPTIONS = ['Voz en off grabada', 'Música seleccionada'];

const DB_NAME = 'AnalizadorProductos';
const DB_VERSION = 3;
const STORE_NAME = 'analysis';
const CONFIG_STORE = 'configuration';

export const DEVELOPERS_DEFAULT = ['Juan', 'María', 'Carlos', 'Pedro', 'Ana'];
export const AD_ACCOUNTS_DEFAULT = ['Ads Manager Principal', 'Cuenta Backup', 'Agencia Externa'];
export const STORES_DEFAULT = ['Tienda Propia', 'Amazon', 'Mercado Libre', 'Shopify', 'Linio'];
export const COLLECTIONS_DEFAULT = ['Hogar', 'Cuidado Personal', 'Accesorios', 'Tecnología', 'Deportes', 'Otro'];
export const ACTIONS_DEFAULT = ['TESTEAR', 'DESARROLLAR', 'ESCALAR', 'PAUSADO', 'SIN ACCIÓN'];
export const PLATFORMS_DEFAULT = ['Dropi', 'Mercado Libre', 'Shopify', 'Otra'];
export const OFFER_TYPES_DEFAULT = [
  'Clásico Irresistible (ticket medio-alto)',
  'Bundle "Lleva más, paga menos" (económicos)',
  'Urgencia + Regalo (nicho)',
  'Garantía de Hierro (desconfianza)'
];
export const FREIGHT_COSTS_DEFAULT = ['CO - 15500', 'MX - 180', 'EC - 7', 'ES - 5', 'CL - 6500', 'PE - 15'];
export const COUNTRIES_DEFAULT = ['Colombia', 'Mexico', 'Ecuador', 'España', 'Chile', 'Peru'];
export const ADMIN_COSTS_DEFAULT = ['CO - 2000', 'MX - 20', 'EC - 2', 'ES - 1', 'CL - 800', 'PE - 2'];
export const FULFILLMENT_COSTS_DEFAULT = ['CO - 4500', 'MX - 35', 'EC - 3', 'ES - 2', 'CL - 1500', 'PE - 3'];

export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      // Clean slate on version change (test data reset)
      Array.from(db.objectStoreNames).forEach(name => db.deleteObjectStore(name));

      const store = db.createObjectStore(STORE_NAME, {
        keyPath: 'id',
        autoIncrement: true,
      });
      store.createIndex('productName', 'productName', { unique: false });
      store.createIndex('date', 'date', { unique: false });
      store.createIndex('collection', 'collection', { unique: false });
      store.createIndex('score', 'score', { unique: false });

      db.createObjectStore(CONFIG_STORE, {
        keyPath: 'key',
      });
    };

    request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
    request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
  });
}

export function validateAnalysis(data: Partial<Analysis>): void {
  if (!data.productName || !data.productName.trim()) {
    throw new Error('El nombre del producto es obligatorio');
  }
  if (!data.date) {
    throw new Error('La fecha es obligatoria');
  }
}

export function sanitizeAnalysis(data: Partial<Analysis>): Analysis {
  const getBoolValue = (val: any): boolean | 'Si' | 'No' => {
    if (val === true || val === 'Si' || val === 'Sí') return 'Si';
    return 'No';
  };

  return {
    productName: data.productName || '',
    date: data.date || '',
    platform: data.platform || '',
    productLink: data.productLink || '',
    keywords: data.keywords || '',
    photo: data.photo || '',
    supplierPrice: Number(data.supplierPrice) || 0,
    suppliers: Array.isArray(data.suppliers) ? data.suppliers : [],
    suggestedPrice: Number(data.suggestedPrice) || 0,
    sellPrice: Number(data.sellPrice) || 0,
    competitorCount: data.competitorCount || 'Menos de 2',
    competitorPrice: Number(data.competitorPrice) || 0,
    catalogAvailable: getBoolValue(data.catalogAvailable),
    canImport: getBoolValue(data.canImport),
    aov: data.aov || 'Bajo',
    satisfiesNeed: getBoolValue(data.satisfiesNeed),
    needFulfilled: data.needFulfilled || '',
    wowEffect: getBoolValue(data.wowEffect),
    captivatingAd: getBoolValue(data.captivatingAd),
    highValuePerception: getBoolValue(data.highValuePerception),
    isBlackProduct: getBoolValue(data.isBlackProduct),
    store: data.store || '',
    videoLink: data.videoLink || '',
    sellingAngle: data.sellingAngle || '',
    campaignName: data.campaignName || '',
    testAction: data.testAction || '',
    collection: data.collection || '',
    campaignStatus: data.campaignStatus || 'APAGADO',
    developer: data.developer || '',
    notes: data.notes || '',
    devReferenceName: data.devReferenceName || '',
    devDescription: data.devDescription || '',
    devReviews: data.devReviews || '',
    devGraphicResources: data.devGraphicResources || '',
    devVideoResources: data.devVideoResources || '',
    offerType: data.offerType || '',
    offerDetails: data.offerDetails || '',
    referenceImages: Array.isArray(data.referenceImages) ? data.referenceImages : [],
    twoUnitOffer: data.twoUnitOffer && typeof data.twoUnitOffer === 'object'
      ? { sellingPrice: Number(data.twoUnitOffer.sellingPrice) || 0, profit: Number(data.twoUnitOffer.profit) || 0 }
      : undefined,
    threeUnitOffer: data.threeUnitOffer && typeof data.threeUnitOffer === 'object'
      ? { sellingPrice: Number(data.threeUnitOffer.sellingPrice) || 0, profit: Number(data.threeUnitOffer.profit) || 0 }
      : undefined,
    // Computed fields
    score: Number(data.score) || 0,
    result: data.result || '',
    category: data.category || '',
    marketplaceMessage: data.marketplaceMessage || '',
    // Metadata
    createdAt: data.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function saveAnalysis(data: Partial<Analysis>): Promise<number> {
  validateAnalysis(data);
  const clean = sanitizeAnalysis(data);
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);

    let request: IDBRequest;
    if (data.id && data.id > 0) {
      clean.id = Number(data.id);
      clean.createdAt = data.createdAt || new Date().toISOString();
      request = store.put(clean);
    } else {
      clean.createdAt = new Date().toISOString();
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

export async function getAll(): Promise<Analysis[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = (event) => {
      const items = ((event.target as IDBRequest).result || []) as Analysis[];
      items.sort((a, b) => {
        const dateA = new Date(a.createdAt || 0).getTime();
        const dateB = new Date(b.createdAt || 0).getTime();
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

export async function getById(id: number): Promise<Analysis | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(Number(id));

    request.onsuccess = (event) => resolve(((event.target as IDBRequest).result || null) as Analysis | null);
    request.onerror = (event) => reject(new Error('Error al leer: ' + (event.target as IDBRequest).error?.message));

    tx.oncomplete = () => db.close();
  });
}

export async function deleteAnalysis(id: number): Promise<boolean> {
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

export async function clearAll(): Promise<boolean> {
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

export async function countProducts(): Promise<number> {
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

export async function saveConfig(key: string, value: string[]): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readwrite');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.put({ key, value });
    request.onsuccess = () => resolve(true);
    request.onerror = (event) => reject(new Error('Error al guardar config: ' + (event.target as IDBRequest).error?.message));
    tx.oncomplete = () => db.close();
  });
}

export async function getConfig(key: string): Promise<string[] | null> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readonly');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.get(key);
    request.onsuccess = (event) => {
      const result = (event.target as IDBRequest).result;
      resolve(result ? result.value : null);
    };
    request.onerror = (event) => reject(new Error('Error al leer config: ' + (event.target as IDBRequest).error?.message));
    tx.oncomplete = () => db.close();
  });
}

export async function deleteConfig(key: string): Promise<boolean> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(CONFIG_STORE, 'readwrite');
    const store = tx.objectStore(CONFIG_STORE);
    const request = store.delete(key);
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

export async function getFreightCosts(): Promise<string[]> {
  return getStrList('freightCosts', FREIGHT_COSTS_DEFAULT);
}

export async function saveFreightCosts(lista: string[]): Promise<void> {
  await saveStrList('freightCosts', lista);
}

export async function getDestinationCountries(): Promise<string[]> {
  return getStrList('destinationCountries', COUNTRIES_DEFAULT);
}

export async function saveDestinationCountries(lista: string[]): Promise<void> {
  await saveStrList('destinationCountries', lista);
}

export async function getAdminCosts(): Promise<string[]> {
  return getStrList('adminCosts', ADMIN_COSTS_DEFAULT);
}

export async function saveAdminCosts(lista: string[]): Promise<void> {
  await saveStrList('adminCosts', lista);
}

export async function getFulfillmentCosts(): Promise<string[]> {
  return getStrList('fulfillmentCosts', FULFILLMENT_COSTS_DEFAULT);
}

export async function saveFulfillmentCosts(lista: string[]): Promise<void> {
  await saveStrList('fulfillmentCosts', lista);
}

export async function getOfferTypes(): Promise<string[]> {
  return getStrList('offerTypes', OFFER_TYPES_DEFAULT);
}

export async function saveOfferTypes(lista: string[]): Promise<void> {
  await saveStrList('offerTypes', lista);
}

export async function getStoreTracking(): Promise<StoreTrackingEntry[]> {
  const rawList = await getConfig('storeTracking');
  if (!rawList || !Array.isArray(rawList)) return [];
  return rawList.map(str => {
    try {
      return JSON.parse(str) as StoreTrackingEntry;
    } catch {
      return null;
    }
  }).filter((x): x is StoreTrackingEntry => x !== null);
}

export async function saveStoreTracking(lista: StoreTrackingEntry[]): Promise<void> {
  const stringified = lista.map(item => JSON.stringify(item));
  await saveConfig('storeTracking', stringified);
}

export async function getKeywordTracking(): Promise<KeywordTrackingEntry[]> {
  const rawList = await getConfig('keywordTracking');
  if (!rawList || !Array.isArray(rawList)) return [];
  return rawList.map(str => {
    try {
      return JSON.parse(str) as KeywordTrackingEntry;
    } catch {
      return null;
    }
  }).filter((x): x is KeywordTrackingEntry => x !== null);
}

export async function saveKeywordTracking(lista: KeywordTrackingEntry[]): Promise<void> {
  const stringified = lista.map(item => JSON.stringify(item));
  await saveConfig('keywordTracking', stringified);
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
      // Insert missing naming stage between mercado and assets for legacy launches
      if (data.stages && Array.isArray(data.stages)) {
        const hasNaming = data.stages.some((stage: any) => stage.type === 'naming');
        if (!hasNaming) {
          const mercadoIndex = data.stages.findIndex((stage: any) => stage.type === 'mercado');
          const insertIndex = mercadoIndex >= 0 ? mercadoIndex + 1 : 0;
          const namingStage = {
            id: `stage-naming-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: 'naming',
            name: 'Naming & Promesa',
            order: 1,
            items: [],
            completed: false
          };
          data.stages.splice(insertIndex, 0, namingStage);
        }
      }
      // Migrate stage order values to match current LAUNCH_STAGES definition
      if (data.stages && Array.isArray(data.stages)) {
        data.stages = data.stages.map((stage: any) => {
          const def = LAUNCH_STAGES.find(s => s.type === stage.type);
          if (def && stage.order !== def.order) {
            stage.order = def.order;
          }
          return stage;
        });
      }
      // Ensure aiResults always exists with the expected keys
      const aiResults = data.aiResults || {};
      data.aiResults = {
        naming: aiResults.naming,
        mercado: aiResults.mercado,
        assets: aiResults.assets || aiResults.videos,  // fallback for old data
        covers: aiResults.covers,
        landing: aiResults.landing
      };
      // Ensure log array exists (legacy data may lack it)
      if (!Array.isArray(data.log)) {
        data.log = [];
      }
      // Migrate legacy field names in items (escena→scene, guion→script, musica→music)
      if (data.stages && Array.isArray(data.stages)) {
        data.stages = data.stages.map((stage: any) => {
          if (stage.items && Array.isArray(stage.items)) {
            stage.items = stage.items.map((item: any) => {
              if ('escena' in item || 'guion' in item || 'musica' in item) {
                item.scene = item.scene ?? item.escena;
                item.script = item.script ?? item.guion;
                item.music = item.music ?? item.musica;
                delete item.escena;
                delete item.guion;
                delete item.musica;
              }
              // Initialize new asset fields if missing
              if (item.cost !== undefined && item.cost > 0) {
                item.costType = item.costType ?? 'cop';
                item.costLabel = item.costLabel ?? `${item.cost.toLocaleString('es-CO')} COP`;
              }
              // Migrate legacy default asset items to checklist
              if (stage.type === 'assets' && !item.itemType && CHECKLIST_ITEM_DESCRIPTIONS.includes(item.description)) {
                item.itemType = 'checklist';
              }
              return item;
            });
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

