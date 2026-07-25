export { HistoryContainer } from './presentation/containers/HistoryContainer';
export type { HistoryContainerProps } from './presentation/containers/HistoryContainer';

export type { HistoryRepository } from './domain/ports/HistoryRepository';
export type { FileExporter } from './domain/ports/FileExporter';
export type { FileImporter } from './domain/ports/FileImporter';
export type { ConfirmationDialog } from './domain/ports/ConfirmationDialog';
export type { AiPromptGenerator } from './domain/ports/AiPromptGenerator';
export type { ProductDataFormatter } from './domain/ports/ProductDataFormatter';
export type { HistoryNavigator } from './domain/ports/HistoryNavigator';
export type { HistoryConfigProvider } from './domain/ports/HistoryConfigProvider';

export { IndexedDbHistoryRepository } from './infrastructure/adapters/IndexedDbHistoryRepository';
export { JsonFileExporter } from './infrastructure/adapters/JsonFileExporter';
export { JsonFileImporter } from './infrastructure/adapters/JsonFileImporter';
export { MasterPromptGenerator } from './infrastructure/adapters/MasterPromptGenerator';
export { ProductDataTextFormatter } from './infrastructure/adapters/ProductDataTextFormatter';
export { AppHistoryNavigator } from './infrastructure/adapters/AppHistoryNavigator';
export { AppConfirmationDialog } from './infrastructure/adapters/AppConfirmationDialog';
export { StaticHistoryConfigProvider } from './infrastructure/adapters/StaticHistoryConfigProvider';

export { filterProducts } from './application/filterProducts';
export { useHistory } from './application/useHistory';
