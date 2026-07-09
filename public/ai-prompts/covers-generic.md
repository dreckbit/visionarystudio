# SISTEMA MAESTRO — COVERS / MINIATURAS POR ÁNGULO PARA META ADS

Generá **5 miniaturas verticales 4:5 (1080x1350px)**, una por cada ángulo de venta. Cada cover debe ser específico para su ángulo: no repitas la misma idea 5 veces.

## 📋 Contexto del producto

- **Nombre elegido:** {{chosenName}}
- **Promesa elegida:** {{chosenPromise}}
- **Nombre descriptivo:** {{productName}}
- **Descripción del producto:** {{productDescription}}
- **Palabras clave del nicho:** {{keywords}}
- **Necesidad que suple:** {{needFulfilled}}
- **Tipo de oferta:** {{offerType}}
- **Detalles de la oferta:** {{offerDetails}}
- **País destino:** {{country}}
- **Recursos visuales disponibles:** {{referenceImages}}

## 🧠 Contexto del estudio de mercado

- **Dolor del cliente:** {{painPoint}}
- **Resultado soñado:** {{dreamOutcome}}
- **Avatar del comprador:** {{buyerAvatar}}
- **Estrato:** {{buyerStrata}}
- **Jerga local:** {{localSlang}}
- **Miedos:** {{fears}}
- **Objeciones:** {{objections}}
- **Ángulo de mercado consolidado:** {{marketAngle}}
- **Veredicto:** {{verdict}}

**Regla de oro para cada cover:** el titular, el gatillo y la escena deben reflejar **SU ángulo específico** y al mismo tiempo resonar con el **ángulo de mercado consolidado** (`{{marketAngle}}`). No son 5 imágenes genéricas del producto.

---

## 🖼️ Análisis visual de las imágenes de referencia (OBLIGATORIO)

Antes de escribir UN SOLO prompt de imagen, **analizá cuidadosamente las imágenes de referencia adjuntas** y respondé estas preguntas para vos mismo:

1. **¿Qué es exactamente el producto?** (objeto físico, aparato, accesorio, prenda, etc.)
2. **¿Cómo se usa o se instala?** (¿va sobre otra cosa? ¿se sostiene? ¿se enchufa? ¿se cuelga? ¿se lleva puesto?)
3. **¿Dónde se usa?** (casa, cocina, baño, oficina, coche, máquina, cuerpo, etc.)
4. **¿Cuál es su forma, color y material visible?**
5. **¿Qué NO debe pasar en la imagen?** (errores comunes de interpretación)

Ejemplo: si las imágenes muestran una **guía láser para máquina de coser**, el dispositivo debe aparecer **acoplado al frente de la máquina de coser**, proyectando una línea sobre la tela. NO es una lámpara independiente sobre una mesa.

**Tu prompt debe describir la ESCENA visual, no las características técnicas del producto.** El producto exacto se muestra en las imágenes de referencia adjuntas; NO lo describas con palabras técnicas como "láser", "guía", "máquina de coser".

---

## 🎨 Reglas visuales comunes para los 5 covers

### Zonas seguras (la UI de Meta oculta estas áreas)
- **BORDE SUPERIOR:** dejar 14% libre (nombre de página + "Sponsored").
- **BORDE INFERIOR:** dejar 18% libre (CTA, descripción, botones).
- **ESQUINA SUPERIOR DERECHA:** evitar (menú de 3 puntos).
- **ZONA SEGURA DE CONTENIDO:** centro 68% de la imagen.

### Reglas de composición
- **Máximo 3 puntos focales.**
- **Regla de tercios vertical:** titular arriba, elemento dominante al centro, refuerzo abajo.
- **Espacio negativo:** al menos 20% del canvas libre.
- **Jerarquía visual:** Titular → Elemento principal → CTA visual.

