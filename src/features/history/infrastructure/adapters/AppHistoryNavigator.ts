import { Analysis } from '@/types';
import { HistoryNavigator } from '../../domain/ports/HistoryNavigator';

interface AppHistoryNavigatorDeps {
  setEditingId: (id: number | null) => void;
  setActiveTab: (tab: string) => void;
  setPendingLaunchAnalysis: (product: Analysis | null) => void;
  closeDrawer?: () => void;
}

export class AppHistoryNavigator implements HistoryNavigator {
  private deps: AppHistoryNavigatorDeps;

  constructor(deps: AppHistoryNavigatorDeps) {
    this.deps = deps;
  }

  edit(id: number): void {
    this.deps.setEditingId(id);
    this.deps.setActiveTab('analysis');
    this.deps.closeDrawer?.();
  }

  launch(product: Analysis): void {
    this.deps.setPendingLaunchAnalysis(product);
    this.deps.setActiveTab('launch');
    this.deps.closeDrawer?.();
  }
}
