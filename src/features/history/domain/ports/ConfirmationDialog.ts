export interface ConfirmationDialog {
  confirm(options: {
    title: string;
    message: string;
    action: () => void | Promise<void>;
  }): void;
}
