# Plan de Implementación: Rediseño UX/UI de Assets Creativos

## 1. Resumen
Aplicar el rediseño propuesto en `Análisis y Rediseño de Flujo UX_UI - Assets Creativos.pdf` al card/stage `assets` de `ProductLaunchPanel`, conservando la paleta y estilo actuales (Tailwind v4, acentos índigo/naranja/verde éxito, fondos zinc).

## 2. Alcance
- **Card de Assets Creativos rediseñado**: auto-despliegue de ítems, ficha de producción inline, costo visible como chip editable, checklist de entregables y resumen de inversión.
- **Modal "Ver resultado" con tabs**: Scene / Sample Context / Guión.
- **Matriz de costos**: sumatoria por ángulo y total de etapa, soportando COP, tokens e insumos físicos.

## 3. Cambios en estructura de datos (`src/types.ts`)

### 3.1 `LaunchStageItem` — ampliar campos
```ts
export interface LaunchStageItem {
  ...
  // Costo: soporte multiformato (COP, tokens, trueque físico)
  costType?: 'cop' | 'token' | 'barter';
  costLabel?: string;          // ej: "15,000 COP", "2 Licuadoras"

  // Checklist de entregables post-generación
  deliverables?: {
    rawVideoRecorded: boolean;
    thumbnailDesigned: boolean;
    horizontalFormat: boolean;
  };
}
```

### 3.2 Nuevo tipo helper
```ts
export type AssetCostType = 'cop' | 'token' | 'barter';
```

## 4. Migración de datos (`src/db.ts`)
Actualizar la función de migración legacy para:
1. Inicializar `costType = 'cop'` y `costLabel` a partir de `cost` existente.
2. Inicializar `deliverables` con todos `false` si no existe.
3. Conservar campos `scene`, `sampleContext`, `script`, `music`.

## 5. Cambios en UI (`src/components/ProductLaunch.tsx`)

### 5.1 `StageItemRow` — comportamiento según `stageType === 'assets'`
Crear una variante de renderizado para ítems de Assets Creativos:

#### A. Fila principal clickeable (auto-despliegue)
- Toda la fila del ítem (excepto checkbox y botones de acción) actúa como trigger para expandir/colapsar.
- Eliminar el botón "Ficha de producción".

#### B. Costo visible como chip
- Reemplazar el icono `DollarSign` por un chip/badge amarillo/naranja (`bg-amber-50 text-amber-700 border-amber-200`) que muestre el costo formateado.
- Al hacer clic en el chip, abrir popover/editor inline para cambiar:
  - Tipo de costo (`cop` | `token` | `barter`).
  - Valor/descripción (`costLabel`).
  - Si es `cop`, sincronizar `cost` numérico para el cálculo total.

#### C. Contenido expandido inline
Al expandir, mostrar directamente tres textareas en grid:
- **Scene**
- **Sample Context**
- **Guión (voz en off)**

Estilos: fondo `bg-zinc-50 dark:bg-zinc-800/40`, bordes `border-zinc-200 dark:border-zinc-700`, focus `focus:border-amber-400`.

#### D. Checklist de entregables
Debajo de las textareas, mostrar tres toggles/checks:
- Video Crudo UGC Grabado
- Miniatura / Portada Diseñada
- Adaptado Formato Horizontal (16:9)

#### E. Botón "Ver resultado" del ítem
- Abrir un modal propio (nuevo componente o extendido) con tabs Scene / Context / Guión.
- El contenido se tomará de `item.scene`, `item.sampleContext`, `item.script` (no del `aiContent` crudo).

### 5.2 `StageSection` — resumen de inversión
Al final del card `assets`, mostrar una línea de resumen:
```
Inversión total estimada: $ 45,000 COP + 2 Licuadoras
```
- Calcular suma de `cost` para ítems `cop`.
- Listar ítems `token`/`barter` con su `costLabel`.

### 5.3 Música seleccionada
Mantener la sección "Música seleccionada" al final del card, conservando el mismo patrón de expandir/colapsar.

## 6. Cambios en modal de resultados (`src/presentation/ai/LaunchAiModal.tsx`)

### 6.1 Detección de stage `assets`
Cuando `activeStage === 'assets'` y el contenido se puede parsear:
- Renderizar tabs internos: **Scene**, **Sample Context**, **Guión**.
- Cada tab muestra el texto correspondiente parseado del markdown crudo.
- Permitir edición y guardado del contenido crudo completo (como ahora).

### 6.2 Parseo temporal
Reutilizar `parseAssetSections` desde `resultConverters.ts` (exportar si es necesario) para separar las secciones dentro del modal.

## 7. Cambios en parseo/merge (`src/application/ai/resultConverters.ts`)
- Asegurar que `assetsResultToItems` siga creando ítems con `scene`, `sampleContext`, `script`.
- En `mergeAiItems`, preservar los nuevos campos `costType`, `costLabel` y `deliverables` del ítem existente al fusionar con contenido generado.

## 8. Archivos afectados
| Archivo | Cambio |
|---|---|
| `src/types.ts` | Agregar `costType`, `costLabel`, `deliverables`, `AssetCostType`. |
| `src/db.ts` | Migrar datos legacy para nuevos campos. |
| `src/components/ProductLaunch.tsx` | Rediseñar `StageItemRow` y `StageSection` para `assets`. |
| `src/presentation/ai/LaunchAiModal.tsx` | Tabs Scene/Context/Guión para stage `assets`. |
| `src/application/ai/resultConverters.ts` | Preservar nuevos campos en merge. |

## 9. Testing / Verificación
1. `pnpm run typecheck` o `tsc --noEmit` sin errores.
2. `pnpm run build` exitoso.
3. Flujo manual:
   - Crear/expandir un lanzamiento.
   - Generar Assets Creativos con IA.
   - Verificar que los ítems se expanden al hacer clic.
   - Verificar que Scene/Context/Guión son editables inline.
   - Verificar que el costo se edita como chip con tipo.
   - Verificar que el checklist de entregables funciona.
   - Verificar que "Ver resultado" abre tabs.
   - Verificar que la inversión total se muestra correctamente.

## 10. Notas de diseño
- Conservar colores existentes: naranja/ámbar para ficha de producción, índigo para IA, `#00c896` para completado, zinc para fondos.
- No modificar el comportamiento de otras etapas (`mercado`, `covers`, `landing`, etc.).
- Mantener la accesibilidad: focos visibles, labels en textareas, estados disabled cuando está bloqueado.
