/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  TrendingUp,
  Plus,
  Trash2,
  Save,
  FileUp,
  ChevronDown,
  ChevronUp,
  Coins,
  Edit,
  Sun,
  Moon,
  Settings,
  Video,
  Link as LinkIcon,
  Search,
  HelpCircle,
  AlertTriangle,
  Info,
  Calendar,
  DollarSign,
  Briefcase,
  X,
  PlusCircle,
  Tag,
  Lightbulb,
  Store,
  Pencil,
  Check,
} from 'lucide-react';

import { Analysis, CalcParams, Country } from './types';

import {
  AnalysisFormContainer,
  IndexedDbAnalysisRepository,
  IndexedDbDraftStore,
  CalculatorPriceCalculator,
  ScoringProductScorer,
  ToastNotifierAdapter,
  StaticConfigProvider,
} from './features/analysis';
import {
  HistoryContainer,
  IndexedDbHistoryRepository,
  JsonFileExporter,
  JsonFileImporter,
  StaticHistoryConfigProvider,
  AppHistoryNavigator,
  AppConfirmationDialog,
  MasterPromptGenerator,
  ProductDataTextFormatter,
} from './features/history';
import {
  TrackingContainer,
  IndexedDbTrackingRepository,
  TrackingConfirmationDialog,
} from './features/tracking';
import {
  getAll,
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
} from './db';

import CustomSelect from './components/CustomSelect';
import LaunchManager from './presentation/launches/LaunchManager';

import {
  calcularPrecios,
  FREIGHT_BASE,
  CPA2_BY_COUNTRY,
  formatCurrency
} from './utils/calculator';



