import { ToastNotifier } from '../../domain/ports/ToastNotifier';

export class ToastNotifierAdapter implements ToastNotifier {
  private showToast: (message: string, type?: 'success' | 'error') => void;

  constructor(showToast: (message: string, type?: 'success' | 'error') => void) {
    this.showToast = showToast;
  }

  success(message: string): void {
    this.showToast(message, 'success');
  }

  error(message: string): void {
    this.showToast(message, 'error');
  }
}
