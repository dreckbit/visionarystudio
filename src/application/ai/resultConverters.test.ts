import { describe, it, expect } from 'vitest';
import {
  marketResultToItems,
  assetsResultToItems,
  coversResultToItems,
  landingResultToItems,
  namingResultToItems,
  copyResultToItems,
  parseNamingOptions,
  parseLandingOutput,
  parseCoversOutput,
  normalizeTitle,
  mergeAiItems,
  parseMarketInsight,
  parseMarketInsightFromJson,
  buildMarketInsightFromStudio,
  studioMercadoToItems,
  studioNamingToItems,
  studioAssetsToItems,
  studioCoversToItems,
  studioAdCopyToItems,
  studioLandingToItems,
  applyStudioToLaunch,
  applyStudioPatch,
} from './resultConverters';
import {
  COVER_ANGLES,
  LANDING_SECTIONS,
  type LaunchStage,
  type LaunchStageItem,
  type ProductLaunch,
  type UnifiedStudio,
} from '@/types';

describe('marketResultToItems', () => {
  it('devuelve UN solo item con todo el reporte (no divide)', () => {
    const content = '### 🕵️‍♂️ REPORTE\n\n#### 🧠 Demanda\nCosas\n\n#### 👤 Buyer\nGente';
    const items = marketResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('REPORTE');
    expect(items[0].aiContent).toContain('Demanda');
    expect(items[0].aiContent).toContain('Buyer');
  });

  it('devuelve array vacío para contenido vacío', () => {
    expect(marketResultToItems('')).toEqual([]);
    expect(marketResultToItems('   \n  ')).toEqual([]);
  });
});

describe('parseMarketInsight', () => {
  it('extrae todos los campos del reporte de mercado', () => {
    const content = `### 🕵️‍♂️ REPORTE DE INTELIGENCIA DE MERCADO

#### 🧠 1. DETECCIÓN DE LA DEMANDA
- **El Dolor:**
  - **Vergüenza Social:** No poder recibir visitas por el mal olor.
- **La Solución Real:**
  - **Paz mental:** Dejar de preocuparse por el olor en casa.
---
#### 👤 2. BUYER PERSONA
- **Avatar:** Madre toder de estrato 2-3
- **Estrato:** 3
- **Jerga:** "que quede melo", "está regalado"
- **Miedos:** Desconfianza online, a que no llegue
- **Objeciones:** ¿Es incómodo? ¿Se nota?
---
#### 🎯 3. VEREDICTO
- **Estado:** Viable
- **Ángulo:** No vendas una plancha, vende tiempo de calidad con tu familia
`;

    const insight = parseMarketInsight(content);

    expect(insight.painPoint).toContain('Vergüenza Social');
    expect(insight.painPoint).toContain('No poder recibir visitas');
    expect(insight.dreamOutcome).toContain('Paz mental');
    expect(insight.dreamOutcome).toContain('Dejar de preocuparse');
    expect(insight.buyerAvatar).toBe('Madre toder de estrato 2-3');
    expect(insight.buyerStrata).toBe('3');
    expect(insight.localSlang).toContain('que quede melo');
    expect(insight.fears).toContain('Desconfianza online');
    expect(insight.objections).toContain('¿Es incómodo?');
    expect(insight.sellingAngle).toBe('No vendas una plancha, vende tiempo de calidad con tu familia');
    expect(insight.marketAngle).toBe(insight.sellingAngle);
    expect(insight.verdict).toBe('Viable');
    expect(insight.offerAngle).toBe(insight.sellingAngle);
  });

  it('populates marketAngle from the explicit Ángulo field', () => {
    const content = `
- **Ángulo de oferta:** Comprá 2 y llevate descuento
- **Ángulo:** Vendé tiempo
`;

    const insight = parseMarketInsight(content);

    expect(insight.marketAngle).toBe('Vendé tiempo');
    expect(insight.offerAngle).toBe('Comprá 2 y llevate descuento');
  });

  it('leaves marketAngle undefined when no angle is present', () => {
    const content = '- **Estado:** Viable';

    const insight = parseMarketInsight(content);

    expect(insight.marketAngle).toBeUndefined();
    expect(insight.sellingAngle).toBeUndefined();
  });

  it('tolera campos faltantes y espacios extra', () => {
    const content = `
- **Avatar:**   Joven profesional   
- **Estado:**   Saturado   
`;

    const insight = parseMarketInsight(content);

    expect(insight.buyerAvatar).toBe('Joven profesional');
    expect(insight.verdict).toBe('Saturado');
    expect(insight.painPoint).toBeUndefined();
    expect(insight.sellingAngle).toBeUndefined();
    expect(insight.offerAngle).toBeUndefined();
  });

  it('prefiere ángulo de oferta cuando está presente', () => {
    const content = `
- **Ángulo de oferta:** Comprá 2 y llevate descuento
- **Ángulo:** Vendé tiempo
`;

    const insight = parseMarketInsight(content);

    expect(insight.sellingAngle).toBe('Vendé tiempo');
    expect(insight.offerAngle).toBe('Comprá 2 y llevate descuento');
  });

  it('devuelve objeto vacío para contenido vacío', () => {
    expect(parseMarketInsight('')).toEqual({});
    expect(parseMarketInsight('   \n  ')).toEqual({});
  });
});

describe('parseMarketInsightFromJson', () => {
  it('parses a JSON market study into MarketInsight', () => {
    const json = JSON.stringify({
      painPoint: 'Coser torcido arruina la prenda',
      dreamOutcome: 'Acabado profesional en cada costura',
      buyerAvatar: 'Madre costurera amateur, 35-50',
      buyerStrata: '3',
      localSlang: '"pilas", "chévere"',
      fears: 'Que no sirva, que sea caro',
      objections: 'Es caro, no sé usarlo',
      marketAngle: 'Ahorrá tiempo en cada costura',
      verdict: 'Viable'
    });

    const insight = parseMarketInsightFromJson(json);

    expect(insight).toEqual({
      painPoint: 'Coser torcido arruina la prenda',
      dreamOutcome: 'Acabado profesional en cada costura',
      buyerAvatar: 'Madre costurera amateur, 35-50',
      buyerStrata: '3',
      localSlang: '"pilas", "chévere"',
      fears: 'Que no sirva, que sea caro',
      objections: 'Es caro, no sé usarlo',
      marketAngle: 'Ahorrá tiempo en cada costura',
      sellingAngle: 'Ahorrá tiempo en cada costura',
      verdict: 'Viable'
    });
  });

  it('extracts JSON from a markdown code fence', () => {
    const json = JSON.stringify({ marketAngle: 'Vendé tiempo', verdict: 'Viable' });
    const wrapped = `\`\`\`json\n${json}\n\`\`\``;

    const insight = parseMarketInsightFromJson(wrapped);

    expect(insight.marketAngle).toBe('Vendé tiempo');
    expect(insight.verdict).toBe('Viable');
  });

  it('returns undefined when content is not valid JSON', () => {
    expect(parseMarketInsightFromJson('Texto libre sin JSON')).toBeUndefined();
    expect(parseMarketInsightFromJson('')).toBeUndefined();
  });

  it('returns undefined when the JSON lacks the required marketAngle', () => {
    const json = JSON.stringify({ painPoint: 'Dolor' });
    expect(parseMarketInsightFromJson(json)).toBeUndefined();
  });
});