import { createContainer } from '@/infrastructure/container';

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

  // active editing identifier
  const [editingId, setEditingId] = useState<number | null>(null);

  // Product launch request triggered from the history/detail drawer.
  // The actual launch state and logic live in LaunchManager.
  const [pendingLaunchAnalysis, setPendingLaunchAnalysis] = useState<Analysis | null>(null);

  // Manage config modal states
  const [activeConfigKey, setActiveConfigKey] = useState<'developers' | 'adAccounts' | 'stores' | 'collections' | 'actions' | 'platforms' | 'freightCosts' | 'destinationCountries' | 'adminCosts' | 'fulfillmentCosts' | 'offerTypes' | null>(null);
  const [newConfigItem, setNewConfigItem] = useState<string>('');
  const [newFleteCountry, setNewFleteCountry] = useState<string>('');
  const [newFleteValue, setNewFleteValue] = useState<string>('');
  const [editingConfigItem, setEditingConfigItem] = useState<string | null>(null);
  const [editingConfigValue, setEditingConfigValue] = useState<string>('');

  // General alert dialog states
  const [confirmDialog, setConfirmDialog] = useState<{
    show: boolean;
    title: string;
    message: string;
    action: () => void | Promise<void>;
  } | null>(null);

  // Toast notifier states
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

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

  useEffect(() => {
    setEditingConfigItem(null);
    setEditingConfigValue('');
  }, [activeConfigKey]);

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

      // Restore persisted calculator cost selections (kept until the user changes them)
      const restoredFreight = parseSavedCalcSelection(localStorage.getItem(CALC_SELECTED_FREIGHT_KEY), flts);
      const restoredAdminCost = parseSavedCalcSelection(localStorage.getItem(CALC_SELECTED_ADMIN_COST_KEY), c_adm);
      const restoredFulfillment = parseSavedCalcSelection(localStorage.getItem(CALC_SELECTED_FULFILLMENT_KEY), fffs);

      const savedTaxPct = localStorage.getItem(CALC_TAX_PCT_KEY);
      const savedCpa2 = localStorage.getItem(CALC_CPA2_KEY);
      const restoredTaxPct = savedTaxPct !== null && !isNaN(Number(savedTaxPct)) ? Number(savedTaxPct) : undefined;
      const restoredCpa2 = savedCpa2 !== null && !isNaN(Number(savedCpa2)) ? Number(savedCpa2) : undefined;

      if (
        restoredFreight !== undefined || restoredAdminCost !== undefined || restoredFulfillment !== undefined ||
        restoredTaxPct !== undefined || restoredCpa2 !== undefined
      ) {
        setCalcParams(prev => ({
          ...prev,
          baseFreight: restoredFreight !== undefined ? restoredFreight : prev.baseFreight,
          costAdm: restoredAdminCost !== undefined ? restoredAdminCost : prev.costAdm,
          fulfillmentCost: restoredFulfillment !== undefined ? restoredFulfillment : prev.fulfillmentCost,
          taxPct: restoredTaxPct !== undefined ? restoredTaxPct : prev.taxPct,
          cpa2: restoredCpa2 !== undefined ? restoredCpa2 : prev.cpa2,
        }));
      }

    } catch (err) {
      console.error('Initial DB Load error: ', err);
    }
  };

  const showToastMsg = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const toastNotifier = useMemo(() => new ToastNotifierAdapter(showToastMsg), [showToastMsg]);
  const repository = useMemo(() => new IndexedDbAnalysisRepository(), []);
  const draftStore = useMemo(() => new IndexedDbDraftStore(), []);
  const priceCalculator = useMemo(() => new CalculatorPriceCalculator(), []);
  const productScorer = useMemo(() => new ScoringProductScorer(), []);
  const configProvider = useMemo(
    () =>
      new StaticConfigProvider({
        developers,
        stores,
        collections,
        actions,
        platforms,
        offerTypes,
        freightCosts,
        destinationCountries: countries,
        adminCosts,
        fulfillmentCosts: fulfillmentCostsList,
      }),
    [developers, stores, collections, actions, platforms, offerTypes, freightCosts, countries, adminCosts, fulfillmentCostsList]
  );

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

  // Execute calculator with current params
  const currentCalcResult = calcularPrecios(calcParams);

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

  // Persist calculator cost selections so they survive page reloads
  const CALC_SELECTED_FREIGHT_KEY = 'calcSelectedFreight';
  const CALC_SELECTED_ADMIN_COST_KEY = 'calcSelectedAdminCost';
  const CALC_SELECTED_FULFILLMENT_KEY = 'calcSelectedFulfillment';
  const CALC_TAX_PCT_KEY = 'calcTaxPct';
  const CALC_CPA2_KEY = 'calcCpa2';

  const persistCalcSelection = (key: string, value: number | null) => {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, String(value));
    }
  };

  // Parse a saved selection only if it still exists in the given list
  const parseSavedCalcSelection = (raw: string | null, list: string[]): number | undefined => {
    if (raw === null) return undefined;
    const num = Number(raw);
    if (isNaN(num)) return undefined;
    return list.some(item => Number(item.split(' - ')[1]) === num) ? num : undefined;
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

    persistCalcSelection(CALC_SELECTED_FREIGHT_KEY, baseFreightVal);
    persistCalcSelection(CALC_SELECTED_ADMIN_COST_KEY, costAdmVal);
    persistCalcSelection(CALC_SELECTED_FULFILLMENT_KEY, fulfillmentCostVal);
    persistCalcSelection(CALC_CPA2_KEY, CPA2_BY_COUNTRY[country] || null);

    localStorage.setItem('selectedCountry', country);
  };

  const triggerSearchEdit = (id: number) => {
    setEditingId(id);
    setActiveTab('analysis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

  // Edit an existing config item (single-value lists and dual-field cost items)
  const handleEditConfigItem = async () => {
    if (!activeConfigKey || !editingConfigItem) return;

    const isDualField =
      activeConfigKey === 'freightCosts' ||
      activeConfigKey === 'adminCosts' ||
      activeConfigKey === 'fulfillmentCosts';

    try {
      let updated: string[] = [];

      if (isDualField) {
        const parts = editingConfigItem.split(' - ');
        if (parts.length < 2) {
          showToastMsg('Formato de costo inválido', 'error');
          return;
        }
        const countryCode = parts[0].trim();
        const newValue = Number(editingConfigValue);
        if (isNaN(newValue) || newValue < 0) {
          showToastMsg('Ingresa un valor de costo válido', 'error');
          return;
        }

        const newItemStr = `${countryCode} - ${newValue}`;
        if (newItemStr === editingConfigItem) {
          setEditingConfigItem(null);
          setEditingConfigValue('');
          return;
        }

        if (activeConfigKey === 'freightCosts') {
          if (freightCosts.includes(newItemStr)) {
            showToastMsg('Este flete ya existe', 'error');
            return;
          }
          updated = freightCosts.map(i => (i === editingConfigItem ? newItemStr : i)).sort();
          await saveFreightCosts(updated);
          setFreightCosts(updated);
        } else if (activeConfigKey === 'adminCosts') {
          if (adminCosts.includes(newItemStr)) {
            showToastMsg('Este costo administrativo ya existe', 'error');
            return;
          }
          updated = adminCosts.map(i => (i === editingConfigItem ? newItemStr : i)).sort();
          await saveAdminCosts(updated);
          setAdminCosts(updated);
        } else {
          if (fulfillmentCostsList.includes(newItemStr)) {
            showToastMsg('Este costo de fulfillment ya existe', 'error');
            return;
          }
          updated = fulfillmentCostsList.map(i => (i === editingConfigItem ? newItemStr : i)).sort();
          await saveFulfillmentCosts(updated);
          setFulfillmentCostsList(updated);
        }

        const currentCountry = calcParams.country;
        const countrySearch = currentCountry.toUpperCase();
        const countryShort = currentCountry.substring(0, 2).toUpperCase();
        const itemKey = countryCode.toUpperCase();
        if (itemKey === countrySearch || itemKey === countryShort) {
          setCalcParams(prev => ({
            ...prev,
            baseFreight: activeConfigKey === 'freightCosts' ? newValue : prev.baseFreight,
            costAdm: activeConfigKey === 'adminCosts' ? newValue : prev.costAdm,
            fulfillmentCost: activeConfigKey === 'fulfillmentCosts' ? newValue : prev.fulfillmentCost,
          }));
          if (activeConfigKey === 'freightCosts') {
            persistCalcSelection(CALC_SELECTED_FREIGHT_KEY, newValue);
          } else if (activeConfigKey === 'adminCosts') {
            persistCalcSelection(CALC_SELECTED_ADMIN_COST_KEY, newValue);
          } else {
            persistCalcSelection(CALC_SELECTED_FULFILLMENT_KEY, newValue);
          }
        }
      } else {
        const trimmed = editingConfigValue.trim();
        if (!trimmed) {
          showToastMsg('Ingresa un valor válido', 'error');
          return;
        }
        if (trimmed === editingConfigItem) {
          setEditingConfigItem(null);
          setEditingConfigValue('');
          return;
        }

        if (activeConfigKey === 'developers') {
          if (developers.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = developers.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveDevelopers(updated);
          setDevelopers(updated);
        } else if (activeConfigKey === 'adAccounts') {
          if (adAccounts.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = adAccounts.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveAdAccounts(updated);
          setAdAccounts(updated);
        } else if (activeConfigKey === 'stores') {
          if (stores.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = stores.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveStores(updated);
          setStores(updated);
        } else if (activeConfigKey === 'collections') {
          if (collections.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = collections.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveCollections(updated);
          setCollections(updated);
        } else if (activeConfigKey === 'actions') {
          if (actions.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = actions.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveActions(updated);
          setActions(updated);
        } else if (activeConfigKey === 'platforms') {
          if (platforms.includes(trimmed)) { showToastMsg('Este elemento ya existe', 'error'); return; }
          updated = platforms.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await savePlatforms(updated);
          setPlatforms(updated);
        } else if (activeConfigKey === 'destinationCountries') {
          if (countries.includes(trimmed)) { showToastMsg('Este país ya existe', 'error'); return; }
          updated = countries.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveDestinationCountries(updated);
          setCountries(updated);
        } else if (activeConfigKey === 'offerTypes') {
          if (offerTypes.includes(trimmed)) { showToastMsg('Este tipo de oferta ya existe', 'error'); return; }
          updated = offerTypes.map(i => (i === editingConfigItem ? trimmed : i)).sort();
          await saveOfferTypes(updated);
          setOfferTypes(updated);
        } else {
          return;
        }
      }

      setEditingConfigItem(null);
      setEditingConfigValue('');
      showToastMsg('Valor actualizado');
    } catch (err: any) {
      showToastMsg(err.message || 'Error al actualizar', 'error');
    }
  };

  // History feature adapters
  const historyRepository = useMemo(() => new IndexedDbHistoryRepository(), []);
  const historyFileExporter = useMemo(() => new JsonFileExporter(), []);
  const historyFileImporter = useMemo(() => new JsonFileImporter(), []);
  const historyConfigProvider = useMemo(
    () => new StaticHistoryConfigProvider({ collections }),
    [collections]
  );
  const historyNavigator = useMemo(
    () => new AppHistoryNavigator({
      setEditingId,
      setActiveTab,
      setPendingLaunchAnalysis,
    }),
    [setEditingId, setActiveTab, setPendingLaunchAnalysis]
  );
  const historyConfirmDialog = useMemo(
    () => new AppConfirmationDialog(setConfirmDialog),
    [setConfirmDialog]
  );
  const historyAiPromptGenerator = useMemo(
    () => new MasterPromptGenerator(),
    []
  );
  const historyProductDataFormatter = useMemo(
    () => new ProductDataTextFormatter(),
    []
  );

  // Tracking feature adapters
  const trackingRepository = useMemo(() => new IndexedDbTrackingRepository(), []);
  const trackingConfirmDialog = useMemo(
    () => new TrackingConfirmationDialog(setConfirmDialog),
    [setConfirmDialog]
  );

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
              Seguimientos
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
          <AnalysisFormContainer
            key={editingId ?? 'new'}
            editingId={editingId}
            repository={repository}
            priceCalculator={priceCalculator}
            productScorer={productScorer}
            toastNotifier={toastNotifier}
            configProvider={configProvider}
            draftStore={draftStore}
            calcParams={calcParams}
            onCalcParamsChange={setCalcParams}
            onSaved={() => {
              refreshAllData();
              setEditingId(null);
              setActiveTab('products');
            }}
            onReset={() => setEditingId(null)}
            onManageConfig={setActiveConfigKey}
            onDeleteRequest={(id) => {
              setConfirmDialog({
                show: true,
                title: 'Eliminar Producto',
                message: '¿Eliminar permanentemente el producto?',
                action: async () => {
                  await repository.delete(id);
                  setEditingId(null);
                  refreshAllData();
                  setActiveTab('products');
                },
              });
            }}
          />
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
                          persistCalcSelection(CALC_SELECTED_FREIGHT_KEY, num);
                        } else {
                          setCalcParams(p => ({ ...p, baseFreight: null }));
                          persistCalcSelection(CALC_SELECTED_FREIGHT_KEY, null);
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
                          persistCalcSelection(CALC_SELECTED_ADMIN_COST_KEY, num);
                        } else {
                          setCalcParams(p => ({ ...p, costAdm: 0 }));
                          persistCalcSelection(CALC_SELECTED_ADMIN_COST_KEY, null);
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
                          persistCalcSelection(CALC_SELECTED_FULFILLMENT_KEY, num);
                        } else {
                          setCalcParams(p => ({ ...p, fulfillmentCost: 0 }));
                          persistCalcSelection(CALC_SELECTED_FULFILLMENT_KEY, null);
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
                      onChange={e => {
                        const num = Number(e.target.value);
                        setCalcParams(p => ({ ...p, taxPct: num }));
                        persistCalcSelection(CALC_TAX_PCT_KEY, num);
                      }}
                      className="w-full px-2 py-1.5 border border-zinc-200 dark:border-zinc-800/80 rounded-xl bg-zinc-50 dark:bg-zinc-950"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-zinc-400 mb-1">CPA 2 ($)</label>
                    <input
                      type="number"
                      value={calcParams.cpa2 !== null ? calcParams.cpa2 : ''}
                      onChange={e => {
                        const num = e.target.value ? Number(e.target.value) : null;
                        setCalcParams(p => ({ ...p, cpa2: num }));
                        persistCalcSelection(CALC_CPA2_KEY, num);
                      }}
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

        {activeTab === 'products' && (
          <HistoryContainer
            products={productList}
            repository={historyRepository}
            configProvider={historyConfigProvider}
            fileExporter={historyFileExporter}
            fileImporter={historyFileImporter}
            confirmationDialog={historyConfirmDialog}
            aiPromptGenerator={historyAiPromptGenerator}
            productDataFormatter={historyProductDataFormatter}
            toastNotifier={toastNotifier}
            navigator={historyNavigator}
            onDataChange={refreshAllData}
          />
        )}

        {/* TAB 4: SEGUIMIENTO DE TIENDAS */}
        {activeTab === 'tracking' && (
          <TrackingContainer
            repository={trackingRepository}
            confirmationDialog={trackingConfirmDialog}
            toastNotifier={toastNotifier}
          />
        )}

        {activeTab === 'launch' && (
          <LaunchManager
            activeTab={activeTab}
            analyses={productList}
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
            onShowToast={showToastMsg}
            pendingStartAnalysis={pendingLaunchAnalysis}
            onPendingStartResolved={() => setPendingLaunchAnalysis(null)}
          />
        )}

      </main>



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
                    <div key={idx} className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-950 p-2 rounded-xl border border-zinc-100 dark:border-zinc-800/80 gap-2">
                      {editingConfigItem === item ? (
                        (activeConfigKey === 'freightCosts' || activeConfigKey === 'adminCosts' || activeConfigKey === 'fulfillmentCosts') ? (
                          <div className="flex items-center gap-1.5 flex-1 min-w-0">
                            <span className="font-bold text-zinc-800 dark:text-zinc-200 shrink-0">{item.split(' - ')[0]} -</span>
                            <input
                              type="number"
                              value={editingConfigValue}
                              onChange={e => setEditingConfigValue(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') handleEditConfigItem();
                                if (e.key === 'Escape') { setEditingConfigItem(null); setEditingConfigValue(''); }
                              }}
                              autoFocus
                              className="flex-1 min-w-0 px-2 py-1 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 rounded-lg text-xs focus:outline-none"
                            />
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={editingConfigValue}
                            onChange={e => setEditingConfigValue(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleEditConfigItem();
                              if (e.key === 'Escape') { setEditingConfigItem(null); setEditingConfigValue(''); }
                            }}
                            maxLength={60}
                            autoFocus
                            className="flex-1 min-w-0 px-2 py-1 border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 rounded-lg text-xs font-bold focus:outline-none"
                          />
                        )
                      ) : (
                        <span className="font-bold text-zinc-800 dark:text-zinc-200 truncate">{item}</span>
                      )}
                      <div className="flex items-center gap-1 shrink-0">
                        {editingConfigItem === item ? (
                          <button
                            onClick={handleEditConfigItem}
                            className="p-1 hover:bg-emerald-100/50 dark:hover:bg-emerald-950/20 text-emerald-600 rounded-lg transition cursor-pointer"
                            title="Guardar valor"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              const isDualField = activeConfigKey === 'freightCosts' || activeConfigKey === 'adminCosts' || activeConfigKey === 'fulfillmentCosts';
                              setEditingConfigItem(item);
                              setEditingConfigValue(isDualField ? (item.split(' - ')[1] || '') : item);
                            }}
                            className="p-1 hover:bg-indigo-100/50 dark:hover:bg-indigo-950/20 text-indigo-500 rounded-lg transition cursor-pointer"
                            title="Editar valor"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDeleteConfigItem(item)}
                          className="p-1 hover:bg-rose-100/50 dark:hover:bg-rose-950/20 text-rose-500 rounded-lg transition cursor-pointer"
                          title="Quitar elemento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
