/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  Plus,
  Trash2,
  Save,
  FileDown,
  FileUp,
  ChevronDown,
  ChevronUp,
  Coins,
  Eye,
  Edit,
  Sun,
  Moon,
  Settings,
  Layers,
  Video,
  Link as LinkIcon,
  Search,
  CheckCircle,
  HelpCircle,
  Download,
  AlertTriangle,
  Sparkles,
  Info,
  Calendar,
  DollarSign,
  Briefcase,
  X,
  PlusCircle,
  Tag,
  Copy,
  Loader2,
  Lightbulb,
  Store,
  ListTodo,
  ExternalLink,

  Rocket
} from 'lucide-react';

import { sanitizeUrl, sanitizeImageUrl } from './utils/sanitize';
import { fileToBase64, validateImageFile } from './utils/image';
import { Analysis, CalcParams, Country, KeywordTrackingEntry, StoreTrackingEntry, LAUNCH_STAGES } from './types';
import {
  saveAnalysis,
  getAll,
  getById,
  deleteAnalysis,
  clearAll,
  countProducts,
  getDevelopers,
  saveDevelopers,
  getAdAccounts,
  saveAdAccounts,
  getStores,
  saveStores,
  getCollections,
  saveCollections,
  getActions,
  saveActions,
  getPlatforms,
  savePlatforms,
  getFreightCosts,
  saveFreightCosts,
  getDestinationCountries,
  saveDestinationCountries,
  getAdminCosts,
  saveAdminCosts,
  getFulfillmentCosts,
  saveFulfillmentCosts,
  getOfferTypes,
  saveOfferTypes,
  getStoreTracking,
  saveStoreTracking,
  getKeywordTracking,
  saveKeywordTracking,
  getLaunches,
  saveLaunch,
  getLaunchByAnalysisId,
  getNextLaunchId
} from './db';

import ProductLaunchPanel from './components/ProductLaunch';
import CustomSelect from './components/CustomSelect';

import {
  evaluateProduct,
  getSuppliersArray,
  getSuppliersCount
} from './utils/scoring';

import {
  calcularPrecios,
  FREIGHT_BASE,
  CPA2_BY_COUNTRY,
  formatCurrency
} from './utils/calculator';

import { buildMasterPrompt } from './utils/promptBuilder';

import { createContainer } from '@/infrastructure/container';
import { AiGenerationPanel } from '@/presentation/ai/components/AiGenerationPanel';

const aiContainer = createContainer();