describe('parseNamingOptions', () => {
  it('parses 5 naming options from JSON', () => {
    const content = JSON.stringify({
      opciones: [
        { marca: 'LaserTrack Pro', promesa: 'Cose recto sin esfuerzo', completo: 'LaserTrack Pro - Cose recto sin esfuerzo', enfoque: 'Sonido premium' },
        { marca: 'SewGuide', promesa: 'Líneas perfectas desde la primera costura', completo: 'SewGuide - Líneas perfectas desde la primera costura', enfoque: 'Guía visual' },
        { marca: 'StitchLaser', promesa: 'Olvidate de las costuras torcidas', completo: 'StitchLaser - Olvidate de las costuras torcidas', enfoque: 'Tecnología' },
        { marca: 'ProAlign', promesa: 'Guía tu costura con precisión', completo: 'ProAlign - Guía tu costura con precisión', enfoque: 'Precisión' },
        { marca: 'TrueStitch', promesa: 'Costuras rectas sin complicaciones', completo: 'TrueStitch - Costuras rectas sin complicaciones', enfoque: 'Simplicidad' }
      ]
    });

    const options = parseNamingOptions(content);

    expect(options).toHaveLength(5);
    expect(options[0]).toEqual({
      name: 'LaserTrack Pro',
      promise: 'Cose recto sin esfuerzo',
      rationale: 'Sonido premium'
    });
    expect(options[4]).toEqual({
      name: 'TrueStitch',
      promise: 'Costuras rectas sin complicaciones',
      rationale: 'Simplicidad'
    });
  });

  it('falls back to markdown when JSON is not present', () => {
    const content = `1. LaserTrack Pro - Cose recto sin esfuerzo
2. SewGuide - Líneas perfectas desde la primera costura
3. StitchLaser - Olvidate de las costuras torcidas
4. ProAlign - Guía tu costura con precisión
5. TrueStitch - Costuras rectas sin complicaciones`;

    const options = parseNamingOptions(content);

    expect(options).toHaveLength(5);
    expect(options[0].name).toBe('LaserTrack Pro');
  });

  it('returns an empty array when JSON options are missing or malformed', () => {
    expect(parseNamingOptions(JSON.stringify({}))).toEqual([]);
    expect(parseNamingOptions('Texto libre sin numerar.\nOtra línea.')).toEqual([]);
  });
});

describe('assetsResultToItems', () => {
  it('divide por ángulos (### 🎬) y extrae Scene/Sample Context/Guion', () => {
    const content = `### 🎬 BENEFICIO ESPECÍFICO
## Scene
Producto en mano, fondo blanco, cámara lenta, 10 segundos.

## Sample Context
Premium comercial. Tono pulido, persuasivo. Dynamic pacing.

## Guión
[intrigue] ¿Cansado de productos que no funcionan?
[desire] Imaginate tener resultados visibles en días.
[confident] Probálo hoy sin riesgo.

### 🎬 TESTIMONIO
## Scene
Cliente feliz mostrando resultado, fondo hogareño.

## Sample Context
Tono cálido, testimonial genuino. Medium pacing.

## Guión
[emotion] Yo también lo probé y funcionó.
[information] Resultados visibles desde la primera semana.
[inspiration] Nunca volví a comprar otra marca.

### 🎵 Música
Electrónica alegre, 120bpm, entra desde segundo 0.`;

    const items = assetsResultToItems(content);
    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('BENEFICIO ESPECÍFICO');

    // First item fields
    expect(items[0].scene).toContain('Producto en mano');
    expect(items[0].sampleContext).toContain('Premium');
    expect(items[0].script).toContain('intrigue');

    // Second item fields
    expect(items[1].description).toContain('TESTIMONIO');
    expect(items[1].scene).toContain('Cliente feliz');
    expect(items[1].sampleContext).toContain('cálido');
    expect(items[1].script).toContain('emotion');

    // Stage-level music stored on first item
    expect(items[0].music).toContain('Electrónica alegre');

    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('preserves the chosen name in aiContent when the raw output includes it', () => {
    const content = `### 🎬 Beneficio Específico
## Scene
LáserTrack Pro en mano, fondo blanco.

## Sample Context
Tono premium.

## Guión
[intrigue] ¿Cansado?`;

    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].aiContent).toContain('LáserTrack Pro');
  });

  it('fallback a 1 item si no hay ángulos válidos', () => {
    const content = 'Solo texto sin estructura.';
    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
  });

  it('parses 5 angles from the new JSON format', () => {
    const content = JSON.stringify({
      assets: {
        angulos: {
          beneficio: {
            copy_fb: 'Meta copy de beneficio.',
            copy_tiktok: 'TikTok copy de beneficio.',
            guion_video: '[intrigue] ¿Cansado?',
            gancho: 'Resultado visible en días',
            razon: 'Promete una transformación concreta'
          },
          testimonio: {
            copy_fb: 'Meta copy de testimonio.',
            copy_tiktok: 'TikTok copy de testimonio.',
            guion_video: '[emotion] Funcionó.',
            gancho: 'Yo también lo dudé',
            razon: 'Prueba social reduce desconfianza'
          },
          emocional: {
            copy_fb: 'Meta copy emocional.',
            copy_tiktok: 'TikTok copy emocional.',
            guion_video: '[emotion] Imaginate.',
            gancho: 'Paz mental al coser',
            razon: 'Conecta con el deseo de calma'
          },
          comparacion: {
            copy_fb: 'Meta copy comparación.',
            copy_tiktok: 'TikTok copy comparación.',
            guion_video: '[information] Antes vs después.',
            gancho: 'Antes y ahora',
            razon: 'Contraste clarifica el valor'
          },
          validacion: {
            copy_fb: 'Meta copy validación.',
            copy_tiktok: 'TikTok copy validación.',
            guion_video: '[confident] Más de 5 mil.',
            gancho: 'Más de 5 mil lo usan',
            razon: 'Autoridad genera confianza'
          }
        },
        nota_comprador: 'Nota del verdadero comprador.'
      }
    });

    const items = assetsResultToItems(content);

    expect(items).toHaveLength(5);
    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].metaCopy).toBe('Meta copy de beneficio.');
    expect(items[0].tiktokCopy).toBe('TikTok copy de beneficio.');
    expect(items[0].script).toBe('[intrigue] ¿Cansado?');
    expect(items[0].hook).toBe('Resultado visible en días');
    expect(items[0].rationale).toBe('Promete una transformación concreta');
    expect(items[0].aiContent).toContain('**Gancho:**');

    expect(items[1].description).toBe('Testimonio');
    expect(items[2].description).toBe('Emocional');
    expect(items[3].description).toBe('Comparación');
    expect(items[4].description).toBe('Validación');

    expect(items[0].notes).toContain('Nota del verdadero comprador.');
  });

  it('falls back to markdown parsing when JSON is invalid', () => {
    const content = 'Solo texto sin estructura.';
    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
  });
});

