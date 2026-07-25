import { describe, it, expect } from 'vitest';
import { buildProductDataText } from './productDataBuilder';
import { Analysis } from '@/types';

function createBaseProduct(overrides: Partial<Analysis> = {}): Analysis {
  return {
    id: 1,
    productName: 'Test Product',
    date: '2024-01-15',
    platform: 'Dropi',
    productLink: '',
    keywords: '',
    photo: '',
    supplierPrice: 10000,
    suppliers: [],
    suggestedPrice: 15000,
    sellPrice: 129900,
    competitorCount: 'Menos de 2',
    competitorPrice: 0,
    catalogAvailable: 'Si',
    canImport: 'Si',
    aov: 'Bajo',
    satisfiesNeed: 'Si',
    needFulfilled: '',
    wowEffect: 'Si',
    captivatingAd: 'Si',
    highValuePerception: 'Si',
    isBlackProduct: 'No',
    store: 'Mi Tienda',
    videoLink: '',
    sellingAngle: '',
    campaignName: '',
    testAction: '',
    collection: 'Tecnología',
    campaignStatus: 'APAGADO',
    developer: '',
    notes: '',
    score: 85,
    result: '',
    category: 'Testeo fijo',
    marketplaceMessage: '',
    createdAt: '2024-01-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('buildProductDataText', () => {
  it('generates markdown for a complete product with bundle offers', () => {
    const product = createBaseProduct({
      productName: 'LáserTrack',
      keywords: 'rastreador, gps, mascotas',
      sellPrice: 129900,
      aov: 'Medio',
      needFulfilled: 'Encuentra mascotas perdidas rápidamente.',
      devReferenceName: 'GPS Tracker Pro',
      devDescription: 'Rastreador compacto con batería de larga duración.',
      devReviews: 'Los usuarios destacan la precisión y facilidad de uso.',
      offerType: 'Urgencia + Regalo (nicho)',
      offerDetails: 'Lleva 2 con 20% de descuento.',
      sellingAngle: 'Tranquilidad para dueños de mascotas.',
      notes: 'Verificar stock antes de campaña.',
      twoUnitOffer: { sellingPrice: 199900, profit: 45000 },
      threeUnitOffer: { sellingPrice: 279900, profit: 75000 },
    });

    const result = buildProductDataText(product);

    expect(result).toContain('# Datos del producto');
    expect(result).toContain('- **Producto:** LáserTrack');
    expect(result).toContain('- **Palabras clave:** rastreador, gps, mascotas');
    expect(result).toMatch(/- \*\*Precio real fijado:\*\* \$ 129[.,]900/);
    expect(result).toMatch(/- \*\*Precio de 2 unidades:\*\* \$ 199[.,]900/);
    expect(result).toMatch(/- \*\*Precio de 3 unidades:\*\* \$ 279[.,]900/);
    expect(result).toContain('- **Nivel de ticket:** Medio');
    expect(result).toContain('- **Problema que resuelve:** Encuentra mascotas perdidas rápidamente.');
    expect(result).toContain('- **Producto de referencia:** GPS Tracker Pro');
    expect(result).toContain('- **Descripción de la competencia:** Rastreador compacto con batería de larga duración.');
    expect(result).toContain('- **Opiniones y reviews:** Los usuarios destacan la precisión y facilidad de uso.');
    expect(result).toContain('- **Tipo de oferta:** Urgencia + Regalo (nicho)');
    expect(result).toContain('- **Detalle de la oferta:** Lleva 2 con 20% de descuento.');
    expect(result).toContain('- **Ángulo de venta principal:** Tranquilidad para dueños de mascotas.');
    expect(result).toContain('- **Notas adicionales:** Verificar stock antes de campaña.');
  });

  it('uses country from product for currency formatting', () => {
    const product = createBaseProduct({
      country: 'Peru',
      sellPrice: 129900,
    });

    const result = buildProductDataText(product);

    expect(result).toMatch(/- \*\*Precio real fijado:\*\* S\/ 129[.,]900/);
  });

  it('shows fallback text for empty fields', () => {
    const product = createBaseProduct({
      productName: '',
      keywords: '',
      aov: '',
      needFulfilled: '',
      sellingAngle: '',
      offerType: '',
      devReferenceName: '',
      devDescription: '',
      devReviews: '',
      offerDetails: '',
      notes: '',
    });

    const result = buildProductDataText(product);

    expect(result).toContain('- **Producto:** —');
    expect(result).toContain('- **Palabras clave:** —');
    expect(result).toContain('- **Nivel de ticket:** —');
    expect(result).toContain('- **Problema que resuelve:** Por favor, defínelo según el país donde se vaya a vender.');
    expect(result).toContain('- **Ángulo de venta principal:** Por favor, genera el ángulo de venta principal teniendo en cuenta el tipo de público al que se le vende, país, estrato socioeconómico, sexo, edad, etc.');
    expect(result).toContain('- **Tipo de oferta:** Por favor, genera el tipo de oferta teniendo en cuenta el tipo de público al que se le vende, país, estrato socioeconómico, sexo, edad, etc.');
    expect(result).toContain('- **Producto de referencia:** —');
    expect(result).toContain('- **Descripción de la competencia:** —');
    expect(result).toContain('- **Opiniones y reviews:** —');
    expect(result).toContain('- **Detalle de la oferta:** —');
    expect(result).toContain('- **Notas adicionales:** —');
  });

  it('shows fallback for missing bundle offers', () => {
    const product = createBaseProduct({
      sellPrice: 129900,
    });

    const result = buildProductDataText(product);

    expect(result).toContain('- **Precio de 2 unidades:** No calculado (usar calculadora para generar)');
    expect(result).toContain('- **Precio de 3 unidades:** No calculado (usar calculadora para generar)');
  });

  it('defaults to Colombia when country is missing', () => {
    const product = createBaseProduct({
      country: undefined,
      sellPrice: 129900,
    });

    const result = buildProductDataText(product);

    expect(result).toMatch(/- \*\*Precio real fijado:\*\* \$ 129[.,]900/);
  });
});