const ReferenceImagesSection: React.FC<{ images?: string[] }> = ({ images }) => (
  <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 space-y-1.5 text-left">
    <span className="text-zinc-500 dark:text-zinc-400 font-bold text-xs block">Imágenes de Referencia</span>
    {images && images.length > 0 ? (
      <div className="grid grid-cols-8 gap-2">
        {images.map((img, idx) => (
          <div key={idx} className="aspect-square rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden">
            <img src={sanitizeImageUrl(img)} alt={`Referencia ${idx + 1}`} className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
    ) : (
      <span className="text-xs text-zinc-800 dark:text-zinc-205 font-semibold">—</span>
    )}
  </div>
);

const ExpandableTextCard: React.FC<{
  label: string;
  text: string;
  isExpanded: boolean;
  onToggle: () => void;
  lineLimit?: number;
}> = ({ label, text, isExpanded, onToggle, lineLimit = 8 }) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [needsTruncation, setNeedsTruncation] = useState(false);

  useEffect(() => {
    if (textRef.current) {
      setNeedsTruncation(textRef.current.scrollHeight > textRef.current.clientHeight);
    }
  }, [text]);

  const hasContent = text && text !== '—' && text.trim() !== '';

  return (
    <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 space-y-1.5 text-left">
      <div className="flex justify-between items-center bg-transparent">
        <span className="text-zinc-500 dark:text-zinc-400 font-bold text-xs">{label}</span>
        {needsTruncation && (
          <button
            type="button"
            onClick={onToggle}
            className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline select-none cursor-pointer"
          >
            {isExpanded ? 'Ver menos' : 'Ver más'}
          </button>
        )}
      </div>
      <div
        ref={textRef}
        className="text-xs text-zinc-800 dark:text-zinc-205 font-semibold whitespace-pre-wrap leading-relaxed break-words text-left"
        style={isExpanded ? {} : {
          display: '-webkit-box',
          WebkitLineClamp: lineLimit,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}
      >
        {hasContent ? text : '—'}
      </div>
    </div>
  );
};

export default function App() {
  // Navigation tabs
  const [activeTab, setActiveTab] = useState<'analysis' | 'calculator' | 'products' | 'tracking' | 'launch'>('analysis');

  // Application theme
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  // State configurations
  const [productList, setProductList] = useState<Analysis[]>([]);
  const [totalProducts, setTotalProducts] = useState<number>(0);

  // Dynamic selector values
  const [developers, setDevelopers] = useState<string[]>([]);
  const [adAccounts, setAdAccounts] = useState<string[]>([]);
  const [stores, setStores] = useState<string[]>([]);
  const [collections, setCollections] = useState<string[]>([]);
  const [actions, setActions] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [freightCosts, setFreightCosts] = useState<string[]>([]);
  const [countries, setCountries] = useState<string[]>([]);
  const [adminCosts, setAdminCosts] = useState<string[]>([]);
  const [fulfillmentCostsList, setFulfillmentCostsList] = useState<string[]>([]);
  const [offerTypes, setOfferTypes] = useState<string[]>([]);

  // Store checking and keyword tracking states
  const [storeTrackingList, setStoreTrackingList] = useState<StoreTrackingEntry[]>([]);
  const [keywordTrackingList, setKeywordTrackingList] = useState<KeywordTrackingEntry[]>([]);
  const [newKeywordText, setNewKeywordText] = useState<string>('');
  const [editingStoreCheckId, setEditingStoreCheckId] = useState<string | null>(null);
  const [filterStoreSearch, setFilterStoreSearch] = useState<string>('');
  const [storeForm, setStoreForm] = useState<Partial<StoreTrackingEntry>>({
    productName: '',
    storeName: '',
    storeLink: '',
    fanPage: '',
    fanPageLink: '',
    fbAdLibraryLink: '',
    tiktokAdLibraryLink: '',
    comment: '',
    photo: '',
    viewedAt: new Date().toISOString().split('T')[0]
  });

  // active editing identifier
  const [editingId, setEditingId] = useState<number | null>(null);

  // Product launch (desarrollo)
  const [refreshLaunchesTrigger, setRefreshLaunchesTrigger] = useState<number>(0);
  const [showStartLaunch, setShowStartLaunch] = useState<Analysis | null>(null);
  const [startLaunchStock, setStartLaunchStock] = useState(false);
  const [startLaunchProveedor, setStartLaunchProveedor] = useState(false);

  // Raw interactive form inputs
  const [formState, setFormState] = useState<Partial<Analysis>>({
    productName: '',
    date: new Date().toISOString().split('T')[0],
    platform: 'Dropi',
    productLink: '',
    keywords: '',
    photo: '',
    supplierPrice: 0,
    suggestedPrice: 0,
    sellPrice: 0,
    competitorPrice: 0,
    competitorCount: 'Menos de 2',
    catalogAvailable: 'Si',
    canImport: 'Si',
    aov: 'Bajo',
    satisfiesNeed: 'Si',
    needFulfilled: '',
    wowEffect: 'Si',
    captivatingAd: 'No',
    highValuePerception: 'Si',
    isBlackProduct: 'No',
    store: '',
    videoLink: '',
    sellingAngle: '',
    campaignName: '',
    testAction: '',
    collection: '',
    campaignStatus: 'APAGADO',
    developer: '',
    notes: '',
    devReferenceName: '',
    devDescription: '',
    devReviews: '',
    devGraphicResources: '',
    devVideoResources: '',
    offerType: '',
    offerDetails: '',
    referenceImages: [],
  });

  const [isDevCardExpanded, setIsDevCardExpanded] = useState<boolean>(true);
  const [isCriticalRuleExpanded, setIsCriticalRuleExpanded] = useState<boolean>(false);
  const [isMarketplaceMessageExpanded, setIsMarketplaceMessageExpanded] = useState<boolean>(false);
  const [isCopyingPrompt, setIsCopyingPrompt] = useState<boolean>(false);

  const [suppliersInputStr, setSuppliersInputStr] = useState<string>('');

  // Breakdown visibility toggle
  const [breakdownVisible, setBreakdownVisible] = useState<boolean>(false);

  // Slide-out detail drawer state
  const [detailItem, setDetailItem] = useState<Analysis | null>(null);
  const [isDetailRefNameExpanded, setIsDetailRefNameExpanded] = useState<boolean>(false);
  const [isDetailDescExpanded, setIsDetailDescExpanded] = useState<boolean>(false);
  const [isDetailReviewsExpanded, setIsDetailReviewsExpanded] = useState<boolean>(false);
  const [isDetailRecursosGraficosExpanded, setIsDetailRecursosGraficosExpanded] = useState<boolean>(false);
  const [isDetailRecursosVideoExpanded, setIsDetailRecursosVideoExpanded] = useState<boolean>(false);
  const [isDetailOfferTypeExpanded, setIsDetailOfferTypeExpanded] = useState<boolean>(false);
  const [isDetailOfferDetailsExpanded, setIsDetailOfferDetailsExpanded] = useState<boolean>(false);
  const [expandedLongText, setExpandedLongText] = useState<Record<string, boolean>>({});

  const toggleLongText = (key: string) => setExpandedLongText(prev => ({ ...prev, [key]: !prev[key] }));

  const openDetailItem = (product: Analysis) => {
    setIsDetailRefNameExpanded(false);
    setIsDetailDescExpanded(false);
    setIsDetailReviewsExpanded(false);
    setIsDetailRecursosGraficosExpanded(false);
    setIsDetailRecursosVideoExpanded(false);
    setIsDetailOfferTypeExpanded(false);
    setIsDetailOfferDetailsExpanded(false);
    setExpandedLongText({});
    setDetailItem(product);
  };

  // Manage config modal states
  const [activeConfigKey, setActiveConfigKey] = useState<'developers' | 'adAccounts' | 'stores' | 'collections' | 'actions' | 'platforms' | 'freightCosts' | 'destinationCountries' | 'adminCosts' | 'fulfillmentCosts' | 'offerTypes' | null>(null);
  const [newConfigItem, setNewConfigItem] = useState<string>('');
  const [newFleteCountry, setNewFleteCountry] = useState<string>('');
  const [newFleteValue, setNewFleteValue] = useState<string>('');

  // General alert dialog states
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    title: string;
    message: string;
    action: () => void | Promise<void>;
  } | null>(null);

  // Toast notifier states
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // History filtering and sorting states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterCollection, setFilterCollection] = useState<string>('');
  const [filterVerdict, setFilterVerdict] = useState<string>('');

  // Dynamic Calculator Input States
  const [calcParams, setCalcParams] = useState<CalcParams>({
    country: localStorage.getItem('selectedCountry') || 'Colombia',
    supplierPrice: 0,
    baseFreight: null,
    costAdm: 0,
    fulfillmentCost: 0,
    profitPct: 15,
    effectivenessPct: 75,
    pctCPA: 20,
    cancellationPct: 10,
    taxPct: 0,
    cpa2: null
  });

  // Init loads
  useEffect(() => {
    // Sync theme
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme as 'light' | 'dark');
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Load from DB
    refreshAllData();
  }, []);

  const refreshAllData = async () => {
    try {
      const items = await getAll();
      setProductList(items);

      const count = await countProducts();
      setTotalProducts(count);

      // Lists
      const devs = await getDevelopers();
      setDevelopers(devs);

      const adAccs = await getAdAccounts();
      setAdAccounts(adAccs);

      const sts = await getStores();
      setStores(sts);

      const cols = await getCollections();
      setCollections(cols);

      const acts = await getActions();
      setActions(acts);

      const plats = await getPlatforms();
      setPlatforms(plats);

      const flts = await getFreightCosts();
      setFreightCosts(flts);

      const pss = await getDestinationCountries();
      setCountries(pss);

      const c_adm = await getAdminCosts();
      setAdminCosts(c_adm);

      const fffs = await getFulfillmentCosts();
      setFulfillmentCostsList(fffs);

      const offers = await getOfferTypes();
      setOfferTypes(offers);

      const stores_check = await getStoreTracking();
      setStoreTrackingList(stores_check);

      const kws_check = await getKeywordTracking();
      setKeywordTrackingList(kws_check);
    } catch (err) {
      console.error('Initial DB Load error: ', err);
    }
  };

  const showToastMsg = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    if (next === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', next);
  };

  // Real-time calculated evaluation results
  const scoreResult = evaluateProduct(formState, suppliersInputStr);

  // Sync pricing updates on proveedor change to calculator suggestions
  useEffect(() => {
    const pProv = Number(formState.supplierPrice) || 0;
    if (pProv > 0 && calcParams.supplierPrice !== pProv) {
      setCalcParams(prev => ({ ...prev, supplierPrice: pProv }));
    }
  }, [formState.supplierPrice]);

  // Execute calculator with current params
  const currentCalcResult = calcularPrecios(calcParams);

  // Track calculated suggests inside formula bounds
  useEffect(() => {
    if (currentCalcResult.suggestedPrice > 0 && formState.suggestedPrice !== currentCalcResult.suggestedPrice) {
      setFormState(prev => ({ ...prev, suggestedPrice: currentCalcResult.suggestedPrice }));
    }
  }, [currentCalcResult.suggestedPrice]);

  // Helper to extract value by country code or name from configured string lists
  const getValueForCountry = (country: string, list: string[]): number | null => {
    const searchUpper = country.toUpperCase();
    const searchShort = country.substring(0, 2).toUpperCase();
    
    const foundStr = list.find(item => {
      const parts = item.split(' - ');
      if (parts.length < 2) return false;
      const key = parts[0].trim().toUpperCase();
      return key === searchUpper || key === searchShort;
    });
    
    if (foundStr) {
      const val = Number(foundStr.split(' - ')[1]);
      return isNaN(val) ? null : val;
    }
    return null;
  };

  // Update Country constants in Calculator automatically
  const handleCountryChange = (country: Country) => {
    const baseFreightVal = getValueForCountry(country, freightCosts) ?? FREIGHT_BASE[country] ?? null;
    const costAdmVal = getValueForCountry(country, adminCosts) ?? 0;
    const fulfillmentCostVal = getValueForCountry(country, fulfillmentCostsList) ?? 0;

    setCalcParams(prev => ({
      ...prev,
      country,
      baseFreight: baseFreightVal,
      costAdm: costAdmVal,
      fulfillmentCost: fulfillmentCostVal,
      cpa2: CPA2_BY_COUNTRY[country] || null
    }));

    localStorage.setItem('selectedCountry', country);
  };

  // Image base64 loading handlers
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setFormState(prev => ({ ...prev, photo: event.target?.result as string }));
          showToastMsg('Imagen de producto cargada correctamente');
        }
      };
      reader.readAsDataURL(files[0]);
    }
  };

  const handleReferenceImagesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      e.target.value = '';
      return;
    }

    const current = formState.referenceImages || [];
    const remainingSlots = 4 - current.length;

    if (remainingSlots <= 0) {
      showToastMsg('Máximo 4 imágenes de referencia permitidas', 'error');
      e.target.value = '';
      return;
    }

    const filesToProcess: File[] = [];
    for (let i = 0; i < Math.min(files.length, remainingSlots); i++) {
      filesToProcess.push(files[i]);
    }
    const results: string[] = [];
    const errors: string[] = [];

    for (const file of filesToProcess) {
      const validationError = validateImageFile(file, 2);
      if (validationError) {
        errors.push(validationError);
        continue;
      }
      try {
        const base64 = await fileToBase64(file);
        results.push(base64);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Error desconocido';
        errors.push(`Error al procesar "${file.name}": ${message}`);
      }
    }

    if (results.length > 0) {
      setFormState(prev => ({
        ...prev,
        referenceImages: [...(prev.referenceImages || []), ...results]
      }));
      showToastMsg(`${results.length} imagen(es) de referencia agregada(s)`);
    }

    if (errors.length > 0) {
      showToastMsg(errors.join('. '), 'error');
    }

    e.target.value = '';
  };

  const removeReferenceImage = (index: number) => {
    setFormState(prev => ({
      ...prev,
      referenceImages: (prev.referenceImages || []).filter((_, i) => i !== index)
    }));
  };

  // DB Handlers
  const handleNewForm = (silent: boolean = false) => {
    setEditingId(null);
    setSuppliersInputStr('');
    setFormState({
      productName: '',
      date: new Date().toISOString().split('T')[0],
      platform: platforms[0] || 'Dropi',
      productLink: '',
      keywords: '',
      photo: '',
      supplierPrice: 0,
      suggestedPrice: 0,
      sellPrice: 0,
      competitorPrice: 0,
      competitorCount: 'Menos de 2',
      catalogAvailable: 'Si',
      canImport: 'Si',
      aov: 'Bajo',
      satisfiesNeed: 'Si',
      needFulfilled: '',
      wowEffect: 'Si',
      captivatingAd: 'No',
      highValuePerception: 'Si',
      isBlackProduct: 'No',
      store: stores[0] || '',
      videoLink: '',
      sellingAngle: '',
      campaignName: '',
      testAction: actions[0] || '',
      collection: collections[0] || '',
      campaignStatus: 'APAGADO',
      developer: developers[0] || '',
      notes: '',
      devReferenceName: '',
      devDescription: '',
      devReviews: '',
      devGraphicResources: '',
      devVideoResources: '',
      offerType: '',
      offerDetails: '',
      referenceImages: [],
    });
    if (!silent) showToastMsg('Formulario restablecido para un nuevo análisis');
  };

  const handleCopyDevInfo = async () => {
    setIsCopyingPrompt(true);
    showToastMsg('Cargando prompt maestro...');
    try {
      const text = await buildMasterPrompt(formState, {
        price2x: currentCalcResult.twoUnitOffer.sellingPrice,
        price3x: currentCalcResult.threeUnitOffer.sellingPrice
      });
      await navigator.clipboard.writeText(text);
      showToastMsg('Prompt maestro con datos del producto copiado al portapapeles 🚀');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al cargar el prompt maestro', 'error');
    } finally {
      setIsCopyingPrompt(false);
    }
  };

  const handleCopyDetailItemDevInfo = async (item: Analysis) => {
    setIsCopyingPrompt(true);
    showToastMsg('Cargando prompt maestro...');
    try {
      const text = await buildMasterPrompt(item);
      await navigator.clipboard.writeText(text);
      showToastMsg('Prompt maestro con datos del producto copiado al portapapeles 🚀');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al cargar el prompt maestro', 'error');
    } finally {
      setIsCopyingPrompt(false);
    }
  };

  const handleSaveProduct = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formState.productName || !formState.productName.trim()) {
      showToastMsg('El nombre del producto es obligatorio', 'error');
      return;
    }

    const firstMissing = [
      { valid: getSuppliersArray(suppliersInputStr).length > 0, label: 'Proveedores' },
      { valid: !!formState.productLink?.trim(), label: 'Enlace del Producto' },
      { valid: !!formState.keywords?.trim(), label: 'Palabras Clave' },
      { valid: Number(formState.supplierPrice) > 0, label: 'Precio Proveedor' },
      { valid: Number(formState.sellPrice) > 0, label: 'Precio de Venta Real' },
      { valid: !!formState.needFulfilled?.trim(), label: '¿Qué necesidad suple?' },
      { valid: !!formState.videoLink?.trim(), label: 'Enlace del Anuncio' },
      { valid: !!formState.developer?.trim(), label: 'Quién lo desarrolla' },
      { valid: !!formState.sellingAngle?.trim(), label: 'Ángulo de Venta Principal' },
      { valid: !!formState.campaignName?.trim(), label: 'Nombre de la Campaña' },
    ].find(f => !f.valid);

    if (firstMissing) {
      showToastMsg(`Completá: ${firstMissing.label}`, 'error');
      return;
    }

    try {
      const parsedData: Partial<Analysis> = {
        ...formState,
        suppliers: getSuppliersArray(suppliersInputStr),
        score: scoreResult.scoreFinal,
        result: scoreResult.result,
        category: scoreResult.category,
        marketplaceMessage: scoreResult.marketMessage
      };

      if (editingId) {
        parsedData.id = editingId;
      }

      const savedId = await saveAnalysis(parsedData);
      if (editingId) {
        showToastMsg('Análisis actualizado exitosamente', 'success');
        handleNewForm(true);
        setEditingId(null);
        setDetailItem(null);
        setActiveTab('products');
      } else {
        showToastMsg('Análisis guardado exitosamente', 'success');
        handleNewForm(true);
      }
      refreshAllData();
    } catch (err: any) {
      showToastMsg(err.message || 'Error al guardar el producto', 'error');
    }
  };

  const handleDeleteProduct = () => {
    if (!editingId) return;
    setConfirmDialog({
      show: true,
      title: 'Eliminar Producto',
      message: `¿Estás seguro de que deseas eliminar permanentemente el producto "${formState.productName}"? Esta operación es irreversible.`,
      action: async () => {
        try {
          await deleteAnalysis(editingId);
          handleNewForm();
          showToastMsg('Producto eliminado');
          refreshAllData();
        } catch (err: any) {
          showToastMsg(err.message || 'Error al eliminar', 'error');
        }
      }
    });
  };

  const handleStartLaunch = async () => {
    if (!showStartLaunch) return;
    try {
      const existingLaunch = await getLaunchByAnalysisId(showStartLaunch.id || 0);
      if (existingLaunch) {
        showToastMsg('Este producto ya está en desarrollo', 'error');
        setShowStartLaunch(null);
        return;
      }

      const newId = await getNextLaunchId();
      const now = new Date().toISOString();
      const launch = {
        id: newId,
        productName: showStartLaunch.productName,
        analysisId: showStartLaunch.id || 0,
        store: showStartLaunch.store || '',
        campaignName: showStartLaunch.campaignName || '',
        adAccount: '',
        assignee: showStartLaunch.developer || '',
        startDate: now,
        status: 'en_desarrollo' as const,
        stages: LAUNCH_STAGES.map(stageDef => ({
          id: `stage-${stageDef.type}`,
          type: stageDef.type,
          name: stageDef.name,
          order: stageDef.order,
          items: stageDef.defaultItems.map((item, i) => ({
            id: `item-${stageDef.type}-${i}`,
            description: item,
            completed: false
          })),
          completed: false,
          assignee: stageDef.order === 0 ? (showStartLaunch.developer || '') : undefined
        })),
        totalCost: 0,
        country: showStartLaunch.country || 'Colombia',
        stockVerified: startLaunchStock,
        supplierConfirmed: startLaunchProveedor,
        log: [{
          date: now,
          action: 'Producto enviado a desarrollo',
          detail: `Desde análisis "${showStartLaunch.productName}"`
        }]
      };

      await saveLaunch(launch);
      showToastMsg(`"${showStartLaunch.productName}" enviado a desarrollo 🚀`);
      setShowStartLaunch(null);
      setDetailItem(null);
      setStartLaunchStock(false);
      setStartLaunchProveedor(false);
      setRefreshLaunchesTrigger(prev => prev + 1);
      setActiveTab('launch');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al iniciar desarrollo', 'error');
    }
  };

  const triggerSearchEdit = async (id: number) => {
    try {
      const data = await getById(id);
      if (data) {
        setEditingId(data.id || null);
        setFormState(data);
        setSuppliersInputStr(Array.isArray(data.suppliers) ? data.suppliers.join(', ') : '');
        setActiveTab('analysis');
        showToastMsg(`Cargado: ${data.productName}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      showToastMsg('Error al cargar el análisis', 'error');
    }
  };

  // Config lists updates
  const handleAddConfigItem = async () => {
    const isDualField = activeConfigKey === 'freightCosts' || activeConfigKey === 'adminCosts' || activeConfigKey === 'fulfillmentCosts';
    if (!isDualField && !newConfigItem.trim()) return;
    if (!activeConfigKey) return;
    
    try {
      let updated: string[] = [];

      if (isDualField) {
        const country = newFleteCountry.trim().toUpperCase();
        const valueNum = Number(newFleteValue);
        if (!country || isNaN(valueNum) || valueNum < 0) {
          showToastMsg('Ingresa un país/código y un valor de costo válido', 'error');
          return;
        }
        const itemStr = `${country} - ${valueNum}`;

        if (activeConfigKey === 'freightCosts') {
          if (freightCosts.includes(itemStr)) { showToastMsg('Este flete ya existe', 'error'); return; }
          updated = [...freightCosts, itemStr].sort();
          await saveFreightCosts(updated);
          setFreightCosts(updated);
        } else if (activeConfigKey === 'adminCosts') {
          if (adminCosts.includes(itemStr)) { showToastMsg('Este costo administrativo ya existe', 'error'); return; }
          updated = [...adminCosts, itemStr].sort();
          await saveAdminCosts(updated);
          setAdminCosts(updated);
        } else if (activeConfigKey === 'fulfillmentCosts') {
          if (fulfillmentCostsList.includes(itemStr)) { showToastMsg('Este costo de fulfillment ya existe', 'error'); return; }
          updated = [...fulfillmentCostsList, itemStr].sort();
          await saveFulfillmentCosts(updated);
          setFulfillmentCostsList(updated);
        }
        setNewFleteCountry('');
        setNewFleteValue('');
      } else {
        const trimmed = newConfigItem.trim();
        if (activeConfigKey === 'developers') {
          if (developers.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = [...developers, trimmed].sort();
          await saveDevelopers(updated);
          setDevelopers(updated);
        } else if (activeConfigKey === 'stores') {
          if (stores.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = [...stores, trimmed].sort();
          await saveStores(updated);
          setStores(updated);
        } else if (activeConfigKey === 'collections') {
          if (collections.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = [...collections, trimmed].sort();
          await saveCollections(updated);
          setCollections(updated);
        } else if (activeConfigKey === 'actions') {
          if (actions.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = [...actions, trimmed].sort();
          await saveActions(updated);
          setActions(updated);
        } else if (activeConfigKey === 'platforms') {
          if (platforms.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = [...platforms, trimmed].sort();
          await savePlatforms(updated);
          setPlatforms(updated);
        } else if (activeConfigKey === 'destinationCountries') {
          if (countries.includes(trimmed)) { showToastMsg('Este país ya existe', 'error'); return; }
          updated = [...countries, trimmed].sort();
          await saveDestinationCountries(updated);
          setCountries(updated);
        } else if (activeConfigKey === 'offerTypes') {
          if (offerTypes.includes(trimmed)) { showToastMsg('Este tipo de oferta ya existe', 'error'); return; }
          updated = [...offerTypes, trimmed].sort();
          await saveOfferTypes(updated);
          setOfferTypes(updated);
        }
        setNewConfigItem('');
      }

      showToastMsg('Elemento agregado');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al agregar', 'error');
    }
  };

  const handleDeleteConfigItem = async (val: string) => {
    if (!activeConfigKey) return;

    try {
      let updated: string[] = [];

      if (activeConfigKey === 'freightCosts') {
        if (freightCosts.length <= 1) { showToastMsg('Se requiere al menos un flete disponible', 'error'); return; }
        updated = freightCosts.filter(d => d !== val);
        await saveFreightCosts(updated);
        setFreightCosts(updated);
      } else if (activeConfigKey === 'adminCosts') {
        if (adminCosts.length <= 1) { showToastMsg('Se requiere al menos un costo disponible', 'error'); return; }
        updated = adminCosts.filter(d => d !== val);
        await saveAdminCosts(updated);
        setAdminCosts(updated);
      } else if (activeConfigKey === 'fulfillmentCosts') {
        if (fulfillmentCostsList.length <= 1) { showToastMsg('Se requiere al menos un costo disponible', 'error'); return; }
        updated = fulfillmentCostsList.filter(d => d !== val);
        await saveFulfillmentCosts(updated);
        setFulfillmentCostsList(updated);
      } else if (activeConfigKey === 'destinationCountries') {
        if (countries.length <= 1) { showToastMsg('Se requiere al menos un país disponible', 'error'); return; }
        updated = countries.filter(d => d !== val);
        await saveDestinationCountries(updated);
        setCountries(updated);
      } else if (activeConfigKey === 'developers') {
        if (developers.length <= 1) { showToastMsg('Se requiere al menos un elemento disponible', 'error'); return; }
        updated = developers.filter(d => d !== val);
        await saveDevelopers(updated);
        setDevelopers(updated);
      } else if (activeConfigKey === 'adAccounts') {
        if (adAccounts.length <= 1) { showToastMsg('Se requiere al menos una cuenta disponible', 'error'); return; }
        updated = adAccounts.filter(d => d !== val);
        await saveAdAccounts(updated);
        setAdAccounts(updated);
      } else if (activeConfigKey === 'stores') {
        if (stores.length <= 1) { showToastMsg('Se requiere al menos un elemento disponible', 'error'); return; }
        updated = stores.filter(d => d !== val);
        await saveStores(updated);
        setStores(updated);
      } else if (activeConfigKey === 'collections') {
        if (collections.length <= 1) { showToastMsg('Se requiere al menos un elemento disponible', 'error'); return; }
        updated = collections.filter(d => d !== val);
        await saveCollections(updated);
        setCollections(updated);
      } else if (activeConfigKey === 'actions') {
        if (actions.length <= 1) { showToastMsg('Se requiere al menos un elemento disponible', 'error'); return; }
        updated = actions.filter(d => d !== val);
        await saveActions(updated);
        setActions(updated);
      } else if (activeConfigKey === 'platforms') {
        if (platforms.length <= 1) { showToastMsg('Se requiere al menos un elemento disponible', 'error'); return; }
        updated = platforms.filter(d => d !== val);
        await savePlatforms(updated);
        setPlatforms(updated);
      } else if (activeConfigKey === 'offerTypes') {
        if (offerTypes.length <= 1) { showToastMsg('Se requiere al menos un tipo de oferta disponible', 'error'); return; }
        updated = offerTypes.filter(d => d !== val);
        await saveOfferTypes(updated);
        setOfferTypes(updated);
      }

      showToastMsg('Elemento eliminado');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al eliminar', 'error');
    }
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      try {
        const text = await files[0].text();
        const parsed = JSON.parse(text);
        const listToImport = Array.isArray(parsed) ? parsed : [parsed];
        
        let successCount = 0;
        for (const raw of listToImport) {
          if (raw.productName) {
            delete raw.id; // clear stored index
            await saveAnalysis(raw);
            successCount++;
          }
        }
        
        showToastMsg(`${successCount} producto(s) importado(s) correctamente`);
        refreshAllData();
      } catch (err: any) {
        showToastMsg('Error en formato de archivo de importación: ' + err.message, 'error');
      }
      e.target.value = '';
    }
  };

  const handleExportAllJSON = () => {
    if (productList.length === 0) {
      showToastMsg('No hay productos para exportar', 'error');
      return;
    }
    const blob = new Blob([JSON.stringify(productList, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis-todos-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToastMsg('Exportación completada');
  };

  const handleExportSingleJSON = (item: Analysis) => {
    const blob = new Blob([JSON.stringify(item, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analisis-${item.productName.slice(0, 20).replace(/[^a-zA-Z0-9]/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearDatabase = () => {
    setConfirmDialog({
      show: true,
      title: 'Limpiar base de datos',
      message: '¿Estás seguro de que deseas eliminar TODOS los análisis guardados? Esta acción es definitiva y vaciará permanentemente tu historial.',
      action: async () => {
        try {
          await clearAll();
          handleNewForm();
          showToastMsg('Base de datos vaciada por completo');
          refreshAllData();
        } catch (err: any) {
          showToastMsg(err.message, 'error');
        }
      }
    });
  };

  // =========================================================================
  // HANDLERS FOR SEGUIMIENTO DE TIENDAS
  // =========================================================================
  
  // Keyword Daily Checklist
  const handleAddKeyword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const txt = newKeywordText.trim();
    if (!txt) return;
    
    const newKw: KeywordTrackingEntry = {
      id: Date.now().toString(),
      text: txt,
      used: false
    };
    
    const updated = [...keywordTrackingList, newKw];
    setKeywordTrackingList(updated);
    setNewKeywordText('');
    await saveKeywordTracking(updated);
    showToastMsg('Palabra clave de búsqueda agregada');
  };

  const handleToggleKeyword = async (id: string) => {
    const updated = keywordTrackingList.map(kw => {
      if (kw.id === id) {
        return { ...kw, used: !kw.used };
      }
      return kw;
    });
    setKeywordTrackingList(updated);
    await saveKeywordTracking(updated);
  };

  const handleDeleteKeyword = async (id: string) => {
    const updated = keywordTrackingList.filter(kw => kw.id !== id);
    setKeywordTrackingList(updated);
    await saveKeywordTracking(updated);
    showToastMsg('Palabra clave eliminada');
  };

  const handleResetKeywordsToday = async () => {
    const updated = keywordTrackingList.map(kw => ({ ...kw, used: false }));
    setKeywordTrackingList(updated);
    await saveKeywordTracking(updated);
    showToastMsg('Checklist diaria restablecida (todas desactivadas)');
  };

  // Competitor Store Tracking CRUD
  const handleSaveStoreCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!storeForm.productName?.trim() && !storeForm.storeName?.trim()) {
      showToastMsg('Ingresa al menos el nombre del producto o de la tienda', 'error');
      return;
    }
    
    try {
      let updated: StoreTrackingEntry[];
      const isEditing = !!editingStoreCheckId;
      
      if (isEditing) {
        updated = storeTrackingList.map(item => {
          if (item.id === editingStoreCheckId) {
            return {
              ...item,
              viewedAt: storeForm.viewedAt || new Date().toISOString().split('T')[0],
              productName: (storeForm.productName || '').trim(),
              storeName: (storeForm.storeName || '').trim(),
              storeLink: (storeForm.storeLink || '').trim(),
              fanPage: (storeForm.fanPage || '').trim(),
              fanPageLink: (storeForm.fanPageLink || '').trim(),
              fbAdLibraryLink: (storeForm.fbAdLibraryLink || '').trim(),
              tiktokAdLibraryLink: (storeForm.tiktokAdLibraryLink || '').trim(),
              comment: (storeForm.comment || '').trim(),
              photo: storeForm.photo || ''
            };
          }
          return item;
        });
        showToastMsg('Registro de tienda actualizado');
      } else {
        const newItem: StoreTrackingEntry = {
          id: Date.now().toString(),
          viewedAt: storeForm.viewedAt || new Date().toISOString().split('T')[0],
          productName: (storeForm.productName || '').trim(),
          storeName: (storeForm.storeName || '').trim(),
          storeLink: (storeForm.storeLink || '').trim(),
          fanPage: (storeForm.fanPage || '').trim(),
          fanPageLink: (storeForm.fanPageLink || '').trim(),
          fbAdLibraryLink: (storeForm.fbAdLibraryLink || '').trim(),
          tiktokAdLibraryLink: (storeForm.tiktokAdLibraryLink || '').trim(),
          comment: (storeForm.comment || '').trim(),
          photo: storeForm.photo || ''
        };
        updated = [newItem, ...storeTrackingList];
        showToastMsg('Nueva tienda agregada al seguimiento');
      }
      
      setStoreTrackingList(updated);
      await saveStoreTracking(updated);
      handleCancelStoreCheckEdit();
    } catch (err: any) {
      showToastMsg('Error al guardar store: ' + err.message, 'error');
    }
  };

  const handleEditStoreCheck = (item: StoreTrackingEntry) => {
    setEditingStoreCheckId(item.id);
    setStoreForm({
      productName: item.productName,
      storeName: item.storeName,
      storeLink: item.storeLink || '',
      fanPage: item.fanPage,
      fanPageLink: item.fanPageLink,
      fbAdLibraryLink: item.fbAdLibraryLink,
      tiktokAdLibraryLink: item.tiktokAdLibraryLink,
      comment: item.comment,
      photo: item.photo || '',
      viewedAt: item.viewedAt
    });
    const element = document.getElementById('form-seguimiento-tiendas');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleDeleteStoreCheck = async (id: string) => {
    setConfirmDialog({
      show: true,
      title: 'Eliminar seguimiento',
      message: '¿Estás seguro de que deseas eliminar este registro de tienda?',
      action: async () => {
        const updated = storeTrackingList.filter(item => item.id !== id);
        setStoreTrackingList(updated);
        await saveStoreTracking(updated);
        showToastMsg('Tienda eliminada del seguimiento');
        if (editingStoreCheckId === id) {
          handleCancelStoreCheckEdit();
        }
      }
    });
  };

  const handleCancelStoreCheckEdit = () => {
    setEditingStoreCheckId(null);
    setStoreForm({
      productName: '',
      storeName: '',
      storeLink: '',
      fanPage: '',
      fanPageLink: '',
      fbAdLibraryLink: '',
      tiktokAdLibraryLink: '',
      comment: '',
      photo: '',
      viewedAt: new Date().toISOString().split('T')[0]
    });
  };

  const handleStoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (file.size > 2 * 1024 * 1024) {
      showToastMsg('La imagen no puede superar los 2MB', 'error');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      setStoreForm(prev => ({ ...prev, photo: event.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  // Color mappings
  const getCategoryTheme = (category: string) => {
    if (category === 'Testeo fijo') {
      return {
        bg: 'bg-emerald-50 dark:bg-emerald-950/25',
        border: 'border-emerald-200 dark:border-emerald-800',
        text: 'text-emerald-700 dark:text-emerald-400',
        accentHex: 'rgba(16, 185, 129, 1)',
        badge: 'bg-emerald-500 text-white'
      };
    }
    if (category === 'Alta posibilidad de testeo') {
      return {
        bg: 'bg-amber-50 dark:bg-amber-950/25',
        border: 'border-amber-200 dark:border-amber-800',
        text: 'text-amber-700 dark:text-amber-400',
        accentHex: 'rgba(245, 158, 11, 1)',
        badge: 'bg-amber-500 text-white'
      };
    }
    return {
      bg: 'bg-rose-50 dark:bg-rose-950/25',
      border: 'border-rose-200 dark:border-rose-800',
      text: 'text-rose-700 dark:text-rose-400',
      accentHex: 'rgba(239, 68, 68, 1)',
      badge: 'bg-rose-500 text-white'
    };
  };

  const catColors = getCategoryTheme(scoreResult.category);

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      
      {/* ── HEADER NAVIGATION (GEOMETRIC BALANCE STYLE) ── */}
      <nav className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6 shrink-0 sticky top-0 z-40">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="font-extrabold text-base tracking-tight uppercase">
              Visionary<span className="text-indigo-600">Studio</span>
            </span>
          </div>
          
          <div className="h-6 w-[1px] bg-zinc-200 dark:bg-zinc-850 hidden sm:block"></div>
          
          <div className="flex gap-5 text-[11px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
            <button
              onClick={() => setActiveTab('analysis')}
              className={`py-5 transition cursor-pointer relative ${
                activeTab === 'analysis'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Análisis
            </button>
            <button
              onClick={() => setActiveTab('calculator')}
              className={`py-5 transition cursor-pointer relative ${
                activeTab === 'calculator'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Calculadora
            </button>
            <button
              onClick={() => setActiveTab('products')}
              className={`py-5 transition cursor-pointer relative ${
                activeTab === 'products'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Historial
            </button>
            <button
              onClick={() => setActiveTab('tracking')}
              className={`py-5 transition cursor-pointer relative flex items-center gap-1.5 ${
                activeTab === 'tracking'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Seguimiento de Tiendas
            </button>
            <button
              onClick={() => setActiveTab('launch')}
              className={`py-5 transition cursor-pointer relative flex items-center gap-1.5 ${
                activeTab === 'launch'
                  ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400'
                  : 'hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              Lanzamientos
            </button>
          </div>
        </div>

        {/* Suggested Save action position and utilities */}
        <div className="flex items-center gap-3">
          <span className="hidden md:inline-flex text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-1 bg-zinc-150 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-250 dark:border-zinc-850 rounded">
            {totalProducts} Guardados
          </span>

          <button
            onClick={toggleTheme}
            className="p-2 border border-zinc-200 dark:border-zinc-800/80 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 transition cursor-pointer"
            title="Cambiar tema visual"
          >
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

        </div>
      </nav>

      {/* ── TOAST MESSAGE ── */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-28 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-2xl shadow-xl border text-sm font-semibold flex items-center gap-2 min-w-[200px] w-auto ${
              toast.type === 'success'
                ? 'bg-zinc-900 border-zinc-800 text-emerald-400'
                : 'bg-rose-950/90 border-rose-800 text-rose-300'
            }`}
          >
            <div className={`w-2 h-2 rounded-full ${toast.type === 'success' ? 'bg-emerald-400 animate-ping' : 'bg-rose-400'}`} />
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── ROOT TABS BODY ── */}
      <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
        
        {/* TAB 1: PRODUCT ANALYSIS */}
        {activeTab === 'analysis' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            
            {/* LEFT COLUMN: EDIT FORM (Span 3/5) */}
            <div className="lg:col-span-3 space-y-6">
              

              <form onSubmit={handleSaveProduct} className="space-y-6">
                
                {/* CARD 1: DATOS BÁSICOS */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                  <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <Layers className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Datos Básicos</h3>
                  </div>
                  
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fecha</label>
                        <input
                          type="date"
                          value={formState.date || ''}
                          onChange={e => setFormState(prev => ({ ...prev, date: e.target.value }))}
                          onClick={e => {
                            try {
                              (e.target as any).showPicker();
                            } catch (_) {}
                          }}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all cursor-pointer"
                          required
                        />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombre del Producto</label>
                        <input
                          type="text"
                          placeholder="p. ej. Humidificador Ultrasónico"
                          value={formState.productName || ''}
                          onChange={e => setFormState(prev => ({ ...prev, productName: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Plataforma</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('platforms')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar plataformas disponibles"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.platform || ''}
                          onChange={val => setFormState(prev => ({ ...prev, platform: val }))}
                          placeholder="Seleccionar..."
                          options={platforms.map(p => ({ value: p, label: p }))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Enlace o ID de Producto</label>
                        <input
                          type="text"
                          placeholder="URL del catálogo o ID del proveedor"
                          value={formState.productLink || ''}
                          onChange={e => setFormState(prev => ({ ...prev, productLink: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Palabras Clave</label>
                      <input
                        type="text"
                        placeholder="separadas por coma (ej. hogar, humidificador, bienestar)"
                        value={formState.keywords || ''}
                        onChange={e => setFormState(prev => ({ ...prev, keywords: e.target.value }))}
                        className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    {/* PHOTO INPUT COMPONENT */}
                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Imagen del Producto</label>
                      <div className="flex items-center gap-3">
                        <label className="flex-1 border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-4 text-center cursor-pointer bg-transparent hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 transition-all">
                          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                          <div className="flex flex-col items-center gap-1.5">
                            <span className="text-xs text-zinc-400 dark:text-zinc-500 font-semibold flex items-center gap-2">
                              <FileUp className="w-4 h-4 text-zinc-400" />
                              Haz clic para seleccionar o arrastrar foto de producto
                            </span>
                          </div>
                        </label>
                        {sanitizeImageUrl(formState.photo) && (
                          <div className="relative group shrink-0">
                            {/* PREVIEW CONTAINER WITHOUT ANY HARSH GRAY BACKGROUND COLOR */}
                            <div className="w-16 h-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center p-0.5">
                              <img src={sanitizeImageUrl(formState.photo)} alt="preview" className="w-full h-full object-cover rounded-lg" />
                            </div>
                            <button
                              type="button"
                              onClick={() => setFormState(prev => ({ ...prev, photo: '' }))}
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* CARD 2: PRECIOS */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                  <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <Coins className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Precios y Competidores</h3>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio Proveedor ($)</label>
                        <input
                          type="number"
                          value={formState.supplierPrice || ''}
                          onChange={e => setFormState(prev => ({ ...prev, supplierPrice: Number(e.target.value) }))}
                          placeholder="Precio unitario de compra / coste inicial"
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-rose-600 dark:text-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
                          Lista de Tiendas Proveedoras ({getSuppliersCount(suppliersInputStr)})
                        </label>
                        <input
                          type="text"
                          placeholder="tiendaA, tiendaB, Aliexpress, etc."
                          value={suppliersInputStr}
                          onChange={e => setSuppliersInputStr(e.target.value)}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Cantidad Competidores</label>
                        <CustomSelect
                          value={formState.competitorCount || 'Menos de 2'}
                          onChange={val => setFormState(prev => ({ ...prev, competitorCount: val }))}
                          options={[
                            { value: 'Menos de 2', label: 'Menos de 2' },
                            { value: 'Entre 2 y 3', label: 'Entre 2 y 3' },
                            { value: 'Mas de 3', label: 'Mas de 3' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio Competencia ($)</label>
                        <input
                          type="number"
                          value={formState.competitorPrice || ''}
                          onChange={e => setFormState(prev => ({ ...prev, competitorPrice: Number(e.target.value) }))}
                          placeholder="Precio venta promedio mercado"
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio de Venta Sugerido ($)</label>
                        <input
                          type="number"
                          value={formState.suggestedPrice || ''}
                          readOnly
                          placeholder="Calculado automáticamente"
                          className="w-full px-3.5 py-2 border border-zinc-200/50 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-950/50 text-sm rounded-xl font-bold text-indigo-600 dark:text-indigo-400 cursor-not-allowed outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Precio de Venta Real ($)</label>
                        <input
                          type="number"
                          value={formState.sellPrice || ''}
                          onChange={e => setFormState(prev => ({ ...prev, sellPrice: Number(e.target.value) }))}
                          placeholder="Establece tu precio real definitivo"
                          className={`w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold ${
                            formState.competitorPrice > 0 && formState.sellPrice > formState.competitorPrice
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* CARD 3: EVALUACIÓN */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
                  <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <Eye className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Parámetros de Evaluación</h3>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Ticket</label>
                        <CustomSelect
                          value={formState.aov || 'Bajo'}
                          onChange={val => setFormState(prev => ({ ...prev, aov: val }))}
                          options={[
                            { value: 'Bajo', label: 'Bajo (Fácil conversión)' },
                            { value: 'Medio', label: 'Medio (Sugerido)' },
                            { value: 'Alto', label: 'Alto (Gama Premium)' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿En catálogo público?</label>
                        <CustomSelect
                          value={formState.catalogAvailable || 'No'}
                          onChange={val => setFormState(prev => ({ ...prev, catalogAvailable: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí, disponible' },
                            { value: 'No', label: 'No, exclusivo / nuevo' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Permite importación?</label>
                        <CustomSelect
                          value={formState.canImport || 'Si'}
                          onChange={val => setFormState(prev => ({ ...prev, canImport: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí, factible' },
                            { value: 'No', label: 'No, restricciones' },
                          ]}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Satisface necesidad?</label>
                        <CustomSelect
                          value={formState.satisfiesNeed || 'Si'}
                          onChange={val => setFormState(prev => ({ ...prev, satisfiesNeed: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí' },
                            { value: 'No', label: 'No' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Efecto WOW?</label>
                        <CustomSelect
                          value={formState.wowEffect || 'Si'}
                          onChange={val => setFormState(prev => ({ ...prev, wowEffect: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí' },
                            { value: 'No', label: 'No' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Anuncio cautivador?</label>
                        <CustomSelect
                          value={formState.captivatingAd || 'No'}
                          onChange={val => setFormState(prev => ({ ...prev, captivatingAd: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí' },
                            { value: 'No', label: 'No' },
                          ]}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Alta percepción de valor?</label>
                        <CustomSelect
                          value={formState.highValuePerception || 'Si'}
                          onChange={val => setFormState(prev => ({ ...prev, highValuePerception: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí' },
                            { value: 'No', label: 'No' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Es nicho Black?</label>
                        <CustomSelect
                          value={formState.isBlackProduct || 'No'}
                          onChange={val => setFormState(prev => ({ ...prev, isBlackProduct: val as 'Si' | 'No' }))}
                          options={[
                            { value: 'Si', label: 'Sí (Mayor censura / riesgo)' },
                            { value: 'No', label: 'No (White legal seguro)' },
                          ]}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">¿Qué necesidad específica suple?</label>
                      <textarea
                        rows={2}
                        placeholder="Define el problema real continuo que soluciona de forma directa..."
                        value={formState.needFulfilled || ''}
                        onChange={e => setFormState(prev => ({ ...prev, needFulfilled: e.target.value }))}
                        className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* CARD DE DESARROLLO DE PRODUCTO (COLLAPSIBLE) */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden text-zinc-900 dark:text-zinc-100 mb-6">
                  <div 
                    onClick={() => setIsDevCardExpanded(!isDevCardExpanded)}
                    className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50 cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Desarrollo e Investigación</h3>
                      <span className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0.5 rounded-md font-semibold font-mono">IA Ready</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isCopyingPrompt}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyDevInfo();
                        }}
                        className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isCopyingPrompt ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {isCopyingPrompt ? 'Cargando...' : 'Copiar Prompt IA'}
                      </button>
                      {isDevCardExpanded ? (
                        <ChevronUp className="w-4 h-4 text-zinc-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-zinc-400" />
                      )}
                    </div>
                  </div>

                  {isDevCardExpanded && (
                    <div className="p-5 space-y-4">
                      {/* Strategic warning message preserving user's absolute rule (Collapsible, collapsed by default) */}
                      <div className="bg-amber-500/5 border border-amber-500/20 text-xs rounded-xl overflow-hidden transition-all duration-300">
                        <button
                          type="button"
                          onClick={() => setIsCriticalRuleExpanded(!isCriticalRuleExpanded)}
                          className="w-full flex items-center justify-between p-3 text-left font-bold text-amber-805 dark:text-amber-205 select-none cursor-pointer focus:outline-none"
                        >
                          <span className="flex items-center gap-1.5 text-xs">
                            ⚠️ Regla Crítica de Desarrollo: {isCriticalRuleExpanded ? "" : "Hacer click para leer..."}
                          </span>
                          <span className="text-[10px] text-amber-600 dark:text-amber-400 underline decoration-dotted">
                            {isCriticalRuleExpanded ? "Ocultar" : "Mostrar"}
                          </span>
                        </button>
                        {isCriticalRuleExpanded && (
                          <div className="px-3 pb-3 border-t border-amber-550/10 pt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                            Evita iniciar la fase de producción o publicidad de este producto sin antes haber entablado comunicación con el proveedor. Almacenar esta ficha previene que pierdas tiempo volviendo a investigar información que ya habías analizado en Mercado Libre o Amazon.
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Producto de Referencia (Nombre / Link de Amazon / Marketplace)</label>
                        <input
                          type="text"
                          placeholder="Ej: Organizador de cocina de acero inoxidable recubierto - Amazon"
                          value={formState.devReferenceName || ''}
                          onChange={e => setFormState(prev => ({ ...prev, devReferenceName: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Descripción e Información de control recopilada</label>
                        <textarea
                          rows={3}
                          placeholder="Pega las especificaciones técnicas, características más vendidas o descripciones que encuentres en otras tiendas..."
                          value={formState.devDescription || ''}
                          onChange={e => setFormState(prev => ({ ...prev, devDescription: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Opiniones y Reviews del público objetivo (Dolores / Elogios)</label>
                        <textarea
                          rows={3}
                          placeholder="Pega las opiniones más comunes de compradores, dolores críticos del cliente, o malas experiencias que sirvan para tus ángulos..."
                          value={formState.devReviews || ''}
                          onChange={e => setFormState(prev => ({ ...prev, devReviews: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Tipo de Oferta</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('offerTypes')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar tipos de oferta disponibles"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.offerType || ''}
                          onChange={val => setFormState(prev => ({ ...prev, offerType: val }))}
                          placeholder="Seleccioná una estrategia de oferta..."
                          options={offerTypes.map(o => ({ value: o, label: o }))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Detalles de la Oferta (parámetros)</label>
                        <textarea
                          rows={3}
                          placeholder="Ej: Combo de 2 unidades del mismo producto. Precio: 1x $60.000 / 2x $90.000. Ahorro: $30.000."
                          value={formState.offerDetails || ''}
                          onChange={e => setFormState(prev => ({ ...prev, offerDetails: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none text-zinc-800 dark:text-zinc-200"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Imágenes de Referencia (máximo 4)</label>
                        <div className="grid grid-cols-8 gap-2">
                          {(formState.referenceImages || []).map((img, idx) => (
                            <div key={idx} className="relative group">
                              <div className="aspect-square rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden">
                                <img src={sanitizeImageUrl(img)} alt={`Referencia ${idx + 1}`} className="w-full h-full object-cover" />
                              </div>
                              <button
                                type="button"
                                onClick={() => removeReferenceImage(idx)}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                          {(formState.referenceImages || []).length < 4 && (
                            <label className="aspect-square rounded-xl border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 flex flex-col items-center justify-center cursor-pointer transition-all">
                              <input type="file" accept="image/*" multiple onChange={handleReferenceImagesChange} className="hidden" />
                              <Plus className="w-5 h-5 text-zinc-400 dark:text-zinc-500 mb-1" />
                              <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold">Agregar</span>
                            </label>
                          )}
                        </div>
                      </div>

                      <AiGenerationPanel
                        container={aiContainer}
                        analysis={formState}
                        bundlePrices={{
                          price2x: currentCalcResult.twoUnitOffer?.sellingPrice,
                          price3x: currentCalcResult.threeUnitOffer?.sellingPrice
                        }}
                      />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                        <div>
                          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Recursos Gráficos (Links separados por saltos de línea)</label>
                          <textarea
                            rows={3}
                            placeholder="Ej: https://canva.com/...&#10;https://drive.google.com/..."
                            value={formState.devGraphicResources || ''}
                            onChange={e => setFormState(prev => ({ ...prev, devGraphicResources: e.target.value }))}
                            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-zinc-800 dark:text-zinc-200 font-mono text-xs"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Recursos de Video (Links separados por saltos de línea)</label>
                          <textarea
                            rows={3}
                            placeholder="Ej: https://tiktok.com/...&#10;https://youtube.com/..."
                            value={formState.devVideoResources || ''}
                            onChange={e => setFormState(prev => ({ ...prev, devVideoResources: e.target.value }))}
                            className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-zinc-800 dark:text-zinc-200 font-mono text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* CARD 4: CAMPAÑA */}
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden pb-4">
                  <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center gap-2 bg-zinc-50/50 dark:bg-zinc-900/50">
                    <Video className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Datos de Campaña</h3>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Tienda</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('stores')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar tiendas disponibles"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.store || ''}
                          onChange={val => setFormState(prev => ({ ...prev, store: val }))}
                          placeholder="Seleccionar..."
                          options={stores.map(s => ({ value: s, label: s }))}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Colección</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('collections')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar colecciones disponibles"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.collection || ''}
                          onChange={val => setFormState(prev => ({ ...prev, collection: val }))}
                          placeholder="Seleccionar..."
                          options={collections.map(c => ({ value: c, label: c }))}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Estado de Campaña</label>
                        <CustomSelect
                          value={formState.campaignStatus || 'APAGADO'}
                          onChange={val => setFormState(prev => ({ ...prev, campaignStatus: val }))}
                          options={[
                            { value: 'APAGADO', label: '🔴 APAGADO' },
                            { value: 'ENCENDIDO', label: '🟢 ENCENDIDO' },
                          ]}
                          className="w-full"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Acción (PT)</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('actions')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar acciones de testeo"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.testAction || ''}
                          onChange={val => setFormState(prev => ({ ...prev, testAction: val }))}
                          placeholder="Seleccionar..."
                          options={actions.map(a => ({ value: a, label: a }))}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Enlace Video Anuncio</label>
                        <div className="relative">
                          <input
                            type="url"
                            placeholder="p. ej. https://tiktok.com/..."
                            value={formState.videoLink || ''}
                            onChange={e => setFormState(prev => ({ ...prev, videoLink: e.target.value }))}
                            className="w-full pl-9 pr-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                          />
                          <LinkIcon className="w-4 h-4 text-zinc-400 absolute left-3 top-3" />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">Quién Desarrolla / Crea</label>
                          <button
                            type="button"
                            onClick={() => setActiveConfigKey('developers')}
                            className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                            title="Gestionar creadores disponibles"
                          >
                            <Settings className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <CustomSelect
                          value={formState.developer || ''}
                          onChange={val => setFormState(prev => ({ ...prev, developer: val }))}
                          placeholder="Seleccionar..."
                          options={developers.map(d => ({ value: d, label: d }))}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Ángulo de Venta Principal</label>
                      <input
                        type="text"
                        placeholder="ej. Olvídate de dolores de espaldas permanentes"
                        value={formState.sellingAngle || ''}
                        onChange={e => setFormState(prev => ({ ...prev, sellingAngle: e.target.value }))}
                        className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombres Campaña (CP)</label>
                      <input
                        type="text"
                        placeholder="ej. BER_HUMIDIFICADOR_T1"
                        value={formState.campaignName || ''}
                        onChange={e => setFormState(prev => ({ ...prev, campaignName: e.target.value }))}
                        className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Notas adicionales</label>
                      <textarea
                        rows={2}
                        placeholder="Apuntes, detalles del proveedor o logística..."
                        value={formState.notes || ''}
                        onChange={e => setFormState(prev => ({ ...prev, notes: e.target.value }))}
                        className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all resize-none"
                      />
                    </div>
                  </div>
                </div>

                {/* ── RECOMMENDED SAVE PLACEMENT STICKY ACTIONS BAR ── */}
                <div className="sticky bottom-4 z-20 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/90 rounded-2xl p-4 shadow-xl flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleNewForm}
                      className="px-4 py-2.5 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-xl text-xs font-bold text-zinc-600 dark:text-zinc-400 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Nuevo
                    </button>

                    {editingId && (
                      <button
                        type="button"
                      onClick={handleDeleteProduct}
                      className="px-4 py-2.5 bg-rose-50/50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 border border-rose-100 dark:border-rose-900/50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Eliminar
                    </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-8 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-indigo-600/10 hover:shadow-indigo-600/25 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    {editingId ? 'Actualizar Análisis' : 'Guardar Análisis'}
                  </button>
                </div>

              </form>
            </div>

            {/* RIGHT COLUMN: INSIGHTS & REAL-TIME PREVIEW SCORE (Span 2/5) */}
            <div className="lg:col-span-2 space-y-6 lg:sticky lg:top-[90px]">
              
              {/* PRIMARY VISUAL VERDICT & PHOTO CONTAINER */}
              <div className="bg-transparent border border-zinc-200 dark:border-zinc-805/85 rounded-3xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
                {/* Visual Grid overlay for premium Geometric Balance feel */}
                <div className="absolute inset-0 opacity-[0.02] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#6366f1 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>

                <span className="text-[10px] uppercase tracking-widest font-extrabold text-zinc-400 dark:text-zinc-500 mb-4 z-10">Puntuación de Rendimiento</span>
                
                {/* PREVENT GAUGE DUMB BACKGROUND COLORS - TRANSPARENT RADIAL */}
                <div className="relative mb-4 flex items-center justify-center z-10">
                  <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 128 128">
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke="currentColor"
                      strokeWidth="6"
                      fill="transparent"
                      className="text-zinc-100 dark:text-zinc-800"
                    />
                    <circle
                      cx="64"
                      cy="64"
                      r="56"
                      stroke={catColors.accentHex}
                      strokeWidth="8"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 56}
                      strokeDashoffset={2 * Math.PI * 56 * (1 - Math.max(0, Math.min(10, scoreResult.scoreFinal)) / 10)}
                      strokeLinecap="round"
                    />
                  </svg>
                  
                  {/* CENTRAL CONTAINER WITH ZERO BACKGROUND FILL PATTERNS ON ACTIVE PHOTO */}
                  <div className="absolute inset-0 flex items-center justify-center p-2 rounded-full overflow-hidden bg-transparent">
                    {sanitizeImageUrl(formState.photo) ? (
                      <div className="w-[104px] h-[104px] rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-850 bg-transparent">
                        <img src={sanitizeImageUrl(formState.photo)} alt="Target" className="w-full h-full object-cover rounded-full" />
                      </div>
                    ) : (
                      <div className="flex flex-col items-center text-zinc-400 dark:text-zinc-500 bg-transparent">
                        <span className="text-3xl font-black">{scoreResult.scoreFinal}</span>
                        <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest mt-0.5">Puntos</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 w-full mt-2">
                  <div className={`inline-block px-4 py-1 rounded-full text-xs font-bold leading-tight uppercase tracking-wider ${catColors.badge}`}>
                    {scoreResult.category}
                  </div>
                  <h4 className="text-sm font-bold mt-2">
                    {formState.productName || <span className="text-zinc-400/80 italic font-normal">Sin nombre de producto</span>}
                  </h4>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Criterio Base: {scoreResult.scoreBase} pts | Penalización Competencia: {scoreResult.pricePenalty}
                  </p>
                </div>
              </div>

              {/* COLLAPSIBLE BREAKDOWN LIST */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm">
                <button
                  type="button"
                  onClick={() => setBreakdownVisible(!breakdownVisible)}
                  className="w-full border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50 cursor-pointer hover:bg-zinc-100/40 dark:hover:bg-zinc-800/40 transition"
                >
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Desglose de Puntos</h3>
                  </div>
                  {breakdownVisible ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                </button>

                <AnimatePresence>
                  {breakdownVisible && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-4 space-y-1 text-xs">
                        {scoreResult.breakdownItems.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between py-1.5 border-b border-zinc-50 dark:border-zinc-900 last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 rounded-lg px-2 text-zinc-600 dark:text-zinc-400 transition-colors">
                            <span>{item.label}</span>
                            <span className={`font-bold ${
                              item.points > 0
                                ? 'text-emerald-500 dark:text-emerald-400'
                                : item.points < 0
                                ? 'text-rose-500 dark:text-rose-400'
                                : 'text-zinc-400 dark:text-zinc-600'
                            }`}>
                              {item.points > 0 ? `+${item.points}` : item.points}
                            </span>
                          </div>
                        ))}
                        <div className="flex items-center justify-between border-t-2 border-zinc-200 dark:border-zinc-800/80 pt-3 mt-2 px-2 font-bold text-sm text-zinc-800 dark:text-zinc-200">
                          <span>Total</span>
                          <span style={{ color: catColors.accentHex }} className="text-base font-black">
                            {scoreResult.scoreFinal} pts
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* LIVE MARKET CONTEXT DIAGRAMS */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-4">
                <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Contexto Operacional</span>
                
                <div className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed ${catColors.bg} ${catColors.border} ${catColors.text}`}>
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <span className="font-extrabold block mb-1">Resultado sugerido</span>
                    El veredicto final califica como <span className="font-semibold">{scoreResult.category}</span>. {scoreResult.scoreFinal >= 8 ? 'Excelente opción de lanzamiento inmediato.' : 'Comprueba cuidadosamente tus márgenes financieros.'}
                  </div>
                </div>

                {scoreResult.extraMessage && (
                  <div className="p-4 rounded-xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-950/20 text-amber-800 dark:text-amber-400 flex gap-3 text-xs leading-relaxed">
                    <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                    <div>
                      <span className="font-extrabold block mb-1">Advertencia de competencia</span>
                      {scoreResult.extraMessage}
                    </div>
                  </div>
                )}

                <div className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/45 text-xs rounded-xl overflow-hidden transition-all duration-300">
                  <button
                    type="button"
                    onClick={() => setIsMarketplaceMessageExpanded(!isMarketplaceMessageExpanded)}
                    className="w-full flex items-center justify-between p-3 text-left font-bold text-zinc-800 dark:text-zinc-200 select-none cursor-pointer focus:outline-none"
                  >
                    <span className="flex items-center gap-1.5 text-xs">
                      <HelpCircle className="w-4 h-4 text-zinc-400 shrink-0" />
                      Presencia en Marketplace
                    </span>
                    <span className="text-[10px] text-zinc-400 dark:text-zinc-500 underline decoration-dotted">
                      {isMarketplaceMessageExpanded ? "Ocultar" : "Mostrar"}
                    </span>
                  </button>
                  {isMarketplaceMessageExpanded && (
                    <div className="px-3 pb-3 border-t border-zinc-150 dark:border-zinc-850 pt-2 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {scoreResult.marketMessage}
                    </div>
                  )}
                </div>
              </div>

              {/* REAL-TIME PREVIEW PRICE SUMMARY */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 shadow-sm space-y-3.5">
                <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Resumen de Precios</span>
                
                <div className="space-y-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
                    <span>Precio Costo Proveedor</span>
                    <span className="font-extrabold text-rose-500 dark:text-rose-400 text-sm">
                      {formState.supplierPrice ? formatCurrency(formState.supplierPrice, 'Colombia') : '—'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 bg-indigo-50/20 dark:bg-indigo-950/10 px-2 rounded-lg border border-indigo-100/30 dark:border-indigo-900/30 font-semibold text-indigo-700 dark:text-indigo-400">
                    <span>Precio Venta Sugerido (15% UT)</span>
                    <span className="font-black text-sm">
                      {currentCalcResult.suggestedPrice ? formatCurrency(currentCalcResult.suggestedPrice, 'Colombia') : '—'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
                    <span>Precio de Venta Real fijado</span>
                    <span className={`font-extrabold text-sm ${
                      formState.competitorPrice > 0 && formState.sellPrice > formState.competitorPrice
                        ? 'text-rose-500 dark:text-rose-400'
                        : 'text-emerald-500 dark:text-emerald-400'
                    }`}>
                      {formState.sellPrice ? formatCurrency(formState.sellPrice, 'Colombia') : '—'}
                    </span>
                  </div>

                  <div className="flex justify-between py-1 px-1 border-b border-zinc-100/30 dark:border-zinc-800 last:border-0">
                    <span>Precio Competencia mercado</span>
                    <span className="font-bold text-zinc-800 dark:text-zinc-200">
                      {formState.competitorPrice ? formatCurrency(formState.competitorPrice, 'Colombia') : '—'}
                    </span>
                  </div>

                  {formState.sellPrice && formState.supplierPrice ? (
                    <div className="flex justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold px-1">
                      <span>Utilidad Estimada</span>
                      <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(formState.sellPrice - formState.supplierPrice, 'Colombia')} ({((formState.sellPrice - formState.supplierPrice) / formState.sellPrice * 100).toFixed(1)}%)
                      </span>
                    </div>
                  ) : null}
                </div>
              </div>

            </div>

          </div>
        )}

        {/* TAB 2: PRICE CALCULATOR ENGINE */}
        {activeTab === 'calculator' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
            
            {/* CALCULATOR PARAMS (2/5 Span) */}
            <div className="lg:col-span-2 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <Coins className="w-5 h-5 text-indigo-500" />
                <h3 className="font-bold text-zinc-800 dark:text-zinc-200 text-sm uppercase tracking-wider">Parámetros de Costos</h3>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex items-center justify-between mb-1.55">
                    <label className="block font-bold text-zinc-500 dark:text-zinc-400 flex justify-between w-full items-center">
                      <span>País Destino</span>
                      <span className="text-zinc-400 font-normal">Cambia constantes base</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveConfigKey('destinationCountries')}
                      className="p-1 ml-2 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                      title="Gestionar países de destino"
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <CustomSelect
                    value={calcParams.country}
                    onChange={handleCountryChange}
                    placeholder="Seleccionar país..."
                    options={countries.map(p => ({ value: p, label: p }))}
                    className="w-full"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-zinc-500 dark:text-zinc-400 mb-1">Precio Proveedor ($)</label>
                    <input
                      type="number"
                      value={calcParams.supplierPrice || ''}
                      onChange={e => setCalcParams(p => ({ ...p, supplierPrice: Number(e.target.value) }))}
                      className="w-full px-3 py-2 border border-zinc-200 dark:border-zinc-800/80 bg-zinc-50 dark:bg-zinc-950 text-sm rounded-xl focus:outline-none focus:ring-2"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-zinc-500 dark:text-zinc-400">Flete Base ($)</label>
                      <button
                        type="button"
                        onClick={() => setActiveConfigKey('freightCosts')}
                        className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                        title="Gestionar fletes por país"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <CustomSelect
                      value={freightCosts.find(f => Number(f.split(' - ')[1]) === calcParams.baseFreight) || ''}
                      onChange={val => {
                        if (val) {
                          const num = Number(val.split(' - ')[1]);
                          setCalcParams(p => ({ ...p, baseFreight: num }));
                        } else {
                          setCalcParams(p => ({ ...p, baseFreight: null }));
                        }
                      }}
                      placeholder="Seleccionar flete..."
                      options={[
                        ...freightCosts.map(f => ({ value: f, label: f }))
                      ]}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-zinc-500 dark:text-zinc-400">Costos Administrativos ($)</label>
                      <button
                        type="button"
                        onClick={() => setActiveConfigKey('adminCosts')}
                        className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                        title="Gestionar costos administrativos por país"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <CustomSelect
                      value={adminCosts.find(c => Number(c.split(' - ')[1]) === calcParams.costAdm) || ''}
                      onChange={val => {
                        if (val) {
                          const num = Number(val.split(' - ')[1]);
                          setCalcParams(p => ({ ...p, costAdm: num }));
                        } else {
                          setCalcParams(p => ({ ...p, costAdm: 0 }));
                        }
                      }}
                      placeholder="Seleccionar costo adm..."
                      options={[
                        ...adminCosts.map(c => ({ value: c, label: c }))
                      ]}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block font-semibold text-zinc-500 dark:text-zinc-400">Costo Fulfillment ($)</label>
                      <button
                        type="button"
                        onClick={() => setActiveConfigKey('fulfillmentCosts')}
                        className="p-1 text-zinc-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                        title="Gestionar costos de fulfillment"
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <CustomSelect
                      value={fulfillmentCostsList.find(f => Number(f.split(' - ')[1]) === calcParams.fulfillmentCost) || ''}
                      onChange={val => {
                        if (val) {
                          const num = Number(val.split(' - ')[1]);
                          setCalcParams(p => ({ ...p, fulfillmentCost: num }));
                        } else {
                          setCalcParams(p => ({ ...p, fulfillmentCost: 0 }));
                        }
                      }}
                      placeholder="Seleccionar fulfillment..."
                      options={[
                        ...fulfillmentCostsList.map(f => ({ value: f, label: f }))
                      ]}
                      className="w-full"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">% Utilidad</label>
                    <input
                      type="number"
                      value={calcParams.profitPct}
                      onChange={e => setCalcParams(p => ({ ...p, profitPct: Number(e.target.value) }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">% Efectivid.</label>
                    <input
                      type="number"
                      value={calcParams.effectivenessPct}
                      onChange={e => setCalcParams(p => ({ ...p, effectivenessPct: Number(e.target.value) }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">% CPA</label>
                    <input
                      type="number"
                      value={calcParams.pctCPA}
                      onChange={e => setCalcParams(p => ({ ...p, pctCPA: Number(e.target.value) }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">% Cancel.</label>
                    <input
                      type="number"
                      value={calcParams.cancellationPct}
                      onChange={e => setCalcParams(p => ({ ...p, cancellationPct: Number(e.target.value) }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">% Impuest.</label>
                    <input
                      type="number"
                      value={calcParams.taxPct}
                      onChange={e => setCalcParams(p => ({ ...p, taxPct: Number(e.target.value) }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">CPA 2 ($)</label>
                    <input
                      type="number"
                      value={calcParams.cpa2 !== null ? calcParams.cpa2 : ''}
                      onChange={e => setCalcParams(p => ({ ...p, cpa2: e.target.value ? Number(e.target.value) : null }))}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CALCULATOR RESULTS (3/5 Span) */}
            <div className="lg:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-6 shadow-sm space-y-6">
              <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 flex justify-between items-center">
                <span className="font-bold text-zinc-800 dark:text-zinc-200 text-sm uppercase tracking-wider">Desglose Analítico</span>
                <span className="text-xs text-indigo-500 font-bold">{calcParams.country}</span>
              </div>

              {!calcParams.supplierPrice ? (
                <div className="p-12 text-center text-zinc-400 font-medium">
                  Establece un precio de proveedor para iniciar la corrida financiera interactiva.
                </div>
              ) : (
                <div className="space-y-6">
                  
                  {/* CENTRAL SUGGESTED VENTA CARD */}
                  <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-xl shadow-indigo-600/10 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div>
                      <span className="text-xs uppercase font-extrabold tracking-widest opacity-80 block">PRECIO VENTA RECOMENDADO</span>
                      <h4 className="text-3xl font-black mt-1">
                        {formatCurrency(currentCalcResult.suggestedPrice, calcParams.country)}
                      </h4>
                      <p className="text-[10px] sm:text-xs opacity-75 mt-0.5 font-medium">
                        Cubre costos de adquisición, CPA, cancelaciones, comisiones e impuestos con 15% de utilidad libre.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setFormState(prev => ({
                          ...prev,
                          supplierPrice: calcParams.supplierPrice,
                          suggestedPrice: currentCalcResult.suggestedPrice,
                          country: calcParams.country
                        }));
                        setActiveTab('analysis');
                        showToastMsg('Valores sugeridos aplicados al Análisis');
                      }}
                      className="px-4 py-2 bg-white text-indigo-600 hover:bg-zinc-100 rounded-xl text-xs font-black shrink-0 transition shadow-md cursor-pointer"
                    >
                      Aplicar al Análisis
                    </button>
                  </div>

                  {/* FINANCIAL TABLE ROWS */}
                  <div className="space-y-1.5 text-xs">
                    {[
                      { l: 'Flete Envío Base', v: currentCalcResult.baseFreight },
                      { l: 'Flete con Devoluciones prorrateado', v: currentCalcResult.returnFreight },
                      { l: 'CPA Comercial Parametrizado', v: currentCalcResult.cpaParam },
                      { l: 'CPA 2 (Mínimo de soporte)', v: currentCalcResult.cpa2 },
                      { l: 'CPA Costeado Neto de Cancelación', v: currentCalcResult.cpaCosted },
                      { l: 'Costo Proveedor de Compra', v: calcParams.supplierPrice },
                      { l: 'Costes Administrativos fijos', v: calcParams.costAdm },
                      { l: 'Costo Fullfilment logístico', v: calcParams.fulfillmentCost },
                      { l: 'Provisiones e Impuestos', v: currentCalcResult.taxes },
                      { l: 'TOTAL COSTOS GESTIONADOS', v: currentCalcResult.totalCosts, isTotal: true },
                      { l: 'Utilidad Neta Esperada', v: currentCalcResult.profit, isUt: true },
                      { l: 'CPA Breakeven (Límite de campaña)', v: currentCalcResult.breakEvenCpa, isBreak: true },
                    ].map((row, idx) => (
                      <div key={idx} className={`flex justify-between items-center py-2 px-3 rounded-xl border transition-colors ${
                        row.isTotal ? 'bg-zinc-50 dark:bg-zinc-800 font-extrabold border-zinc-200 dark:border-zinc-750 text-base py-3' :
                        row.isUt ? 'bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-950 px-3' :
                        row.isBreak ? 'bg-rose-50/20 dark:bg-rose-950/10 text-rose-600 dark:text-rose-400 border-rose-100/30' :
                        'border-zinc-50/30 dark:border-zinc-900 border-b border-zinc-100/50 dark:border-zinc-800 last:border-0 hover:bg-zinc-50/40 dark:hover:bg-zinc-950/40'
                      }`}>
                        <span>{row.l}</span>
                        <span className="font-extrabold">
                          {formatCurrency(row.v, calcParams.country)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* PROMOTIONAL BUNDLE PRODUCERS */}
                  <div className="border-t border-zinc-100 dark:border-zinc-800 pt-5 space-y-4">
                    <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider block">Propuestas de Ofertas por Cantidad</span>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl p-4 space-y-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-md">Combo Lleva 2</span>
                        <div className="flex justify-between items-end">
                          <div>
                            <span className="text-xs text-zinc-400 block">Venta Combo (-20%)</span>
                            <span className="text-lg font-black">{formatCurrency(currentCalcResult.twoUnitOffer.sellingPrice, calcParams.country)}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-zinc-400 block">Ganancia Combo</span>
                            <span className={`text-md font-extrabold ${currentCalcResult.twoUnitOffer.profit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {formatCurrency(currentCalcResult.twoUnitOffer.profit, calcParams.country)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="border border-zinc-150 dark:border-zinc-800 rounded-2xl p-4 space-y-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-md">Combo Lleva 3</span>
                        <div className="flex justify-between items-end">
                          <div>
                            <span className="text-xs text-zinc-400 block">Venta Combo (-30%)</span>
                            <span className="text-lg font-black">{formatCurrency(currentCalcResult.threeUnitOffer.sellingPrice, calcParams.country)}</span>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-zinc-400 block">Ganancia Combo</span>
                            <span className={`text-md font-extrabold ${currentCalcResult.threeUnitOffer.profit >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {formatCurrency(currentCalcResult.threeUnitOffer.profit, calcParams.country)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 3: SAVED HISTORY TABLES */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            
            {/* SEARCHING AND OPERATIONS CONTROL BAR */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
              
              <div className="relative w-full md:w-80">
                <input
                  type="text"
                  placeholder="Buscar producto por nombre..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none transition-all"
                />
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              </div>

              <div className="flex flex-wrap gap-2 w-full md:w-auto">
                <CustomSelect
                  value={filterCollection}
                  onChange={setFilterCollection}
                  placeholder="Todas las colecciones"
                  options={[
                    { value: '', label: 'Todas las colecciones' },
                    ...collections.map(c => ({ value: c, label: c }))
                  ]}
                  className="flex-1 md:flex-none md:min-w-[180px]"
                />

                <CustomSelect
                  value={filterVerdict}
                  onChange={setFilterVerdict}
                  placeholder="Todos los veredictos"
                  options={[
                    { value: '', label: 'Todos los veredictos' },
                    { value: 'Testeo fijo', label: '✅ Testeo fijo' },
                    { value: 'Alta posibilidad de testeo', label: '⚠️ Alta posibilidad' },
                    { value: 'No se debería testear', label: '❌ No se debería testear' }
                  ]}
                  className="flex-1 md:flex-none md:min-w-[180px]"
                />
              </div>

              <div className="flex gap-2 w-full md:w-auto border-t md:border-t-0 border-zinc-100 dark:border-zinc-800 pt-3 md:pt-0">
                <button
                  onClick={handleExportAllJSON}
                  className="px-3 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-700 dark:text-zinc-300 transition-all flex items-center gap-1.5 flex-1 md:flex-none cursor-pointer"
                  title="Exportar base completa a archivo JSON"
                >
                  <Download className="w-3.5 h-3.5" />
                  JSON
                </button>

                <label className="px-3 py-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-xs font-bold rounded-xl text-zinc-700 dark:text-zinc-300 transition-all flex items-center gap-1.5 cursor-pointer justify-center flex-1 md:flex-none">
                  <FileUp className="w-3.5 h-3.5" />
                  Importar
                  <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
                </label>

                <button
                  onClick={handleClearDatabase}
                  className="px-3 py-2 border border-rose-200 dark:border-rose-950 bg-rose-50/50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 flex-1 md:flex-none cursor-pointer"
                  title="Eliminar todos los registros de la app"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Vaciar
                </button>
              </div>

            </div>

            {/* TABLE GRID */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 text-zinc-400 font-bold text-xs uppercase tracking-wider">
                      <th className="py-3 px-4 w-12">Foto</th>
                      <th className="py-3 px-4">Producto</th>
                      <th className="py-3 px-4 text-center w-16">Score</th>
                      <th className="py-3 px-4">Veredicto Criterio</th>
                      <th className="py-3 px-4">Colección</th>
                      <th className="py-3 px-4 text-right">Monto Real</th>
                      <th className="py-3 px-4 text-center w-28">Controles</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800 text-xs font-medium">
                    {productList
                      .filter(p => {
                        const matchSearch = p.productName.toLowerCase().includes(searchTerm.toLowerCase());
                        const matchCol = filterCollection ? p.collection === filterCollection : true;
                        const matchVer = filterVerdict ? p.category === filterVerdict : true;
                        return matchSearch && matchCol && matchVer;
                      })
                      .map((product) => {
                        const cardTheme = getCategoryTheme(product.category);
                        return (
                          <tr key={product.id} className="hover:bg-zinc-50/60 dark:hover:bg-zinc-900/40 transition-colors">
                            <td className="py-3 px-4">
                              {/* NO HARSH UNDERLYING COLORS OR PADDING ARTIFACTS ON HOVER PREVIEWS */}
                              <div className="w-10 h-10 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center">
                                {sanitizeImageUrl(product.photo) ? (
                                  <img src={sanitizeImageUrl(product.photo)} className="w-full h-full object-cover" alt="minipreview" />
                                ) : (
                                  <span className="text-zinc-300 dark:text-zinc-650 font-semibold">📷</span>
                                )}
                              </div>
                            </td>
                            
                            <td className="py-3 px-4">
                              <span className="font-bold text-zinc-800 dark:text-zinc-200 block text-sm">
                                {product.productName}
                              </span>
                              <span className="text-zinc-400 font-medium text-[10px]">
                                Creado {new Date(product.createdAt || '').toLocaleDateString('es-ES')}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-center font-bold">
                              <span
                                style={{ stroke: cardTheme.accentHex }}
                                className={`inline-block w-7 h-7 leading-7 text-center rounded-full font-black text-xs ${cardTheme.bg} ${cardTheme.text}`}
                              >
                                {product.score}
                              </span>
                            </td>

                            <td className="py-3 px-4">
                              <span className={`inline-block px-2 py-0.5 rounded-full font-bold text-[8px] uppercase tracking-wider whitespace-nowrap ${cardTheme.badge}`}>
                                {product.category}
                              </span>
                            </td>

                            <td className="py-3 px-4 text-zinc-500 font-bold">
                              {product.collection || '—'}
                            </td>

                            <td className="py-3 px-4 text-right font-black text-indigo-600 dark:text-indigo-400">
                              {product.sellPrice ? formatCurrency(product.sellPrice, 'Colombia') : '—'}
                            </td>

                            <td className="py-3 px-4">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => openDetailItem(product)}
                                  className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-zinc-600 dark:text-zinc-300 font-bold transition flex items-center gap-1 cursor-pointer"
                                  title="Ver detalles completos en panel de lectura"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  Ver
                                </button>
                                
                                <button
                                  onClick={() => triggerSearchEdit(product.id || 0)}
                                  className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-indigo-600 dark:text-indigo-400 font-bold transition flex items-center gap-1 cursor-pointer"
                                  title="Cargar análisis al formulario de edición"
                                >
                                  <Edit className="w-3.5 h-3.5" />
                                  Editar
                                </button>
                                <button
                                  onClick={() => {
                                    setShowStartLaunch(product);
                                    setStartLaunchStock(false);
                                    setStartLaunchProveedor(false);
                                  }}
                                  className="p-1 px-2 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800 rounded-lg text-amber-600 dark:text-amber-400 font-bold transition flex items-center gap-1 cursor-pointer"
                                  title="Enviar a desarrollo"
                                >
                                  <Rocket className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    {productList.length === 0 && (
                      <tr>
                        <td colSpan={8} className="py-12 px-4 text-center text-zinc-400 font-medium">
                          No tienes productos grabados de momento. Comienza creando un análisis nuevo.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

        {/* TAB 4: SEGUIMIENTO DE TIENDAS */}
        {activeTab === 'tracking' && (
          <div className="space-y-6">
            
            {/* 2-COLUMN GRID FOR INPUTS AND KEYWORDS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* STICKY COLUMN 1: KEYWORDS DAILY CHECKLIST */}
              <div className="lg:col-span-4 space-y-6">
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3 bg-transparent">
                    <div className="flex items-center gap-2">
                      <ListTodo className="w-5 h-5 text-indigo-500" />
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                        Keywords del Día
                      </h3>
                    </div>
                    {keywordTrackingList.length > 0 && (
                      <button
                        onClick={handleResetKeywordsToday}
                        className="text-[10px] uppercase font-extrabold text-zinc-500 hover:text-indigo-650 dark:hover:text-indigo-400 border border-zinc-200 dark:border-zinc-805 px-2.5 py-1 rounded-lg transition-all cursor-pointer"
                        title="Desmarcar todas las palabras para un nuevo día"
                      >
                        Reiniciar
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-zinc-400 leading-relaxed text-left">
                    Usa esta lista para tachar las palabras clave de búsqueda que normalmente usas al revisar el mercado durante el día.
                  </p>

                  {/* QUICK ADD KEYWORD FORM */}
                  <form onSubmit={handleAddKeyword} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nueva palabra clave..."
                      value={newKeywordText}
                      onChange={e => setNewKeywordText(e.target.value)}
                      maxLength={40}
                      className="flex-1 px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 font-semibold"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>

                  {/* KEYWORDS LIST */}
                  <div className="space-y-1.5 max-h-72 overflow-y-auto scrollbar-thin pr-1 bg-transparent">
                    {keywordTrackingList.map(kw => (
                      <div
                        key={kw.id}
                        className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                          kw.used
                            ? 'bg-zinc-50/50 dark:bg-zinc-950/20 border-zinc-150 dark:border-zinc-850/50 opacity-60'
                            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50/30'
                        }`}
                      >
                        <label className="flex items-center gap-2.5 flex-1 cursor-pointer select-none bg-transparent">
                          <input
                            type="checkbox"
                            checked={kw.used}
                            onChange={() => handleToggleKeyword(kw.id)}
                            className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-zinc-200 dark:border-zinc-700 dark:bg-zinc-950 cursor-pointer"
                          />
                          <span
                            className={`text-xs font-semibold ${
                              kw.used
                                ? 'line-through text-zinc-400 font-normal'
                                : 'text-zinc-750 dark:text-zinc-205'
                            }`}
                          >
                            {kw.text}
                          </span>
                        </label>
                        <button
                          onClick={() => handleDeleteKeyword(kw.id)}
                          className="text-zinc-400 hover:text-rose-500 p-1 rounded-lg transition cursor-pointer"
                          title="Eliminar palabra"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    {keywordTrackingList.length === 0 && (
                      <div className="py-8 text-center text-zinc-400 text-xs font-semibold uppercase tracking-wider border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl bg-transparent">
                        Sin palabras clave registradas
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* STICKY COLUMN 2: STORE TRACK CRUD INPUT FORM */}
              <div id="form-seguimiento-tiendas" className="lg:col-span-8 space-y-6">
                <form
                  onSubmit={handleSaveStoreCheck}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl shadow-sm overflow-hidden text-left"
                >
                  <div className="border-b border-zinc-100 dark:border-zinc-800 px-5 py-4 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
                    <div className="flex items-center gap-2 bg-transparent">
                      <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300 bg-transparent">
                        {editingStoreCheckId ? 'Editar Tienda en Monitoreo' : 'Registrar Nueva Tienda en Monitoreo'}
                      </h3>
                    </div>
                  </div>

                  <div className="p-5 space-y-4">
                    {/* ROW 1: PRODUCT & STORE */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Producto Monitoreado</label>
                        <input
                          type="text"
                          placeholder="p. ej. Cepillo Alisador de Cabello"
                          value={storeForm.productName || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, productName: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Nombre de la Tienda</label>
                        <input
                          type="text"
                          placeholder="p. ej. Bellahair Store"
                          value={storeForm.storeName || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, storeName: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Dirección Internet (URL)</label>
                        <input
                          type="url"
                          placeholder="https://bellahairstore.com"
                          value={storeForm.storeLink || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, storeLink: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all font-semibold text-zinc-800 dark:text-zinc-100 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fecha de Avistamiento</label>
                        <input
                          type="date"
                          value={storeForm.viewedAt || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, viewedAt: e.target.value }))}
                          onClick={e => {
                            try {
                              (e.target as any).showPicker();
                            } catch (_) {}
                          }}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all cursor-pointer font-semibold text-zinc-800 dark:text-zinc-100"
                        />
                      </div>
                    </div>

                    {/* ROW 2: FANPAGE DETAILS */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Fan Page en Facebook (Nombre)</label>
                        <input
                          type="text"
                          placeholder="p. ej. Bellahair Colombia"
                          value={storeForm.fanPage || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, fanPage: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Link de Fan Page (URL)</label>
                        <input
                          type="url"
                          placeholder="https://facebook.com/bellahairco"
                          value={storeForm.fanPageLink || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, fanPageLink: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs"
                        />
                      </div>
                    </div>

                    {/* ROW 3: AD LIBRARIES */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Facebook Ad Library Link (Vigías / Anuncios)</label>
                        <input
                          type="url"
                          placeholder="https://facebook.com/ads/library/?active_status=all&..."
                          value={storeForm.fbAdLibraryLink || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, fbAdLibraryLink: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">TikTok Creative Center / Ad Library Link</label>
                        <input
                          type="url"
                          placeholder="https://ads.tiktok.com/business/creativecenter/..."
                          value={storeForm.tiktokAdLibraryLink || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, tiktokAdLibraryLink: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all text-xs font-semibold"
                        />
                      </div>
                    </div>

                    {/* ROW 4: PHOTO UPLOAD AND NOTE */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Foto de Referencia del Producto</label>
                        <div className="flex items-center gap-3">
                          <label className="flex-1 border-2 border-dashed border-zinc-250 dark:border-zinc-805 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-4 text-center cursor-pointer bg-transparent hover:bg-indigo-50/5 dark:hover:bg-indigo-950/10 transition-all">
                            <input type="file" accept="image/*" onChange={handleStoreFileChange} className="hidden" />
                            <div className="flex flex-col items-center gap-1.5">
                              <span className="text-xs text-zinc-400 dark:text-zinc-500 font-semibold flex items-center gap-2 select-none">
                                <FileUp className="w-4 h-4 text-zinc-400" />
                                Cargar foto de producto
                              </span>
                            </div>
                          </label>
                          {sanitizeImageUrl(storeForm.photo) && (
                            <div className="relative group shrink-0">
                              <div className="w-16 h-16 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden flex items-center justify-center p-0.5 animate-fade-in">
                                <img src={sanitizeImageUrl(storeForm.photo)} alt="preview" className="w-full h-full object-cover rounded-lg" />
                              </div>
                              <button
                                type="button"
                                onClick={() => setStoreForm(prev => ({ ...prev, photo: '' }))}
                                className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-rose-500 text-white rounded-full text-xs flex items-center justify-center shadow-md hover:bg-rose-600 transition cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">Notas o Comentario Especial</label>
                        <textarea
                          rows={2}
                          placeholder="Escribe comentarios, observaciones clave, precios vistos en su tienda o detalles del ángulo de venta..."
                          value={storeForm.comment || ''}
                          onChange={e => setStoreForm(prev => ({ ...prev, comment: e.target.value }))}
                          className="w-full px-3.5 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all leading-relaxed text-zinc-800 dark:text-zinc-200 font-semibold"
                        />
                      </div>
                    </div>

                    {/* SUBMIT BUTTON */}
                    <div className="flex justify-end gap-2 pt-2">
                      {editingStoreCheckId && (
                        <button
                          type="button"
                          onClick={handleCancelStoreCheckEdit}
                          className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-extrabold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-850 transition cursor-pointer"
                        >
                          Cancelar Edición
                        </button>
                      )}
                      <button
                        type="submit"
                        className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-xl text-xs transition shadow-md shadow-indigo-600/10 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        {editingStoreCheckId ? 'Actualizar Registro' : 'Guardar en Monitoreo'}
                      </button>
                    </div>
                  </div>
                </form>
              </div>

            </div>

            {/* SEGUIMIENTO HISTORY TABLE / CARDS AREA */}
            <div className="space-y-4">
              
              {/* SEARCH AND TITLE BAR */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 md:p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
                <div>
                  <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-750 dark:text-zinc-350 flex items-center gap-2">
                    Monitoreo y Seguimiento Activo ({storeTrackingList.length})
                  </h4>
                  <p className="text-[11px] text-zinc-400">Compara las tiendas de la competencia, revisa sus bibliotecas de anuncios y saca ideas ganadoras</p>
                </div>

                <div className="relative w-full sm:w-72">
                  <input
                    type="text"
                    placeholder="Buscar producto, tienda o comentario..."
                    value={filterStoreSearch}
                    onChange={e => setFilterStoreSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-zinc-50 dark:bg-zinc-950 text-xs focus:outline-none transition-all font-semibold"
                  />
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* LIST / CARDS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(() => {
                  const filtered = storeTrackingList.filter(item => {
                    const search = filterStoreSearch.toLowerCase().trim();
                    if (!search) return true;
                    return (
                      (item.nombreProducto || '').toLowerCase().includes(search) ||
                      (item.nombreTienda || '').toLowerCase().includes(search) ||
                      (item.comentario || '').toLowerCase().includes(search) ||
                      (item.fanPage || '').toLowerCase().includes(search)
                    );
                  });

                  return filtered.map(item => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all flex flex-col gap-4 relative overflow-hidden text-left"
                    >
                      <div className="flex gap-4 w-full">
                        {/* PRODUCT PHOTO — only show if there's a photo */}
                        {sanitizeImageUrl(item.photo) && (
                          <div className="shrink-0 bg-transparent">
                            <div className="w-20 h-20 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent flex items-center justify-center p-0.5">
                              <img src={sanitizeImageUrl(item.photo)} alt={item.nombreProducto} className="w-full h-full object-cover rounded-lg" />
                            </div>
                          </div>
                        )}

                        {/* CORE DATA AND LINKS */}
                        <div className="space-y-2 flex-1 min-w-0 bg-transparent">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded">
                              Visto el: {item.fechaVisualizacion}
                            </span>
                            {item.nombreTienda && (
                              <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 rounded">
                                Tienda: {item.nombreTienda}
                              </span>
                            )}
                          </div>

                          {item.nombreProducto && (
                            <h5 className="font-black text-sm text-zinc-850 dark:text-zinc-100 truncate">
                              {item.nombreProducto}
                            </h5>
                          )}

                          {item.comentario && (
                            <p className="text-xs text-zinc-500 dark:text-zinc-450 leading-relaxed font-semibold bg-zinc-50/50 dark:bg-zinc-950/40 p-2.5 rounded-xl border border-zinc-150 dark:border-zinc-850">
                              {item.comentario}
                            </p>
                          )}

                          {/* LINKS IN ROW */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {sanitizeUrl(item.linkTienda) && (
                              <a
                                href={sanitizeUrl(item.linkTienda)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-teal-600 hover:text-teal-700 bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 dark:text-teal-400 dark:hover:text-teal-300 rounded-lg transition-all"
                              >
                                <span>Ver Tienda</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {sanitizeUrl(item.linkFanPage) && (
                              <a
                                href={sanitizeUrl(item.linkFanPage)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold text-zinc-600 hover:text-indigo-600 bg-zinc-50 dark:bg-zinc-950 hover:bg-zinc-100 border border-zinc-200 dark:border-zinc-800 dark:text-zinc-450 dark:hover:text-zinc-200 rounded-lg transition-all"
                              >
                                <span>FanPage {item.fanPage ? `(${item.fanPage.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)})` : ''}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {sanitizeUrl(item.linkAdLibraryFB) && (
                              <a
                                href={sanitizeUrl(item.linkAdLibraryFB)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-zinc-50 dark:bg-zinc-950 text-indigo-600 border border-indigo-100 dark:border-indigo-950 rounded-lg hover:border-indigo-300 dark:hover:border-indigo-900 transition-all font-semibold"
                              >
                                <span>Facebook Ads</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {sanitizeUrl(item.linkAdLibraryTikTok) && (
                              <a
                                href={sanitizeUrl(item.linkAdLibraryTikTok)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-bold bg-zinc-50 dark:bg-zinc-950 text-emerald-600 border border-emerald-100 dark:border-emerald-950 rounded-lg hover:border-emerald-300 dark:hover:border-emerald-950 transition-all font-semibold"
                              >
                                <span>TikTok Ads</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* ACTIONS ROW - AT THE BOTTOM */}
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800/65 w-full bg-transparent">
                        <button
                          onClick={() => handleEditStoreCheck(item)}
                          className="px-3.5 py-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-455 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                          title="Editar registro"
                        >
                          <Edit className="w-3.5 h-3.5" />
                          <span>Editar</span>
                        </button>
                        <button
                          onClick={() => handleDeleteStoreCheck(item.id)}
                          className="px-3.5 py-1.5 border border-rose-100 dark:border-rose-955 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 transition cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
                          title="Eliminar registro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Eliminar</span>
                        </button>
                      </div>
                    </div>
                  ));
                })()}

                {storeTrackingList.length === 0 && (
                  <div className="col-span-1 md:col-span-2 py-12 text-center text-zinc-400 font-medium bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-850 rounded-2xl">
                    No tienes tiendas registradas en seguimiento. Usa el formulario superior para comenzar.
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'launch' && (
          <ProductLaunchPanel
            refreshTrigger={refreshLaunchesTrigger}
            adAccounts={adAccounts}
            onAddAdAccount={(name) => {
              if (adAccounts.includes(name)) { showToastMsg('Esta cuenta ya existe', 'error'); return; }
              const updated = [...adAccounts, name].sort();
              saveAdAccounts(updated);
              setAdAccounts(updated);
              showToastMsg('Cuenta agregada');
            }}
            onRemoveAdAccount={(name) => {
              if (adAccounts.length <= 1) { showToastMsg('Se requiere al menos una cuenta disponible', 'error'); return; }
              const updated = adAccounts.filter(a => a !== name);
              saveAdAccounts(updated);
              setAdAccounts(updated);
              showToastMsg('Cuenta eliminada');
            }}
          />
        )}

      </main>

      {/* ── DETAIL DRAWER PANEL (SLIDE WINDOW) ── */}
      <AnimatePresence>
        {detailItem && (
          <>
            {/* BACKDROP */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailItem(null)}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs cursor-pointer"
            />
            {/* PANEL DRAG */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-full sm:w-[540px] bg-white dark:bg-zinc-900 border-l border-zinc-200 dark:border-zinc-800 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
                <div className="flex items-center gap-2">
                  <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950 rounded-lg text-indigo-600 dark:text-indigo-400">
                    <Layers className="w-4 h-4" />
                  </span>
                  <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-650">Ficha Técnica de Producto</h3>
                </div>
                <button
                  onClick={() => setDetailItem(null)}
                  className="p-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition text-zinc-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
                
                        {sanitizeImageUrl(detailItem.photo) ? (
                  <div className="w-full h-44 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-805 bg-transparent flex items-center justify-center p-1">
                    <img src={sanitizeImageUrl(detailItem.photo)} alt="Detail" className="w-full h-full object-contain rounded-xl" />
                  </div>
                ) : (
                  <div className="w-full h-32 rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-semibold uppercase tracking-wider bg-transparent">
                    Imagen del producto no provista
                  </div>
                )}

                <div className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed ${getCategoryTheme(detailItem.category).bg} ${getCategoryTheme(detailItem.category).border} ${getCategoryTheme(detailItem.category).text}`}>
                  <CheckCircle className="w-5 h-5 shrink-0" />
                  <div>
                    <span className="font-extrabold block mb-1">Veredicto Criterio</span>
                    El producto fue clasificado con un score de <span className="font-bold">{detailItem.score} puntos</span> en la categoría <span className="font-extrabold">{detailItem.category}</span>.
                  </div>
                </div>

                {/* FIELDS BREAKDOWN */}
                <div className="space-y-4">
                  {[
                    {
                      groupName: 'Datos Generales',
                      items: [
                        { label: 'Producto', val: detailItem.productName },
                        { label: 'Ingreso', val: detailItem.date },
                        { label: 'Plataforma', val: detailItem.platform },
                        { label: 'Enlace', val: detailItem.productLink, isLink: true },
                        { label: 'Palabras clave', val: detailItem.keywords }
                      ]
                    },
                    {
                      groupName: 'Finanzas e Inventarios',
                      items: [
                        { label: 'Precio Unitario Proveedor', val: detailItem.supplierPrice ? formatCurrency(detailItem.supplierPrice, 'Colombia') : '—', highlight: true },
                        { label: 'Cantidad competidores', val: detailItem.competitorCount },
                        { label: 'Precio Competencia promedio', val: detailItem.competitorPrice ? formatCurrency(detailItem.competitorPrice, 'Colombia') : '—' },
                        { label: 'Precio Sugerido 15% Ut', val: detailItem.suggestedPrice ? formatCurrency(detailItem.suggestedPrice, 'Colombia') : '—' },
                        { label: 'Precio Real Fijado', val: detailItem.sellPrice ? formatCurrency(detailItem.sellPrice, 'Colombia') : '—', highlight: true },
                        { label: 'Mapeo de proveedores', val: Array.isArray(detailItem.suppliers) ? detailItem.suppliers.join(', ') : '—' }
                      ]
                    },
                    {
                      groupName: 'Criterios Evaluados',
                      items: [
                        { label: 'Análisis de Catálogo Público', val: detailItem.catalogAvailable === 'Si' ? 'Sí' : 'No' },
                        { label: 'Permite Importación directa', val: detailItem.canImport === 'Si' ? 'Sí' : 'No' },
                        { label: 'Nivel ticket', val: detailItem.aov },
                        { label: 'Satisface necesidad real', val: detailItem.satisfiesNeed === 'Si' ? 'Sí' : 'No' },
                        { label: 'Causa efecto WOW', val: detailItem.wowEffect === 'Si' ? 'Sí' : 'No' },
                        { label: 'Desencadena nicho Black', val: detailItem.isBlackProduct === 'Si' ? 'Sí' : 'No' },
                        { label: 'Problema que resuelve', val: detailItem.needFulfilled || '—', longText: true }
                      ]
                    },
                    {
                      groupName: 'Desarrollo de Producto (IA Ready)',
                      isDev: true,
                      items: [
                        { label: 'Producto de Referencia', val: detailItem.devReferenceName || '—' },
                        { label: 'Descripción Competencia', val: detailItem.devDescription || '—' },
                        { label: 'Opiniones y Reviews', val: detailItem.devReviews || '—' },
                        { label: 'Tipo de Oferta', val: detailItem.offerType || '—' },
                        { label: 'Detalles de la Oferta', val: detailItem.offerDetails || '—' },
                        { label: 'Recursos Gráficos', val: detailItem.devGraphicResources || '', copyable: true },
                        { label: 'Recursos de Video', val: detailItem.devVideoResources || '', copyable: true }
                      ]
                    },
                    {
                      groupName: 'Campaña y Marketing',
                      items: [
                        { label: 'Tienda destino', val: detailItem.store },
                        { label: 'Colección de tienda', val: detailItem.collection },
                        { label: 'Estado activo campaña', val: detailItem.campaignStatus },
                        { label: 'Link de video creativo', val: detailItem.videoLink, isLink: true },
                        { label: 'Ángulo principal de venta', val: detailItem.sellingAngle, longText: true },
                        { label: 'Acción de testeo', val: detailItem.testAction, longText: true },
                        { label: 'Quien desarrolla activo', val: detailItem.developer },
                        { label: 'Notas adicionales', val: detailItem.notes || '—', longText: true }
                      ]
                    }
                  ].map((group, gIdx) => (
                    <div key={gIdx} className="space-y-2 border-b border-zinc-100 dark:border-zinc-800 pb-4 last:border-0 last:pb-0">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-[10px] uppercase font-extrabold tracking-widest text-zinc-400 dark:text-zinc-500 block">{group.groupName}</span>
                        {group.isDev && (
                          <button
                            type="button"
                            disabled={isCopyingPrompt}
                            onClick={() => handleCopyDetailItemDevInfo(detailItem)}
                            className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline transition flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isCopyingPrompt ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            {isCopyingPrompt ? 'Cargando...' : 'Copiar Prompt IA'}
                          </button>
                        )}
                      </div>
                      <div className="space-y-1.5 text-xs">
                        {group.isDev ? (
                          <>
                            {group.items.map((field, fIdx) => {
                            let isExpanded = false;
                            let setIsExpanded = (val: boolean | ((prev: boolean) => boolean)) => {};
                            let limit = 8;

                            if (fIdx === 0) {
                              isExpanded = isDetailRefNameExpanded;
                              setIsExpanded = setIsDetailRefNameExpanded;
                              limit = 3;
                            } else if (fIdx === 1) {
                              isExpanded = isDetailDescExpanded;
                              setIsExpanded = setIsDetailDescExpanded;
                              limit = 8;
                            } else if (fIdx === 2) {
                              isExpanded = isDetailReviewsExpanded;
                              setIsExpanded = setIsDetailReviewsExpanded;
                              limit = 8;
                            } else if (fIdx === 3) {
                              isExpanded = isDetailOfferTypeExpanded;
                              setIsExpanded = setIsDetailOfferTypeExpanded;
                              limit = 3;
                            } else if (fIdx === 4) {
                              isExpanded = isDetailOfferDetailsExpanded;
                              setIsExpanded = setIsDetailOfferDetailsExpanded;
                              limit = 8;
                            } else if (fIdx === 5) {
                              isExpanded = isDetailRecursosGraficosExpanded;
                              setIsExpanded = setIsDetailRecursosGraficosExpanded;
                              limit = 3;
                            } else if (fIdx === 6) {
                              isExpanded = isDetailRecursosVideoExpanded;
                              setIsExpanded = setIsDetailRecursosVideoExpanded;
                              limit = 3;
                            }

                            const hasContent = field.val && field.val !== '—' && field.val.trim() !== '';
                            const rawText = field.val || '—';
                            let showToggle = hasContent;
                            if (fIdx === 5 || fIdx === 6) {
                              const lines = rawText.split('\n');
                              const urlCount = lines.filter(l => l.trim().startsWith('http://') || l.trim().startsWith('https://')).length;
                              showToggle = urlCount > 3;
                            }

                            const card = (
                              <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 space-y-1.5 text-left">
                                <div className="flex justify-between items-center bg-transparent">
                                  <span className="text-zinc-500 dark:text-zinc-400 font-bold text-xs">{field.label}</span>
                                  {showToggle && (
                                    <button
                                      type="button"
                                      onClick={() => setIsExpanded(prev => !prev)}
                                      className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline select-none cursor-pointer"
                                    >
                                      {isExpanded ? 'Ver menos' : 'Ver más'}
                                    </button>
                                  )}
                                </div>
                                <div
                                  className="text-xs text-zinc-800 dark:text-zinc-205 font-semibold whitespace-pre-wrap leading-relaxed break-words text-left"
                                  style={fIdx === 5 || fIdx === 6 ? {} : (isExpanded ? {} : {
                                    display: '-webkit-box',
                                    WebkitLineClamp: limit,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden'
                                  })}
                                >
                                  {(() => {
                                    const text = field.val || '—';
                                    if (text === '—') return '—';

                                    if (fIdx === 5 || fIdx === 6) {
                                      const lines = text.split('\n');
                                      const urlLines: { trimmed: string; lIdx: number }[] = [];
                                      const nonUrlLines: { line: string; lIdx: number }[] = [];

                                      lines.forEach((line, lIdx) => {
                                        const trimmed = line.trim();
                                        if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
                                          urlLines.push({ trimmed, lIdx });
                                        } else {
                                          nonUrlLines.push({ line, lIdx });
                                        }
                                      });

                                      const displayUrlCount = isExpanded ? urlLines.length : Math.min(3, urlLines.length);

                                      return (
                                        <>
                                          {nonUrlLines.map(({ line, lIdx }) => (
                                            <div key={lIdx}>{line}</div>
                                          ))}
                                          {urlLines.slice(0, displayUrlCount).map(({ trimmed, lIdx }) => (
                                            <div key={lIdx} className="flex items-center gap-2 justify-between">
                                              <span className="text-indigo-600 dark:text-indigo-400 font-extrabold text-xs truncate">
                                                {trimmed.slice(0, 30)}...
                                              </span>
                                              <button
                                                onClick={() => { navigator.clipboard.writeText(trimmed); showToastMsg('Enlace copiado'); }}
                                                className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-lg transition cursor-pointer shrink-0"
                                              >
                                                Copiar enlace
                                              </button>
                                            </div>
                                          ))}
                                        </>
                                      );
                                    }

                                    const lines = text.split('\n');
                                    return lines.map((line, lIdx) => {
                                      const trimmed = line.trim();
                                      if (sanitizeUrl(trimmed)) {
                                        return (
                                          <div key={lIdx} className="truncate">
                                            <a
                                              href={sanitizeUrl(trimmed) || '#'}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              referrerPolicy="no-referrer"
                                              className="text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline"
                                            >
                                              {trimmed}
                                            </a>
                                          </div>
                                        );
                                      }
                                      return <div key={lIdx}>{line}</div>;
                                    });
                                  })()}
                                </div>
                              </div>
                            );

                            if (fIdx === 4) {
                              return (
                                <React.Fragment key={`dev-${fIdx}`}>
                                  {card}
                                  <ReferenceImagesSection images={detailItem.referenceImages} />
                                  <AiGenerationPanel
                                    container={aiContainer}
                                    analysis={detailItem}
                                  />
                                </React.Fragment>
                              );
                            }

                            return card;
                          })}
                          </>
                        ) : (
                          group.items.map((field, fIdx) => {
                            if (field.longText) {
                              return (
                                <ExpandableTextCard
                                  key={fIdx}
                                  label={field.label}
                                  text={field.val || ''}
                                  isExpanded={!!expandedLongText[field.label]}
                                  onToggle={() => toggleLongText(field.label)}
                                />
                              );
                            }
                            return (
                              <div key={fIdx} className="flex justify-between items-start py-1 px-1">
                                <span className="text-zinc-500 dark:text-zinc-400 font-medium shrink-0 w-36">{field.label}</span>
                                <span className={`text-right word-break break-words font-semibold text-zinc-850 dark:text-zinc-100 ${field.highlight ? 'text-indigo-600 dark:text-indigo-400 font-extrabold text-xs' : ''}`}>
                                  {field.isLink && sanitizeUrl(field.val) ? (
                                    <a href={sanitizeUrl(field.val) || '#'} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 font-bold underline hover:text-indigo-500 transition-colors">
                                      {field.val.length > 40 ? 'Ver enlace web' : field.val}
                                    </a>
                                  ) : (field as any).copyable && field.val ? (
                                    <div className="flex items-center gap-2 justify-end">
                                      <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[120px] md:max-w-[200px]">
                                        {field.val.slice(0, 20)}...
                                      </span>
                                      <button
                                        onClick={() => { navigator.clipboard.writeText(field.val); showToastMsg('Enlace copiado'); }}
                                        className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 bg-indigo-50 dark:bg-indigo-950/30 px-2 py-0.5 rounded-lg transition cursor-pointer shrink-0"
                                      >
                                        Copiar enlace
                                      </button>
                                    </div>
                                  ) : (
                                    field.val || '—'
                                  )}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  ))}
                </div>

              </div>

              <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex gap-2">
                <button
                  onClick={() => handleExportSingleJSON(detailItem)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-400 bg-white dark:bg-zinc-900 transition hover:bg-zinc-50 flex-1 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Descargar JSON
                </button>
                <button
                  onClick={() => {
                    triggerSearchEdit(detailItem.id || 0);
                    setDetailItem(null);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition flex-1 flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  <Edit className="w-4 h-4" />
                  Editar Análisis
                </button>
                <button
                  onClick={() => {
                    setShowStartLaunch(detailItem);
                    setStartLaunchStock(false);
                    setStartLaunchProveedor(false);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs transition flex-1 flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/10 cursor-pointer"
                >
                  <Rocket className="w-4 h-4" />
                  Iniciar Desarrollo
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── MODULAR CONFIG POPUP MODAL (EDIT SELECTS) ── */}
      <AnimatePresence>
        {activeConfigKey && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveConfigKey(null)}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/4 md:top-1/3 md:max-w-md mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <span className="font-extrabold text-sm uppercase tracking-wider text-zinc-750 flex items-center gap-1.5 flex-1">
                  <Settings className="w-4 h-4 text-indigo-500" />
                  {activeConfigKey === 'offerTypes' ? 'Tipos de Oferta' : 'Gestionar Variables'}
                </span>
                <button onClick={() => setActiveConfigKey(null)} className="p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-400 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3.5">
                {activeConfigKey === 'freightCosts' || activeConfigKey === 'adminCosts' || activeConfigKey === 'fulfillmentCosts' ? (
                  <div className="space-y-2.5">
                    <div className="text-[11px] text-zinc-500 font-medium">
                      {activeConfigKey === 'freightCosts' ? 'Configure País/Código de flete y su valor base:' :
                       activeConfigKey === 'adminCosts' ? 'Configure País/Código de costo adm. y su valor:' :
                       'Configure País/Código de costo de fulfillment y su valor:'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={newFleteCountry}
                        onChange={e => setNewFleteCountry(e.target.value)}
                        placeholder="Ej. CO o Colombia"
                        maxLength={20}
                        className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none"
                      />
                      <input
                        type="number"
                        value={newFleteValue}
                        onChange={e => setNewFleteValue(e.target.value)}
                        placeholder="Valor base ($)"
                        className="px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none"
                        onKeyDown={e => { if (e.key === 'Enter') handleAddConfigItem(); }}
                      />
                    </div>
                    <button
                      onClick={handleAddConfigItem}
                      className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-100/50 dark:shadow-none cursor-pointer"
                    >
                      {activeConfigKey === 'freightCosts' ? 'Agregar Flete por País' :
                       activeConfigKey === 'adminCosts' ? 'Agregar Costo Administrativo' :
                       'Agregar Costo Fulfillment'}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newConfigItem}
                      onChange={e => setNewConfigItem(e.target.value)}
                      placeholder={
                        activeConfigKey === 'destinationCountries' ? 'Agregar nuevo país...' :
                        activeConfigKey === 'offerTypes' ? 'Agregar nuevo tipo de oferta...' : 'Agregar nuevo elemento...'
                      }
                      maxLength={60}
                      className="flex-1 px-3 py-1.5 border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs focus:outline-none"
                      onKeyDown={e => { if (e.key === 'Enter') handleAddConfigItem(); }}
                    />
                    <button
                      onClick={handleAddConfigItem}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-md shadow-indigo-100 dark:shadow-none cursor-pointer"
                    >
                      Agregar
                    </button>
                  </div>
                )}

                <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1 scrollbar-thin text-xs">
                  {((activeConfigKey === 'developers' ? developers :
                     activeConfigKey === 'adAccounts' ? adAccounts :
                     activeConfigKey === 'stores' ? stores :
                     activeConfigKey === 'collections' ? collections :
                     activeConfigKey === 'actions' ? actions :
                     activeConfigKey === 'freightCosts' ? freightCosts :
                     activeConfigKey === 'adminCosts' ? adminCosts :
                     activeConfigKey === 'fulfillmentCosts' ? fulfillmentCostsList :
                     activeConfigKey === 'destinationCountries' ? countries :
                     activeConfigKey === 'offerTypes' ? offerTypes :
                     platforms) || []).map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-950 p-2 rounded-xl border border-zinc-100 dark:border-zinc-800/80">
                      <span className="font-bold text-zinc-800 dark:text-zinc-200">{item}</span>
                      <button
                        onClick={() => handleDeleteConfigItem(item)}
                        className="p-1 hover:bg-rose-100/50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg transition cursor-pointer"
                        title="Quitar elemento"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setActiveConfigKey(null)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold hover:bg-zinc-50 transition cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── START LAUNCH DIALOG ── */}
      <AnimatePresence>
        {showStartLaunch && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowStartLaunch(null)}
              className="fixed inset-0 z-50 bg-black backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/4 md:top-1/3 md:max-w-md mx-auto z-50 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                <Rocket className="w-5 h-5 text-amber-500" />
                <h4 className="font-extrabold text-sm uppercase tracking-wider text-zinc-700 dark:text-zinc-300">
                  Iniciar Desarrollo
                </h4>
              </div>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Antes de pasar <span className="font-bold text-zinc-700 dark:text-zinc-300">{showStartLaunch.productName}</span> a desarrollo, confirmá:
              </p>
              <div className="space-y-3">
                <label className="flex items-center gap-3 px-3 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={startLaunchStock}
                    onChange={e => setStartLaunchStock(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Stock/producto verificado — existencias reales confirmadas</span>
                </label>
                <label className="flex items-center gap-3 px-3 py-2.5 border border-zinc-200 dark:border-zinc-800 rounded-xl cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/40 transition-colors">
                  <input
                    type="checkbox"
                    checked={startLaunchProveedor}
                    onChange={e => setStartLaunchProveedor(e.target.checked)}
                    className="w-4 h-4 rounded border-zinc-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Proveedor confirmado — respondió y tiene disponibilidad</span>
                </label>
              </div>
              <p className="text-[10px] text-zinc-400 italic">
                Se crearán las etapas de desarrollo con los valores de tienda, ad account y ejecutor del análisis.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowStartLaunch(null)}
                  className="px-4 py-2 text-xs font-bold text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleStartLaunch}
                  disabled={!startLaunchStock || !startLaunchProveedor}
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-500 rounded-xl hover:bg-amber-600 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center gap-1.5"
                >
                  <Rocket className="w-3.5 h-3.5" />
                  Iniciar Desarrollo
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── CENTRAL CONFIRMATION DIALOG ── */}
      <AnimatePresence>
        {confirmDialog && confirmDialog.show && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDialog(null)}
              className="fixed inset-0 z-55 bg-black"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="fixed inset-x-4 top-1/3 md:max-w-md mx-auto z-55 bg-white dark:bg-zinc-900 border border-rose-200 dark:border-rose-950 p-6 rounded-2xl shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-2 text-rose-500 border-b border-rose-50 dark:border-rose-950 pb-3">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h4 className="font-extrabold text-sm uppercase tracking-wider">{confirmDialog.title}</h4>
              </div>

              <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {confirmDialog.message}
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 rounded-xl text-xs font-bold text-zinc-650 hover:bg-zinc-50 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={async () => {
                    await confirmDialog.action();
                    setConfirmDialog(null);
                  }}
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold transition shadow-md shadow-rose-600/10 cursor-pointer"
                >
                  Confirmar operación
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