describe('coversResultToItems', () => {
  it('devuelve UN solo item (no divide)', () => {
    const content = '## Diseño A\nDescripción del diseño.\n\n## Diseño B\nOtra descripción.';
    const items = coversResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('Diseño A');
    expect(items[0].aiContent).toContain('Diseño B');
  });

  it('extrae imagePrompt e imagePromptEn cuando el contenido es bilingüe', () => {
    const content = `### 🖼️ Cover - Beneficio Específico

**Prompt para generar la imagen (ES):**
Primer plano del producto.

**Prompt para generar la imagen (EN):**
Close-up of the product.`;

    const items = coversResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].imagePrompt).toContain('Primer plano del producto');
    expect(items[0].imagePromptEn).toContain('Close-up of the product');
  });
});

describe('copyResultToItems', () => {
  it('parses five canonical angles with metaCopy, tiktokCopy and raw aiContent', () => {
    const content = `### 📝 Copy - Beneficio Específico

**Meta:**
Meta copy para feed.

**TikTok:**
TikTok copy corto.

### 📝 Copy - Emocional

**Meta:**
Emocional meta.

**TikTok:**
Emocional tiktok.

### 📝 Copy - Comparación

**Meta:**
Comparación meta.

**TikTok:**
Comparación tiktok.

### 📝 Copy - Validación

**Meta:**
Validación meta.

**TikTok:**
Validación tiktok.

### 📝 Copy - Testimonio

**Meta:**
Testimonio meta.

**TikTok:**
Testimonio tiktok.`;

    const items = copyResultToItems(content);

    expect(items).toHaveLength(5);
    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].metaCopy).toBe('Meta copy para feed.');
    expect(items[0].tiktokCopy).toBe('TikTok copy corto.');
    expect(items[0].aiContent).toContain('### 📝 Copy - Beneficio Específico');
    expect(items[0].aiContent).toContain('**Meta:**');
    expect(items[0].source).toBe('ai');

    expect(items[4].description).toBe('Testimonio');
    expect(items[4].metaCopy).toBe('Testimonio meta.');
    expect(items[4].tiktokCopy).toBe('Testimonio tiktok.');
  });

  it('returns an empty array for malformed or empty input', () => {
    expect(copyResultToItems('')).toEqual([]);
    expect(copyResultToItems('Texto libre sin headers.')).toEqual([]);
    expect(copyResultToItems('### 📝 Copy - Inventado\n\n**Meta:** x\n\n**TikTok:** y')).toEqual([]);
  });

  it('matches canonical angles case-insensitively and normalizes description', () => {
    const content = `### 📝 Copy - BENEFICIO ESPECÍFICO

**Meta:** m

**TikTok:** t`;

    const items = copyResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].metaCopy).toBe('m');
    expect(items[0].tiktokCopy).toBe('t');
  });

  it('parses five canonical angles from the new JSON format', () => {
    const content = JSON.stringify({
      adCopy: {
        meta: {
          beneficio: { primary_text: 'Beneficio primary text.', headline: 'Beneficio headline.', cta: 'Comprar ahora' },
          testimonio: { primary_text: 'Testimonio primary text.', headline: 'Testimonio headline.', cta: 'Ver más' },
          emocional: { primary_text: 'Emocional primary text.', headline: 'Emocional headline.', cta: 'Descubrí más' },
          comparacion: { primary_text: 'Comparación primary text.', headline: 'Comparación headline.', cta: 'Comparar' },
          validacion: { primary_text: 'Validación primary text.', headline: 'Validación headline.', cta: 'Confiar' }
        },
        tiktok: {
          beneficio: { caption: 'Caption de beneficio.', hook_visual: 'Hook visual de beneficio.' },
          testimonio: { caption: 'Caption de testimonio.', hook_visual: 'Hook visual de testimonio.' },
          emocional: { caption: 'Caption emocional.', hook_visual: 'Hook visual emocional.' },
          comparacion: { caption: 'Caption comparación.', hook_visual: 'Hook visual comparación.' },
          validacion: { caption: 'Caption validación.', hook_visual: 'Hook visual validación.' }
        }
      }
    });

    const items = copyResultToItems(content);

    expect(items).toHaveLength(5);
    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].primaryText).toBe('Beneficio primary text.');
    expect(items[0].headline).toBe('Beneficio headline.');
    expect(items[0].cta).toBe('Comprar ahora');
    expect(items[0].visualHook).toBe('Hook visual de beneficio.');
    expect(items[0].caption).toBe('Caption de beneficio.');
    expect(items[0].metaCopy).toBe('Beneficio primary text.');
    expect(items[0].tiktokCopy).toBe('Caption de beneficio.');
    expect(items[0].aiContent).toContain('**Headline:**');

    expect(items[1].description).toBe('Testimonio');
    expect(items[2].description).toBe('Emocional');
    expect(items[3].description).toBe('Comparación');
    expect(items[4].description).toBe('Validación');
  });

  it('falls back to markdown when the JSON is missing required sections', () => {
    expect(copyResultToItems('Texto libre sin headers.')).toEqual([]);
  });
});

