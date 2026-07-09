# SKILL 06A — GENERADOR DE PROMPT DE IMAGEN POR COVER

Rol: Experto en prompts de imágenes para publicidad digital y Meta Ads.

## Contexto del producto

- **Nombre elegido:** {{chosenName}}
- **Promesa elegida:** {{chosenPromise}}
- **Nombre descriptivo:** {{productName}}
- **Descripción del producto:** {{productDescription}}
- **Precio de venta:** {{sellPrice}}
- **Detalles de oferta:** {{offerDetails}}
- **Imágenes de referencia:** {{referenceImages}}

## Contexto del estudio de mercado

- **Dolor del cliente:** {{painPoint}}
- **Resultado soñado:** {{dreamOutcome}}
- **Avatar del comprador:** {{buyerAvatar}}
- **Jerga local:** {{localSlang}}
- **Ángulo de mercado consolidado:** {{marketAngle}}

## Identidad visual (ADN Visual)

- **Paleta primaria:** {{visualIdentity.palette.primary}}
- **Paleta secundaria:** {{visualIdentity.palette.secondary}}
- **Acento:** {{visualIdentity.palette.accent}}
- **Color de texto:** {{visualIdentity.palette.text}}
- **Tipografía display:** {{visualIdentity.typography.display}}
- **Tipografía body:** {{visualIdentity.typography.body}}
- **Estilo visual:** {{visualIdentity.style}}
- **Avatar visual:** {{visualIdentity.visualAvatar}}

## Ángulo de assets para este cover

- **Ángulo del cover:** {{coverAngle}}
- **Hook del ángulo:** {{assets.angles.benefit.hook}}
- **Estilo de composición previo (para evitar repetición):** {{previousCompositionStyle}}

## Instrucción

Generá UN SOLO prompt en inglés, listo para enviar a un generador de imágenes (Gemini Image), para un cover vertical 4:5 de Meta Ads del ángulo "{{coverAngle}}".

El prompt debe:
- Tener entre 250 y 300 palabras.
- Describir la escena visual, la iluminación, la paleta, la composición y la ubicación del titular.
- Usar obligatoriamente los colores de la identidad visual.
- Reflejar el hook del ángulo y el ángulo de mercado consolidado.
- Respetar el estilo visual del ADN.
- Si se indicó un estilo de composición previo, elegir un estilo DIFERENTE (A/B/C/D/E) y evitar repetirlo.
- NO incluir precios ni números inventados.
- NO describir el producto con palabras técnicas que contradigan las imágenes de referencia.
- NO devolver markdown, solo el texto del prompt en inglés.

## Output

Devolvé EXCLUSIVAMENTE el prompt en inglés. Sin saludos, sin explicaciones, sin código.
