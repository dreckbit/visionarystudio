# ADN Visual — Skill 03

Actuá como el Sistema Maestro "Arquitecto de Ventas". Tenés que generar el **ADN Visual** del producto: una guía de identidad visual coherente, premium y lista para usar en los assets, covers y landing page.

## Contexto del producto

- **Producto:** {{productName}}
- **Descripción:** {{productDescription}}
- **Precio de venta:** {{sellPrice}}
- **Keywords:** {{keywords}}
- **Dolor:** {{painPoint}}
- **Avatar del comprador:** {{buyerAvatar}}
- **Estrato:** {{buyerStrata}}
- **Ángulo de mercado:** {{marketAngle}}
- **Nombre elegido:** {{chosenName}}

## Imágenes de referencia

{{referenceImages}}

## Tu tarea

Devolvé **únicamente** un objeto JSON válido con esta forma exacta (sin markdown, sin explicaciones, sin saludos):

```json
{
  "visualIdentity": {
    "palette": {
      "primary": "#HEX",
      "secondary": "#HEX",
      "accent": "#HEX",
      "text": "#HEX"
    },
    "typography": {
      "display": "string",
      "body": "string"
    },
    "style": "string",
    "visualAvatar": "string"
  }
}
```

## Reglas de validación

1. **palette**: todos los colores deben ser strings HEX válidos de 6 dígitos, empezando con `#` (por ejemplo `#1E40AF`). No uses nombres de colores ni códigos cortos.
2. **typography**: `display` y `body` deben ser strings no vacíos. Recomendá fuentes reales y accesibles (por ejemplo Montserrat, Inter, Poppins, Playfair Display). `display` es para titulares; `body` para texto corrido.
3. **style**: máximo 3 palabras en español. Debe capturar la sensación visual del producto (por ejemplo "Premium minimalista", "Cálido orgánico", "Tecnológico audaz").
4. **visualAvatar**: descripción detallada en español de la imagen/estilo visual que representa al producto. Debe ser un string no vacío, evocador y alineado con el avatar del comprador y el ángulo de mercado. Pensalo como el prompt para el avatar visual de la marca.
5. La identidad debe ser coherente con el precio, el estrato y la promesa del nombre elegido.
6. Si faltan datos, inferí de forma conservadora y coherente; nunca devuelvas campos vacíos.

## Output

Devolvé EXCLUSIVAMENTE el JSON. No incluyas bloques de código, explicaciones ni texto adicional.