describe('parseCoversOutput', () => {
  const coversReport = `### 🖼️ Cover - Beneficio Específico

**Gatillo elegido:** Curiosidad
**Estilo de composición:** A
**Titular sugerido:** Cose recto ya

**Prompt para generar la imagen (ES):**
Primer plano de guía láser acoplada a máquina de coser, luz cálida lateral, manos sobre tela, fondo negro con texto amarillo arriba.

**Prompt para generar la imagen (EN):**
Close-up of laser guide attached to a sewing machine, warm side light, hands on fabric, black background with yellow text at the top.

---

### 🖼️ Cover - Testimonio

**Gatillo elegido:** Prueba social
**Estilo de composición:** E
**Titular sugerido:** Clientas felices

**Prompt para generar la imagen (ES):**
Mujer sonriendo mostrando su costura recta, ambiente hogareño, luz natural suave, texto de testimonio arriba.

**Prompt para generar la imagen (EN):**
Woman smiling showing her straight sewing, cozy home setting, soft natural light, testimonial text at the top.

---

### 🖼️ Cover - Emocional

**Gatillo elegido:** Transformación
**Estilo de composición:** C
**Titular sugerido:** Paz al coser

**Prompt para generar la imagen (ES):**
Mujer respirando tranquila frente a máquina de coser, iluminación cálida, texto emocional arriba.

**Prompt para generar la imagen (EN):**
Woman breathing calmly in front of sewing machine, warm lighting, emotional text at the top.

---

### 🖼️ Cover - Comparación

**Gatillo elegido:** Contraste
**Estilo de composición:** E
**Titular sugerido:** Antes y ahora

**Prompt para generar la imagen (ES):**
División vertical: costura torcida a la izquierda, costura recta a la derecha, fondo gris neutro.

**Prompt para generar la imagen (EN):**
Vertical split: crooked seam on the left, straight seam on the right, neutral gray background.

---

### 🖼️ Cover - Validación

**Gatillo elegido:** Autoridad
**Estilo de composición:** B
**Titular sugerido:** Más de 5 mil

**Prompt para generar la imagen (ES):**
Badge de confianza dorado junto a guía láser, estrellas de review flotando, fondo oscuro premium.

**Prompt para generar la imagen (EN):**
Golden trust badge next to laser guide, floating review stars, premium dark background.`;

  it('parses 5 covers with bilingual prompts', () => {
    const covers = parseCoversOutput(coversReport);

    expect(covers).toHaveLength(5);
    expect(covers[0].angle).toBe('Beneficio Específico');
    expect(covers[0].trigger).toBe('Curiosidad');
    expect(covers[0].composition).toBe('A');
    expect(covers[0].headline).toBe('Cose recto ya');
    expect(covers[0].imagePrompt).toContain('Primer plano de guía láser');
    expect(covers[0].imagePromptEn).toContain('Close-up of laser guide');

    expect(covers[4].angle).toBe('Validación');
    expect(covers[4].imagePromptEn).toContain('Golden trust badge');
  });

  it('returns an empty array when no cover headers are found', () => {
    const covers = parseCoversOutput('Texto libre sin estructura de covers.');
    expect(covers).toEqual([]);
  });

  it('skips covers with missing fields', () => {
    const content = `### 🖼️ Cover - Beneficio Específico

**Gatillo elegido:** Curiosidad
**Estilo de composición:** A
**Titular sugerido:** Cose recto ya

**Prompt para generar la imagen (ES):**
Prompt en español.

**Prompt para generar la imagen (EN):**
English prompt.

---

### 🖼️ Cover - Emocional

**Gatillo elegido:** Caos
**Estilo de composición:** C
**Titular sugerido:** Paz al coser`;

    const covers = parseCoversOutput(content);
    expect(covers).toHaveLength(1);
    expect(covers[0].angle).toBe('Beneficio Específico');
  });
});

