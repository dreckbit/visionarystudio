export interface ConfigProvider {
  getDevelopers(): Promise<string[]> | string[];
  getStores(): Promise<string[]> | string[];
  getCollections(): Promise<string[]> | string[];
  getActions(): Promise<string[]> | string[];
  getPlatforms(): Promise<string[]> | string[];
  getOfferTypes(): Promise<string[]> | string[];
  getFreightCosts(): Promise<string[]> | string[];
  getDestinationCountries(): Promise<string[]> | string[];
  getAdminCosts(): Promise<string[]> | string[];
  getFulfillmentCosts(): Promise<string[]> | string[];
}
