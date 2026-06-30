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
- **Ángulo de mercado:** {{marketAngle}}
- **Veredicto:** {{verdict}}

## 🖼️ Análisis visual de las imágenes de referencia

Antes de escribir los prompts de imagen, **analizá cuidadosamente las imágenes de referencia adjuntas** y respondé estas preguntas para vos mismo:

1. **¿Qué es exactamente el producto?** (objeto físico, aparato, accesorio, prenda, etc.)
2. **¿Cómo se usa o se instala?** (¿va sobre otra cosa? ¿se sostiene? ¿se enchufa? ¿se cuelga? ¿se lleva puesto?)
3. **¿Dónde se usa?** (casa, cocina, baño, oficina, coche, máquina, cuerpo, etc.)
4. **¿Cuál es su forma, color y material visible?**
5. **¿Qué NO debe pasar en la imagen?** (errores comunes de interpretación)

Ejemplo: si las imágenes muestran una **guía láser para máquina de coser**, el dispositivo debe aparecer **acoplado al frente de la máquina de coser**, proyectando una línea sobre la tela. NO es una lámpara independiente sobre una mesa.

**Regla de oro:** cada cover comunica **UN SOLO ÁNGULO** con **UN SOLO GATILLO PSICOLÓGICO**. No intentes meter todo en una sola imagen.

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
- Máximo 5 palabras en el titular.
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
4. Una **descripción visual detallada** que Gemini/ChatGPT Image pueda ejecutar.

**El cover NO debe incluir precio.** Sí puede insinuar la oferta visualmente ("2x1", "envío gratis", "solo hoy") si encaja con el ángulo, pero nunca el precio numérico.

---

## 📦 Formato de entrega

Para cada cover usá este formato exacto:

```
### 🖼️ Cover - [ÁNGULO]

**Gatillo elegido:** [gatillo]
**Estilo de composición:** [A/B/C/D/E]
**Titular sugerido:** [máximo 5 palabras]

**Prompt para generar la imagen:**
[Generá un prompt completo y autocontenido en ESPAÑOL, listo para enviar a Gemini/ChatGPT Image. El prompt DEBE incluir: (1) una descripción exacta del producto basada en las imágenes de referencia adjuntas, incluyendo su forma real, color, material, instalación y uso correcto; (2) el ángulo de venta y el gatillo psicológico de este cover; (3) la descripción visual detallada: formato vertical 4:5, paleta de colores, encuadre, elemento principal, expresión o acción de la persona, fondo, texto en imagen si aplica, zonas seguras de Meta y estilo de iluminación. Si el producto va instalado sobre otro objeto, aclarálo explícitamente para evitar interpretaciones incorrectas.]

---
```

Generá exactamente estos 5 covers:

1. ### 🖼️ Cover - Beneficio Específico
2. ### 🖼️ Cover - Testimonio
3. ### 🖼️ Cover - Emocional
4. ### 🖼️ Cover - Comparación
5. ### 🖼️ Cover - Validación

Sin saludos ni despedidas. Solo los 5 bloques de cover.
