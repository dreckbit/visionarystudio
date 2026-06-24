import { HistoryConfigProvider } from '../../domain/ports/HistoryConfigProvider';

export class StaticHistoryConfigProvider implements HistoryConfigProvider {
  private collections: string[];

  constructor(options: { collections: string[] }) {
    this.collections = options.collections;
  }

  getCollections(): string[] {
    return this.collections;
  }
}