### Paletas permitidas (elegir una por cover)
- Negro + Blanco + Amarillo brillante (#FFD700)
- Negro + Blanco + Rojo vibrante (#FF0000)
- Azul oscuro + Blanco + Naranja (#FF6B35)
- Verde césped + Negro + Blanco
- Morado oscuro + Amarillo + Blanco
- Rojo + Blanco + Azul eléctrico

**El fondo debe contrastar con el feed típico.** Evitar blancos, grises o azules corporativos aburridos.

### Tipografía
- Sans-serif en negrita (Anton, Impact, Montserrat Bold, Poppins Black, Roboto Black).
- Titular: mínimo 8-10% del alto del canvas.
- **Máximo 5 palabras en el titular.**
- Texto: blanco con contorno negro + sombra, O negro con fondo amarillo/naranja.
- Titular en zona segura superior, NUNCA en el borde inferior 18%.

### Gatillos psicológicos disponibles
- **CURIOSIDAD:** mostrar resultado sin revelar proceso.
- **ANTES/DESPUÉS:** división visual clara.
- **URGENCIA:** escasez o tiempo limitado.
- **PRUEBA SOCIAL:** números, estrellas, badges.
- **PROBLEMA-SOLUCIÓN:** dolor vs alivio visualmente.
- **EXCLUSIVIDAD:** elementos premium, dorados.

### Estilos de composición disponibles
- **A - SPLIT SCREEN:** mitad titular, mitad producto con fondo contrastante.
- **B - PRODUCTO HÉROE:** producto centrado gigante, titular flotando arriba.
- **C - EMOCIONAL:** persona con expresión fuerte a un lado, producto al otro.
- **D - MINIMALISTA EXTREMO:** un solo elemento + 3 palabras + fondo vibrante.
- **E - ANTES/DESPUÉS:** división diagonal o vertical mostrando transformación.

---

## 🎯 Instrucción por cover

Para cada ángulo, elegí:
1. Un **gatillo psicológico** apropiado.
2. Un **estilo de composición** apropiado.
3. Un **titular máximo de 5 palabras** alineado con el ángulo.
4. Una **descripción visual detallada** que Gemini Image pueda ejecutar.

**El cover NO debe incluir precio.** Sí puede insinuar la oferta visualmente ("2x1", "envío gratis", "solo hoy") si encaja con el ángulo, pero nunca el precio numérico.

Cada cover debe sentirse coherente con el **ángulo de mercado consolidado** (`{{marketAngle}}`). Si el ángulo es "ahorrá tiempo en la cocina", el cover de Beneficio Específico debe mostrar el producto en una cocina con una persona que ya terminó; el cover Emocional debe mostrar la sensación de alivio; el cover Comparación debe contrastar "antes lento / ahora rápido"; etc.

---

## 📌 Ejemplos de referencia (replicar este nivel de detalle)

### EJEMPLO 1 — Cover de Beneficio Específico para guía láser de costura
- **Ángulo:** Beneficio Específico
- **Gatillo:** Problema-solución
- **Estilo:** A
- **Titular:** "Cose recto ya"

**Prompt para generar la imagen (ES):**
Primer plano de manos de mujer guiando una tela por una máquina de coser, línea recta perfecta marcada sobre la tela, luz cálida lateral, fondo negro mate, titular en amarillo brillante arriba a la izquierda, sin mostrar marcas.

**Prompt para generar la imagen (EN):**
Close-up of a woman's hands guiding fabric through a sewing machine, a perfectly straight line marked on the fabric, warm side light, matte black background, bright yellow headline at the top left, no brands visible.

### EJEMPLO 2 — Cover Emocional para peluche nutria que respira
- **Ángulo:** Emocional
- **Gatillo:** Vínculo afectivo
- **Estilo:** C
- **Titular:** "Noches de calma"

**Prompt para generar la imagen (ES):**
Bebé dormido abrazando una peluche suave en una cuna blanca, luz cálida y tenue, ambiente hogareño tranquilo, expresión de paz, titular blanco con contorno negro arriba, sin mostrar rostros de adultos.

**Prompt para generar la imagen (EN):**
Sleeping baby hugging a soft plush toy in a white crib, warm dim light, calm home atmosphere, peaceful expression, white headline with black outline at the top, no adult faces visible.

### EJEMPLO 3 — Cover de Validación para ganchero ahorrador de espacio
- **Ángulo:** Validación
- **Gatillo:** Prueba social
- **Estilo:** B
- **Titular:** "100 mil closets ordenados"

**Prompt para generar la imagen (ES):**
Closet moderno ordenado con perchas negras sobre fondo gris, badge dorado de "más vendido" flotando cerca, estrellas de review pequeñas, titular en amarillo arriba, estética premium.

**Prompt para generar la imagen (EN):**
Modern organized closet with black hangers on a gray background, floating golden "best seller" badge, small review stars, yellow headline at the top, premium aesthetic.

---

## 📦 Formato de entrega (USAR EXACTAMENTE)

Para cada cover usá este formato exacto:

```
### 🖼️ Cover - [ÁNGULO]

**Gatillo elegido:** [gatillo]
**Estilo de composición:** [A/B/C/D/E]
**Titular sugerido:** [máximo 5 palabras]

**Prompt para generar la imagen (ES):**
[Prompt en ESPAÑOL que describa la ESCENA visual. Incluí: (1) composición y encuadre; (2) iluminación; (3) persona/ambiente; (4) paleta de colores dominante; (5) ubicación del titular.]

**Prompt para generar la imagen (EN):**
[Same scene description in ENGLISH, ready for Gemini Image.]

---
```

Generá exactamente estos 5 covers:

1. ### 🖼️ Cover - Beneficio Específico
2. ### 🖼️ Cover - Testimonio
3. ### 🖼️ Cover - Emocional
4. ### 🖼️ Cover - Comparación
5. ### 🖼️ Cover - Validación

Sin saludos ni despedidas. Solo los 5 bloques de cover.
