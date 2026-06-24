export interface ToastNotifier {
  success(message: string): void;
  error(message: string): void;
}