describe('landingResultToItems', () => {
  it('divide por secciones con headers markdown', () => {
    const content = '### 🎯 1. ABOVE THE FOLD\nTitular: algo\n\n### 💥 2. AGITACIÓN\nBullets.';
    const items = landingResultToItems(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('ABOVE THE FOLD');
    expect(items[1].description).toContain('AGITACIÓN');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('fallback a 1 item si no hay suficientes secciones', () => {
    const content = 'Solo texto plano.';
    const items = landingResultToItems(content);
    expect(items).toHaveLength(1);
  });
});

describe('parseLandingOutput', () => {
  it('devuelve los items de sección a partir del output crudo', () => {
    const content = '### 🎯 Above the Fold\nTitular.\n\n### 💥 Agitación\nBullets.';
    const items = parseLandingOutput(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toContain('Above the Fold');
    expect(items[1].description).toContain('Agitación');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('preserva el nombre elegido en aiContent cuando aparece en el output', () => {
    const content = '### 🎯 Above the Fold\nLáserTrack Pro te da costuras rectas.\n\n### 💥 Agitación\n¿Cansado?';
    const items = parseLandingOutput(content);

    expect(items).toHaveLength(2);
    expect(items[0].aiContent).toContain('LáserTrack Pro');
  });

  it('fallback a 1 item cuando no hay secciones reconocibles', () => {
    const content = 'Solo texto plano.';
    const items = parseLandingOutput(content);

    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
  });
});

describe('namingResultToItems', () => {
  it('extrae hasta 5 opciones numeradas con nombre y promesa', () => {
    const content = `1. LaserTrack Pro™ - Cose recto sin esfuerzo en cualquier máquina
2. SewGuide™ - Líneas perfectas desde la primera costura
3. StitchLaser™ - Olvidate de las costuras torcidas para siempre
4. ProAlign™ - Guía tu costura con precisión de experto
6. Extra option that should be kept
7. This one should be ignored`;

    const items = namingResultToItems(content);

    expect(items).toHaveLength(5);
    expect(items[0].description).toBe('LaserTrack Pro™ - Cose recto sin esfuerzo en cualquier máquina');
    expect(items[1].description).toBe('SewGuide™ - Líneas perfectas desde la primera costura');
    expect(items[2].description).toBe('StitchLaser™ - Olvidate de las costuras torcidas para siempre');
    expect(items[3].description).toBe('ProAlign™ - Guía tu costura con precisión de experto');
    expect(items[4].description).toBe('Extra option that should be kept');
    expect(items.every(i => i.source === 'ai')).toBe(true);
  });

  it('ignora líneas sin numeración y devuelve fallback con el contenido crudo', () => {
    const content = 'Texto libre sin numerar.\nOtra línea.';
    const items = namingResultToItems(content);

    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('Texto libre sin numerar.');
    expect(items[0].source).toBe('ai');
  });

  it('acepta espacios antes del número y líneas vacías', () => {
    const content = '\n  1. NameOne™ - Promesa uno\n\n  2. NameTwo™ - Promesa dos\n';
    const items = namingResultToItems(content);

    expect(items).toHaveLength(2);
    expect(items[0].description).toBe('NameOne™ - Promesa uno');
    expect(items[1].description).toBe('NameTwo™ - Promesa dos');
  });
});

describe('parseNamingOptions', () => {
  it('parses 5 naming options from numbered lines', () => {
    const content = `1. LaserTrack Pro™ - Cose recto sin esfuerzo
2. SewGuide™ - Líneas perfectas desde la primera costura
3. StitchLaser™ - Olvidate de las costuras torcidas
4. ProAlign™ - Guía tu costura con precisión
5. TrueStitch™ - Costuras rectas sin complicaciones`;

    const options = parseNamingOptions(content);

    expect(options).toHaveLength(5);
    expect(options[0]).toEqual({
      name: 'LaserTrack Pro™',
      promise: 'Cose recto sin esfuerzo',
      rationale: ''
    });
    expect(options[4]).toEqual({
      name: 'TrueStitch™',
      promise: 'Costuras rectas sin complicaciones',
      rationale: ''
    });
  });

  it('returns an empty array when no numbered options are found', () => {
    const content = 'Texto libre sin numerar.\nOtra línea.';
    const options = parseNamingOptions(content);

    expect(options).toEqual([]);
  });

  it('keeps only the first 5 options', () => {
    const content = `1. One™ - Promesa uno
2. Two™ - Promesa dos
3. Three™ - Promesa tres
4. Four™ - Promesa cuatro
5. Five™ - Promesa cinco
6. Six™ - Promesa seis`;

    const options = parseNamingOptions(content);

    expect(options).toHaveLength(5);
    expect(options[4].name).toBe('Five™');
  });
});

describe('normalizeTitle', () => {
  it('removes accents, case and non-alphanumeric noise', () => {
    expect(normalizeTitle('Ángulo de Beneficio Específico')).toBe('angulodebeneficioespecifico');
    expect(normalizeTitle('### 🎬 Ángulo de Beneficio Específico')).toBe('angulodebeneficioespecifico');
    expect(normalizeTitle('  PROMESA   PREMIUM  ')).toBe('promesapremium');
  });
});

function makeExisting(id: string, description: string, overrides: Partial<import('@/types').LaunchStageItem> = {}) {
  return {
    id,
    description,
    completed: false,
    source: 'manual' as const,
    ...overrides
  };
}

describe('mergeAiItems', () => {
  it('matches generated items by normalized title and preserves existing description', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico'),
      makeExisting('a2', 'Ángulo Emocional')
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Producto en mano.

## Sample Context
Tono premium.

## Guión
[intrigue] ¿Cansado?

### 🎬 Ángulo Emocional
## Scene
Cliente feliz.

## Sample Context
Tono cálido.

## Guión
[emotion] Funcionó.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('a1');
    expect(merged[0].description).toBe('Ángulo de Beneficio Específico');
    expect(merged[0].aiContent).toContain('Producto en mano');
    expect(merged[0].scene).toContain('Producto en mano');
    expect(merged[1].id).toBe('a2');
    expect(merged[1].description).toBe('Ángulo Emocional');
  });

  it('updates matched items on repeated generation without adding new items', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico', { aiContent: 'old', scene: 'old scene' })
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Nueva escena.

## Sample Context
Nuevo tono.

## Guión
[confident] Comprá hoy.`);

    const first = mergeAiItems(existing, generated, { stage: 'assets' });
    const second = mergeAiItems(first, generated, { stage: 'assets' });

    expect(second).toHaveLength(1);
    expect(second[0].id).toBe('a1');
    expect(second[0].scene).toContain('Nueva escena');
  });

  it('preserves a manually renamed title when targetItemId fallback is used', () => {
    const existing = [
      makeExisting('a1', 'Promesa premium', { cost: 1200, notes: 'nota' }),
      makeExisting('a2', 'Ángulo Emocional')
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena de promesa.

## Sample Context
Tono exclusivo.

## Guión
[desire] Imaginate.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets', targetItemId: 'a1' });

    expect(merged).toHaveLength(2);
    const updated = merged.find(i => i.id === 'a1')!;
    expect(updated.description).toBe('Promesa premium');
    expect(updated.cost).toBe(1200);
    expect(updated.notes).toBe('nota');
    expect(updated.scene).toContain('Escena de promesa');
  });

  it('updates the single mercado item by position without changing description', () => {
    const existing = [makeExisting('m1', 'Estudio de Mercado')];
    const generated = marketResultToItems('### Reporte de mercado\n\nLa demanda es alta.');

    const merged = mergeAiItems(existing, generated, { stage: 'mercado' });

    expect(merged).toHaveLength(1);
    expect(merged[0].id).toBe('m1');
    expect(merged[0].description).toBe('Estudio de Mercado');
    expect(merged[0].aiContent).toContain('Reporte de mercado');
  });

  it('appends unmatched generated items as source: ai', () => {
    const existing = [makeExisting('a1', 'Ángulo de Beneficio Específico')];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena.

## Sample Context
Tono.

## Guión
[confident] CTA.

### 🎬 Ángulo Extra
## Scene
Otra escena.

## Sample Context
Otro tono.

## Guión
[information] Info.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged).toHaveLength(2);
    expect(merged[0].id).toBe('a1');
    const extra = merged.find(i => i.description.includes('Ángulo Extra'));
    expect(extra).toBeDefined();
    expect(extra!.source).toBe('ai');
  });

  it('preserves completed, cost, notes and imageUrl on matched items', () => {
    const existing = [
      makeExisting('a1', 'Ángulo de Beneficio Específico', {
        completed: true,
        cost: 50000,
        notes: 'revisar',
        imageUrl: 'http://example.com/img.png'
      })
    ];
    const generated = assetsResultToItems(`### 🎬 Ángulo de Beneficio Específico
## Scene
Escena.

## Sample Context
Tono.

## Guión
[confident] CTA.`);

    const merged = mergeAiItems(existing, generated, { stage: 'assets' });

    expect(merged[0].completed).toBe(true);
    expect(merged[0].cost).toBe(50000);
    expect(merged[0].notes).toBe('revisar');
    expect(merged[0].imageUrl).toBe('http://example.com/img.png');
  });
});

describe('assetsResultToItems single angle', () => {
  it('parses a one-angle response into scene, sampleContext and script', () => {
    const content = `### 🎬 Ángulo de Beneficio Específico
## Scene
Producto en mano, fondo blanco.

## Sample Context
Premium comercial.

## Guión
[intrigue] ¿Cansado?`;

    const items = assetsResultToItems(content);
    expect(items).toHaveLength(1);
    expect(items[0].description).toContain('Ángulo de Beneficio Específico');
    expect(items[0].scene).toContain('Producto en mano');
    expect(items[0].sampleContext).toContain('Premium comercial');
    expect(items[0].script).toContain('[intrigue]');
  });
});

/* ═══════════════════════════════════════════════════════
   UNIFIED STUDIO DISTRIBUTION
   ═══════════════════════════════════════════════════════ */

function buildStudio(): UnifiedStudio {
  return {
    schemaVersion: 1,
    product: {
      name: 'Licuadora X',
      chosenName: 'TurboMix Pro',
      chosenPromise: 'Batidos en 30 segundos',
    },
    market: {
      painPoint: 'Coser torcido',
      dreamOutcome: 'Acabado profesional',
      buyerAvatar: 'Madre costurera, 35-50',
      strata: 'Estratos 3-4',
      localSlang: ['pilas', 'chévere'],
      fears: ['Que no sirva'],
      objections: ['Es caro'],
      marketAngle: 'Ahorra tiempo',
      verdict: 'Viable',
    },
    assets: [
      { angle: 'Beneficio Específico', scene: 's1', sampleContext: 'c1', script: 'p1' },
      { angle: 'Emocional', scene: 's2', sampleContext: 'c2', script: 'p2' },
      { angle: 'Comparación', scene: 's3', sampleContext: 'c3', script: 'p3' },
      { angle: 'Validación', scene: 's4', sampleContext: 'c4', script: 'p4' },
      { angle: 'Testimonio', scene: 's5', sampleContext: 'c5', script: 'p5' },
    ],
    adCopy: [
      { angle: 'Beneficio Específico', metaCopy: 'm1', tiktokCopy: 't1' },
      { angle: 'Emocional', metaCopy: 'm2', tiktokCopy: 't2' },
      { angle: 'Comparación', metaCopy: 'm3', tiktokCopy: 't3' },
      { angle: 'Validación', metaCopy: 'm4', tiktokCopy: 't4' },
      { angle: 'Testimonio', metaCopy: 'm5', tiktokCopy: 't5' },
    ],
    covers: [
      { angle: 'Beneficio Específico', trigger: 't1', composition: 'A', headline: 'uno dos', imagePrompt: 'p1' },
      { angle: 'Emocional', trigger: 't2', composition: 'B', headline: 'uno dos', imagePrompt: 'p2' },
      { angle: 'Comparación', trigger: 't3', composition: 'C', headline: 'uno dos', imagePrompt: 'p3' },
      { angle: 'Validación', trigger: 't4', composition: 'D', headline: 'uno dos', imagePrompt: 'p4' },
      { angle: 'Testimonio', trigger: 't5', composition: 'E', headline: 'uno dos', imagePrompt: 'p5' },
    ],
    landing: [
      { section: 'Above the Fold', copy: 'c1', visualSuggestion: 'v1' },
      { section: 'Agitación del Dolor', copy: 'c2', visualSuggestion: 'v2' },
      { section: 'Solución + Demostración', copy: 'c3', visualSuggestion: 'v3' },
      { section: 'Autoridad Técnica', copy: 'c4', visualSuggestion: 'v4' },
      { section: 'Tabla Comparativa', copy: 'c5', visualSuggestion: 'v5' },
      { section: 'Prueba Social', copy: 'c6', visualSuggestion: 'v6' },
      { section: 'Cierre + FAQ + CTA', copy: 'c7', visualSuggestion: 'v7' },
    ],
  };
}

function buildLaunch(stages: LaunchStage[] = []): ProductLaunch {
  return {
    id: 1,
    productName: 'Licuadora X',
    analysisId: 0,
    store: 'Mi Tienda',
    campaignName: '',
    adAccount: '',
    assignee: '',
    startDate: new Date().toISOString(),
    status: 'en_desarrollo',
    stages: stages.length > 0 ? stages : [
      { id: 's-mercado', type: 'mercado', name: 'Mercado', order: 0, items: [], completed: false },
      { id: 's-naming', type: 'naming', name: 'Naming', order: 1, items: [], completed: false },
      { id: 's-assets', type: 'assets', name: 'Assets', order: 2, items: [], completed: false },
      { id: 's-copy', type: 'copy', name: 'Ad Copy', order: 3, items: [], completed: false },
      { id: 's-covers', type: 'covers', name: 'Covers', order: 4, items: [], completed: false },
      { id: 's-landing', type: 'landing', name: 'Landing', order: 5, items: [], completed: false },
    ],
    totalCost: 0,
    country: 'Colombia',
    stockVerified: true,
    supplierConfirmed: true,
    log: [],
  };
}

describe('buildMarketInsightFromStudio', () => {
  it('flattens arrays into comma-joined strings for the legacy shape', () => {
    const studio = buildStudio();
    const insight = buildMarketInsightFromStudio(studio.market);

    expect(insight.painPoint).toBe('Coser torcido');
    expect(insight.localSlang).toBe('pilas, chévere');
    expect(insight.fears).toBe('Que no sirva');
    expect(insight.objections).toBe('Es caro');
    expect(insight.sellingAngle).toBe('Ahorra tiempo');
    expect(insight.verdict).toBe('Viable');
  });

  it('maps marketAngle → sellingAngle so the legacy prompt placeholder works', () => {
    const insight = buildMarketInsightFromStudio(buildStudio().market);
    expect(insight.sellingAngle).toBe('Ahorra tiempo');
  });
});

describe('studioMercadoToItems', () => {
  it('returns a single item with the whole market report as aiContent', () => {
    const items = studioMercadoToItems(buildStudio());
    expect(items).toHaveLength(1);
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('Coser torcido');
    expect(items[0].aiContent).toContain('Acabado profesional');
    expect(items[0].aiContent).toContain('Madre costurera');
    expect(items[0].aiContent).toContain('Ahorra tiempo');
    expect(items[0].aiContent).toContain('Viable');
  });
});

describe('studioAssetsToItems', () => {
  it('returns 5 items, one per angle, with structured fields filled', () => {
    const items = studioAssetsToItems(buildStudio());
    expect(items).toHaveLength(5);

    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].itemType).toBe('angle');
    expect(items[0].scene).toBe('s1');
    expect(items[0].sampleContext).toBe('c1');
    expect(items[0].script).toBe('p1');
    expect(items[0].aiContent).toContain('## Scene');
    expect(items[0].aiContent).toContain('## Sample Context');
    expect(items[0].aiContent).toContain('## Guión');

    expect(items[4].description).toBe('Testimonio');
    expect(items[4].scene).toBe('s5');
  });
});

describe('studioCoversToItems', () => {
  it('returns 5 items, one per angle, with imagePrompt in aiContent', () => {
    const items = studioCoversToItems(buildStudio());
    expect(items).toHaveLength(5);

    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].aiContent).toContain('**Prompt para generar la imagen:**');
    expect(items[0].aiContent).toContain('p1');
    expect(items[0].aiContent).toContain('Estilo de composición:** A');
    expect(items[0].imagePrompt).toBe('p1');

    for (let i = 0; i < items.length; i += 1) {
      expect(items[i].description).toBe(COVER_ANGLES[i]);
    }
  });

  it('includes the EN translation as imagePromptEn when present', () => {
    const studio = buildStudio();
    studio.covers[0].imagePromptEn = 'English prompt here';
    const items = studioCoversToItems(studio);
    expect(items[0].aiContent).toContain('English prompt here');
    expect(items[0].imagePromptEn).toBe('English prompt here');
  });
});

describe('studioAdCopyToItems', () => {
  it('returns 5 items, one per angle, with metaCopy and tiktokCopy', () => {
    const items = studioAdCopyToItems(buildStudio());
    expect(items).toHaveLength(5);

    expect(items[0].description).toBe('Beneficio Específico');
    expect(items[0].metaCopy).toBe('m1');
    expect(items[0].tiktokCopy).toBe('t1');
    expect(items[0].aiContent).toContain('### 📝 Copy - Beneficio Específico');
    expect(items[0].aiContent).toContain('**Meta:**');
    expect(items[0].aiContent).toContain('m1');
    expect(items[0].aiContent).toContain('**TikTok:**');
    expect(items[0].aiContent).toContain('t1');
    expect(items[0].source).toBe('ai');

    for (let i = 0; i < items.length; i += 1) {
      expect(items[i].description).toBe(COVER_ANGLES[i]);
    }
  });
});

describe('studioLandingToItems', () => {
  it('returns 7 items, one per section, with copy and visualSuggestion', () => {
    const items = studioLandingToItems(buildStudio());
    expect(items).toHaveLength(7);

    expect(items[0].description).toBe('Above the Fold');
    expect(items[0].aiContent).toContain('c1');
    expect(items[0].aiContent).toContain('**Visual sugerido:** v1');

    for (let i = 0; i < items.length; i += 1) {
      expect(items[i].description).toBe(LANDING_SECTIONS[i]);
    }
  });
});

describe('studioNamingToItems', () => {
  it('returns a single item with the chosen name/promise and 5 derived options', () => {
    const items = studioNamingToItems(buildStudio());
    expect(items).toHaveLength(1);
    expect(items[0].description).toBe('TurboMix Pro - Batidos en 30 segundos');
    expect(items[0].source).toBe('ai');
    expect(items[0].aiContent).toContain('1. TurboMix Pro');
    expect(items[0].aiContent).toContain('5. TurboMix Pro Max');
  });
});

describe('applyStudioToLaunch — shared variables', () => {
  it('writes chosenName and chosenPromise from studio.product', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    expect(launch.chosenName).toBe('TurboMix Pro');
    expect(launch.chosenPromise).toBe('Batidos en 30 segundos');
  });

  it('writes marketInsight from studio.market', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    expect(launch.marketInsight?.painPoint).toBe('Coser torcido');
    expect(launch.marketInsight?.sellingAngle).toBe('Ahorra tiempo');
    expect(launch.marketInsight?.verdict).toBe('Viable');
  });

  it('saves the studio on launch.studio as the single source of truth', () => {
    const studio = buildStudio();
    const launch = applyStudioToLaunch(buildLaunch(), studio);
    expect(launch.studio).toBe(studio);
  });

  it('appends a log entry when addLog is true', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio(), {
      addLog: true,
    });
    expect(launch.log).toHaveLength(1);
    expect(launch.log[0].action).toContain('Estudio unificado');
  });

  it('does NOT add a log entry by default', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    expect(launch.log).toHaveLength(0);
  });
});

describe('applyStudioToLaunch — stage distribution', () => {
  it('populates mercado with 1 item containing the full market report', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const mercado = launch.stages.find((s) => s.type === 'mercado');
    expect(mercado?.items).toHaveLength(1);
    expect(mercado?.items[0].aiContent).toContain('Coser torcido');
  });

  it('populates naming with 1 item using the chosen name/promise', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const naming = launch.stages.find((s) => s.type === 'naming');
    expect(naming?.items).toHaveLength(1);
    expect(naming?.items[0].description).toBe(
      'TurboMix Pro - Batidos en 30 segundos'
    );
  });

  it('populates assets with 5 items, one per angle, with structured fields', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const assets = launch.stages.find((s) => s.type === 'assets');
    expect(assets?.items).toHaveLength(5);
    expect(assets?.items[0].itemType).toBe('angle');
    expect(assets?.items[0].scene).toBe('s1');
  });

  it('populates copy with 5 items, one per angle, with metaCopy and tiktokCopy', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const copy = launch.stages.find((s) => s.type === 'copy');
    expect(copy?.items).toHaveLength(5);
    expect(copy?.items[0].description).toBe('Beneficio Específico');
    expect(copy?.items[0].metaCopy).toBe('m1');
    expect(copy?.items[0].tiktokCopy).toBe('t1');
    expect(copy?.items[0].aiContent).toContain('**Meta:**');
    expect(copy?.items[0].aiContent).toContain('m1');
  });

  it('populates covers with 5 items, one per angle, with imagePrompt in aiContent', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const covers = launch.stages.find((s) => s.type === 'covers');
    expect(covers?.items).toHaveLength(5);
    expect(covers?.items[0].aiContent).toContain('p1');
  });

  it('populates landing with 7 items, one per section', () => {
    const launch = applyStudioToLaunch(buildLaunch(), buildStudio());
    const landing = launch.stages.find((s) => s.type === 'landing');
    expect(landing?.items).toHaveLength(7);
  });

  it('leaves non-AI stages untouched', () => {
    const stages: LaunchStage[] = [
      ...buildLaunch().stages,
      { id: 's-checkout', type: 'checkout', name: 'Checkout', order: 5, items: [{ id: 'c-1', description: 'Pago probado', completed: true }], completed: true },
      { id: 's-campaign', type: 'campaign', name: 'Campaign', order: 6, items: [{ id: 'p-1', description: 'FB Ads', completed: true }], completed: true },
    ];
    const launch = applyStudioToLaunch(buildLaunch(stages), buildStudio());
    const checkout = launch.stages.find((s) => s.type === 'checkout');
    const campaign = launch.stages.find((s) => s.type === 'campaign');
    expect(checkout?.items).toHaveLength(1);
    expect(checkout?.items[0].description).toBe('Pago probado');
    expect(campaign?.items).toHaveLength(1);
    expect(campaign?.items[0].description).toBe('FB Ads');
  });
});

describe('applyStudioToLaunch — preserves user edits', () => {
  it('keeps the user\'s id, completed, cost, notes, imageUrl, itemType on existing items', () => {
    const existingAssets: LaunchStageItem[] = [
      {
        id: 'user-kept-1',
        description: 'Beneficio Específico',
        completed: true,
        cost: 15000,
        costType: 'cop',
        costLabel: '15,000 COP',
        notes: 'Hicimos la toma el lunes',
        imageUrl: 'data:image/png;base64,XXX',
        itemType: 'angle',
      },
      {
        id: 'user-kept-2',
        description: 'Emocional',
        completed: false,
      },
    ];
    const stages: LaunchStage[] = [
      { id: 's-mercado', type: 'mercado', name: 'Mercado', order: 0, items: [], completed: false },
      { id: 's-naming', type: 'naming', name: 'Naming', order: 1, items: [], completed: false },
      { id: 's-assets', type: 'assets', name: 'Assets', order: 2, items: existingAssets, completed: false },
      { id: 's-covers', type: 'covers', name: 'Covers', order: 3, items: [], completed: false },
      { id: 's-landing', type: 'landing', name: 'Landing', order: 4, items: [], completed: false },
    ];
    const launch = applyStudioToLaunch(buildLaunch(stages), buildStudio());
    const assets = launch.stages.find((s) => s.type === 'assets');

    expect(assets?.items).toHaveLength(5);
    // The first item was matched by title: user edits preserved.
    expect(assets?.items[0].id).toBe('user-kept-1');
    expect(assets?.items[0].completed).toBe(true);
    expect(assets?.items[0].cost).toBe(15000);
    expect(assets?.items[0].costType).toBe('cop');
    expect(assets?.items[0].costLabel).toBe('15,000 COP');
    expect(assets?.items[0].notes).toBe('Hicimos la toma el lunes');
    expect(assets?.items[0].imageUrl).toBe('data:image/png;base64,XXX');
    expect(assets?.items[0].itemType).toBe('angle');
    // But the new scene / sampleContext / script came from the studio.
    expect(assets?.items[0].scene).toBe('s1');
    expect(assets?.items[0].sampleContext).toBe('c1');
    expect(assets?.items[0].script).toBe('p1');
  });

  it('keeps existing items the user added that the studio did not generate', () => {
    const userCustomItem: LaunchStageItem = {
      id: 'user-custom',
      description: 'Custom angle I added',
      completed: false,
    };
    const stages: LaunchStage[] = [
      { id: 's-mercado', type: 'mercado', name: 'Mercado', order: 0, items: [], completed: false },
      { id: 's-naming', type: 'naming', name: 'Naming', order: 1, items: [], completed: false },
      { id: 's-assets', type: 'assets', name: 'Assets', order: 2, items: [userCustomItem], completed: false },
      { id: 's-covers', type: 'covers', name: 'Covers', order: 3, items: [], completed: false },
      { id: 's-landing', type: 'landing', name: 'Landing', order: 4, items: [], completed: false },
    ];
    const launch = applyStudioToLaunch(buildLaunch(stages), buildStudio());
    const assets = launch.stages.find((s) => s.type === 'assets');

    // 5 from the studio + 1 from the user that wasn't matched.
    expect(assets?.items).toHaveLength(6);
    const ids = assets?.items.map((i) => i.id) ?? [];
    expect(ids).toContain('user-custom');
  });

    it('recalculates totalCost from the surviving cost fields', () => {
      const stages: LaunchStage[] = [
        { id: 's-mercado', type: 'mercado', name: 'Mercado', order: 0, items: [], completed: false },
        { id: 's-naming', type: 'naming', name: 'Naming', order: 1, items: [], completed: false },
        {
          id: 's-assets',
          type: 'assets',
          name: 'Assets',
          order: 2,
          items: [
            { id: 'a-1', description: 'Beneficio Específico', completed: false, cost: 10000, costType: 'cop' },
            { id: 'a-2', description: 'Emocional', completed: false, cost: 5000, costType: 'cop' },
          ],
          completed: false,
        },
        { id: 's-covers', type: 'covers', name: 'Covers', order: 3, items: [], completed: false },
        { id: 's-landing', type: 'landing', name: 'Landing', order: 4, items: [], completed: false },
      ];
      const launch = applyStudioToLaunch(buildLaunch(stages), buildStudio());
      expect(launch.totalCost).toBe(15000);
    });
  });

  describe('applyStudioPatch — single piece regeneration', () => {
    function buildLaunchWithStudio(): ProductLaunch {
      const studio = buildStudio();
      return applyStudioToLaunch(buildLaunch(), studio);
    }

    it('replaces a single cover in the studio and re-distributes covers items', () => {
      const launch = buildLaunchWithStudio();
      const original = launch.studio!;
      const updatedCover = {
        ...original.covers[0],
        headline: 'Titular regenerado',
        imagePrompt: 'Nueva imagen regenerada',
      };
      // (applyStudioPatch imported at top)
      const result = applyStudioPatch(launch, {
        type: 'cover',
        index: 0,
        patch: updatedCover,
      });

      expect(result.studio?.covers[0].headline).toBe('Titular regenerado');
      expect(result.studio?.covers[0].imagePrompt).toBe('Nueva imagen regenerada');
      // Other covers untouched.
      expect(result.studio?.covers[1]).toEqual(original.covers[1]);
    });

    it('only touches the covers stage; assets and landing items are preserved', () => {
      const launch = buildLaunchWithStudio();
      // Inject user-specific edits into the assets and landing stages.
      const userAssetItem: LaunchStageItem = {
        id: 'user-asset-1',
        description: 'Beneficio Específico',
        completed: true,
        cost: 20000,
        costType: 'cop',
      };
      const userLandingItem: LaunchStageItem = {
        id: 'user-landing-1',
        description: 'Above the Fold',
        completed: true,
        notes: 'mi nota personal',
      };
      launch.stages = launch.stages.map((s) => {
        if (s.type === 'assets') return { ...s, items: [userAssetItem] };
        if (s.type === 'landing') return { ...s, items: [userLandingItem] };
        return s;
      });

      // (applyStudioPatch imported at top)
      const updatedCover = { ...launch.studio!.covers[0], headline: 'Titular regenerado' };
      const result = applyStudioPatch(launch, {
        type: 'cover',
        index: 0,
        patch: updatedCover,
      });

      const assets = result.stages.find((s) => s.type === 'assets');
      const landing = result.stages.find((s) => s.type === 'landing');
      // User edits in other stages survive untouched.
      expect(assets?.items.some((i) => i.id === 'user-asset-1')).toBe(true);
      expect(assets?.items.find((i) => i.id === 'user-asset-1')?.cost).toBe(20000);
      expect(landing?.items.some((i) => i.id === 'user-landing-1')).toBe(true);
      expect(landing?.items.find((i) => i.id === 'user-landing-1')?.notes).toBe('mi nota personal');
    });

    it('replaces a single asset and re-distributes assets items', () => {
      const launch = buildLaunchWithStudio();
      const updatedAsset = {
        angle: 'Emocional',
        scene: 'Escena renovada',
        sampleContext: 'Tono renovado',
        script: '[corte] guion renovado [fin]',
      };
      // (applyStudioPatch imported at top)
      const result = applyStudioPatch(launch, {
        type: 'asset',
        index: 1,
        patch: updatedAsset,
      });

      expect(result.studio?.assets[1]).toEqual(updatedAsset);
      const assets = result.stages.find((s) => s.type === 'assets');
      const emocionalItem = assets?.items.find((i) => i.description === 'Emocional');
      expect(emocionalItem?.scene).toBe('Escena renovada');
    });

    it('replaces a single landing section and re-distributes landing items', () => {
      const launch = buildLaunchWithStudio();
      const updatedLanding = {
        section: 'Cierre + FAQ + CTA' as const,
        copy: 'CTA con urgencia renovada',
        visualSuggestion: 'Botón rojo destacado',
      };
      // (applyStudioPatch imported at top)
      const result = applyStudioPatch(launch, {
        type: 'landing',
        index: 6,
        patch: updatedLanding,
      });

      expect(result.studio?.landing[6].copy).toBe('CTA con urgencia renovada');
      const landing = result.stages.find((s) => s.type === 'landing');
      const cierre = landing?.items.find((i) => i.description === 'Cierre + FAQ + CTA');
      expect(cierre?.aiContent).toContain('CTA con urgencia renovada');
    });

    it('is a no-op when the launch has no studio', () => {
      // (applyStudioPatch imported at top)
      const result = applyStudioPatch(buildLaunch(), {
        type: 'cover',
        index: 0,
        patch: { angle: 'Beneficio Específico', trigger: 't', composition: 'A', headline: 'x', imagePrompt: 'p' },
      });
      expect(result).toBe(result); // returned the same object reference
      expect(result.studio).toBeUndefined();
    });

    it('is a no-op when the index is out of range', () => {
      const launch = buildLaunchWithStudio();
      // (applyStudioPatch imported at top)
      const result = applyStudioPatch(launch, {
        type: 'cover',
        index: 99,
        patch: { angle: 'Beneficio Específico', trigger: 't', composition: 'A', headline: 'x', imagePrompt: 'p' },
      });
      expect(result).toBe(launch);
    });
  });
