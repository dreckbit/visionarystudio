import { ConfigProvider } from '../../domain/ports/ConfigProvider';
import { AnalysisConfig } from '../../domain/models/AnalysisConfig';

export class StaticConfigProvider implements ConfigProvider {
  private config: AnalysisConfig;

  constructor(config: AnalysisConfig) {
    this.config = config;
  }

  getDevelopers(): string[] {
    return this.config.developers;
  }

  getStores(): string[] {
    return this.config.stores;
  }

  getCollections(): string[] {
    return this.config.collections;
  }

  getActions(): string[] {
    return this.config.actions;
  }

  getPlatforms(): string[] {
    return this.config.platforms;
  }

  getOfferTypes(): string[] {
    return this.config.offerTypes;
  }

  getFreightCosts(): string[] {
    return this.config.freightCosts;
  }

  getDestinationCountries(): string[] {
    return this.config.destinationCountries;
  }

  getAdminCosts(): string[] {
    return this.config.adminCosts;
  }

  getFulfillmentCosts(): string[] {
    return this.config.fulfillmentCosts;
  }
}
