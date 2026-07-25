import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle,
  Copy,
  Download,
  Edit,
  Layers,
  Loader2,
  Rocket,
  X,
} from 'lucide-react';
import { Analysis } from '@/types';
import { getCategoryTheme } from '@/utils/categoryTheme';
import { sanitizeUrl, sanitizeImageUrl } from '@/utils/sanitize';
import { formatCurrency } from '@/utils/calculator';

export interface HistoryDetailDrawerProps {
  item: Analysis | null;
  isCopyingPrompt: boolean;
  isCopyingProductData?: boolean;
  onClose: () => void;
  onExportSingle: (item: Analysis) => void;
  onCopyPrompt: (item: Analysis) => void;
  onCopyProductData?: (item: Analysis) => void;
  onCopyLink?: (text: string) => void;
  onEdit: (id: number) => void;
  onLaunch: (item: Analysis) => void;
}

interface FieldItem {
  label: string;
  val?: string | number;
  isLink?: boolean;
  longText?: boolean;
  copyable?: boolean;
  highlight?: boolean;
}

interface FieldGroup {
  groupName: string;
  isDev?: boolean;
  items: FieldItem[];
}

const ReferenceImagesSection: React.FC<{ images?: string[] }> = ({ images }) => (
  <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 space-y-1.5 text-left">
    <span className="text-zinc-500 dark:text-zinc-400 font-bold text-xs block">
      Imágenes de Referencia
    </span>
    {images && images.length > 0 ? (
      <div className="grid grid-cols-8 gap-2">
        {images.map((img, idx) => (
          <div
            key={idx}
            className="aspect-square rounded-xl border border-zinc-200 dark:border-zinc-800 bg-transparent overflow-hidden"
          >
            <img
              src={sanitizeImageUrl(img)}
              alt={`Referencia ${idx + 1}`}
              className="w-full h-full object-cover"
            />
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
        style={
          isExpanded
            ? {}
            : {
                display: '-webkit-box',
                WebkitLineClamp: lineLimit,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }
        }
      >
        {hasContent ? text : '—'}
      </div>
    </div>
  );
};

export const HistoryDetailDrawer: React.FC<HistoryDetailDrawerProps> = ({
  item,
  isCopyingPrompt,
  isCopyingProductData,
  onClose,
  onExportSingle,
  onCopyPrompt,
  onCopyProductData,
  onCopyLink,
  onEdit,
  onLaunch,
}) => {
  const [isDetailRefNameExpanded, setIsDetailRefNameExpanded] = useState(false);
  const [isDetailDescExpanded, setIsDetailDescExpanded] = useState(false);
  const [isDetailReviewsExpanded, setIsDetailReviewsExpanded] = useState(false);
  const [isDetailRecursosGraficosExpanded, setIsDetailRecursosGraficosExpanded] = useState(false);
  const [isDetailRecursosVideoExpanded, setIsDetailRecursosVideoExpanded] = useState(false);
  const [isDetailOfferTypeExpanded, setIsDetailOfferTypeExpanded] = useState(false);
  const [isDetailOfferDetailsExpanded, setIsDetailOfferDetailsExpanded] = useState(false);
  const [expandedLongText, setExpandedLongText] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (item) {
      setIsDetailRefNameExpanded(false);
      setIsDetailDescExpanded(false);
      setIsDetailReviewsExpanded(false);
      setIsDetailRecursosGraficosExpanded(false);
      setIsDetailRecursosVideoExpanded(false);
      setIsDetailOfferTypeExpanded(false);
      setIsDetailOfferDetailsExpanded(false);
      setExpandedLongText({});
    }
  }, [item?.id]);

  const toggleLongText = (key: string) => {
    setExpandedLongText((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (!item) return null;

  const cardTheme = getCategoryTheme(item.category);

  const groups: FieldGroup[] = [
    {
      groupName: 'Datos Generales',
      items: [
        { label: 'Producto', val: item.productName },
        { label: 'Ingreso', val: item.date },
        { label: 'Plataforma', val: item.platform },
        { label: 'Enlace', val: item.productLink, isLink: true },
        { label: 'Palabras clave', val: item.keywords },
      ],
    },
    {
      groupName: 'Finanzas e Inventarios',
      items: [
        {
          label: 'Precio Unitario Proveedor',
          val: item.supplierPrice ? formatCurrency(item.supplierPrice, 'Colombia') : '—',
          highlight: true,
        },
        { label: 'Cantidad competidores', val: item.competitorCount },
        {
          label: 'Precio Competencia promedio',
          val: item.competitorPrice ? formatCurrency(item.competitorPrice, 'Colombia') : '—',
        },
        {
          label: 'Precio Sugerido 15% Ut',
          val: item.suggestedPrice ? formatCurrency(item.suggestedPrice, 'Colombia') : '—',
        },
        {
          label: 'Precio Real Fijado',
          val: item.sellPrice ? formatCurrency(item.sellPrice, 'Colombia') : '—',
          highlight: true,
        },
        {
          label: 'Mapeo de proveedores',
          val: Array.isArray(item.suppliers) ? item.suppliers.join(', ') : '—',
        },
      ],
    },
    {
      groupName: 'Criterios Evaluados',
      items: [
        { label: 'Análisis de Catálogo Público', val: item.catalogAvailable === 'Si' ? 'Sí' : 'No' },
        { label: 'Permite Importación directa', val: item.canImport === 'Si' ? 'Sí' : 'No' },
        { label: 'Nivel ticket', val: item.aov },
        { label: 'Satisface necesidad real', val: item.satisfiesNeed === 'Si' ? 'Sí' : 'No' },
        { label: 'Causa efecto WOW', val: item.wowEffect === 'Si' ? 'Sí' : 'No' },
        { label: 'Desencadena nicho Black', val: item.isBlackProduct === 'Si' ? 'Sí' : 'No' },
        { label: 'Problema que resuelve', val: item.needFulfilled || '—', longText: true },
      ],
    },
    {
      groupName: 'Desarrollo de Producto (IA Ready)',
      isDev: true,
      items: [
        { label: 'Producto de Referencia', val: item.devReferenceName || '—' },
        { label: 'Descripción Competencia', val: item.devDescription || '—' },
        { label: 'Opiniones y Reviews', val: item.devReviews || '—' },
        { label: 'Tipo de Oferta', val: item.offerType || '—' },
        { label: 'Detalles de la Oferta', val: item.offerDetails || '—' },
        { label: 'Recursos Gráficos', val: item.devGraphicResources || '', copyable: true },
        { label: 'Recursos de Video', val: item.devVideoResources || '', copyable: true },
      ],
    },
    {
      groupName: 'Campaña y Marketing',
      items: [
        { label: 'Tienda destino', val: item.store },
        { label: 'Colección de tienda', val: item.collection },
        { label: 'Estado activo campaña', val: item.campaignStatus },
        { label: 'Link de video creativo', val: item.videoLink, isLink: true },
        { label: 'Ángulo principal de venta', val: item.sellingAngle, longText: true },
        { label: 'Acción de testeo', val: item.testAction, longText: true },
        { label: 'Quien desarrolla activo', val: item.developer },
        { label: 'Notas adicionales', val: item.notes || '—', longText: true },
      ],
    },
  ];

  const renderDevField = (field: FieldItem, fIdx: number) => {
    let isExpanded = false;
    let setIsExpanded: (val: boolean | ((prev: boolean) => boolean)) => void = () => {};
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

    const hasContent = field.val && field.val !== '—' && String(field.val).trim() !== '';
    const rawText = String(field.val || '—');
    let showToggle = !!hasContent;
    if (fIdx === 5 || fIdx === 6) {
      const lines = rawText.split('\n');
      const urlCount = lines.filter(
        (l) => l.trim().startsWith('http://') || l.trim().startsWith('https://')
      ).length;
      showToggle = urlCount > 3;
    }

    const card = (
      <div className="bg-zinc-50 dark:bg-zinc-950/40 p-3 rounded-xl border border-zinc-150 dark:border-zinc-850 space-y-1.5 text-left">
        <div className="flex justify-between items-center bg-transparent">
          <span className="text-zinc-500 dark:text-zinc-400 font-bold text-xs">{field.label}</span>
          {showToggle && (
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline select-none cursor-pointer"
            >
              {isExpanded ? 'Ver menos' : 'Ver más'}
            </button>
          )}
        </div>
        <div
          className="text-xs text-zinc-800 dark:text-zinc-205 font-semibold whitespace-pre-wrap leading-relaxed break-words text-left"
          style={
            fIdx === 5 || fIdx === 6
              ? {}
              : isExpanded
                ? {}
                : {
                    display: '-webkit-box',
                    WebkitLineClamp: limit,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }
          }
        >
          {(() => {
            const text = String(field.val || '—');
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
                        onClick={() => {
                          navigator.clipboard.writeText(trimmed);
                          onCopyLink?.(trimmed);
                        }}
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
          <ReferenceImagesSection images={item.referenceImages} />
        </React.Fragment>
      );
    }

    return card;
  };

  return (
    <AnimatePresence>
      {item && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black backdrop-blur-xs cursor-pointer"
          />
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
                <h3 className="font-extrabold text-sm uppercase tracking-wider text-zinc-650">
                  Ficha Técnica de Producto
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isCopyingProductData}
                  onClick={() => onCopyProductData?.(item)}
                  className="text-[10px] text-indigo-600 dark:text-indigo-400 font-extrabold hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCopyingProductData ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {isCopyingProductData ? 'Copiando...' : 'Copiar datos producto'}
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 transition text-zinc-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-thin">
              {sanitizeImageUrl(item.photo) ? (
                <div className="w-full h-44 rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-805 bg-transparent flex items-center justify-center p-1">
                  <img
                    src={sanitizeImageUrl(item.photo)}
                    alt="Detail"
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="w-full h-32 rounded-2xl border-2 border-dashed border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400 text-xs font-semibold uppercase tracking-wider bg-transparent">
                  Imagen del producto no provista
                </div>
              )}

              <div
                className={`p-4 rounded-xl border flex gap-3 text-xs leading-relaxed ${cardTheme.bg} ${cardTheme.border} ${cardTheme.text}`}
              >
                <CheckCircle className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-extrabold block mb-1">Veredicto Criterio</span>
                  El producto fue clasificado con un score de{' '}
                  <span className="font-bold">{item.score} puntos</span> en la categoría{' '}
                  <span className="font-extrabold">{item.category}</span>.
                </div>
              </div>

              <div className="space-y-4">
                {groups.map((group, gIdx) => (
                  <div
                    key={gIdx}
                    className="space-y-2 border-b border-zinc-100 dark:border-zinc-800 pb-4 last:border-0 last:pb-0"
                  >
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-[10px] uppercase font-extrabold tracking-widest text-zinc-400 dark:text-zinc-500 block">
                        {group.groupName}
                      </span>
                      {group.isDev && (
                        <button
                          type="button"
                          disabled={isCopyingPrompt}
                          onClick={() => onCopyPrompt(item)}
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
                        <>{group.items.map((field, fIdx) => renderDevField(field, fIdx))}</>
                      ) : (
                        group.items.map((field, fIdx) => {
                          if (field.longText) {
                            return (
                              <ExpandableTextCard
                                key={fIdx}
                                label={field.label}
                                text={String(field.val || '')}
                                isExpanded={!!expandedLongText[field.label]}
                                onToggle={() => toggleLongText(field.label)}
                              />
                            );
                          }
                          return (
                            <div key={fIdx} className="flex justify-between items-start py-1 px-1">
                              <span className="text-zinc-500 dark:text-zinc-400 font-medium shrink-0 w-36">
                                {field.label}
                              </span>
                              <span
                                className={`text-right word-break break-words font-semibold text-zinc-850 dark:text-zinc-100 ${
                                  field.highlight
                                    ? 'text-indigo-600 dark:text-indigo-400 font-extrabold text-xs'
                                    : ''
                                }`}
                              >
                                {field.isLink && sanitizeUrl(String(field.val)) ? (
                                  <a
                                    href={sanitizeUrl(String(field.val)) || '#'}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-indigo-600 dark:text-indigo-400 font-bold underline hover:text-indigo-500 transition-colors"
                                  >
                                    {String(field.val).length > 40 ? 'Ver enlace web' : field.val}
                                  </a>
                                ) : field.copyable && field.val ? (
                                  <div className="flex items-center gap-2 justify-end">
                                    <span className="text-xs text-zinc-600 dark:text-zinc-400 truncate max-w-[120px] md:max-w-[200px]">
                                      {String(field.val).slice(0, 20)}...
                                    </span>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(String(field.val));
                                        onCopyLink?.(String(field.val));
                                      }}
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
                onClick={() => onExportSingle(item)}
                className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-400 bg-white dark:bg-zinc-900 transition hover:bg-zinc-50 flex-1 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Descargar JSON
              </button>
              <button
                onClick={() => onEdit(item.id || 0)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition flex-1 flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                <Edit className="w-4 h-4" />
                Editar Análisis
              </button>
              <button
                onClick={() => onLaunch(item)}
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
  );
};
