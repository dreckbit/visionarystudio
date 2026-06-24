import { ConfirmationDialog } from '../../domain/ports/ConfirmationDialog';

interface ConfirmDialogState {
  show: boolean;
  title: string;
  message: string;
  action: () => void | Promise<void>;
}

export class TrackingConfirmationDialog implements ConfirmationDialog {
  private setConfirmDialog: (dialog: ConfirmDialogState | null) => void;

  constructor(
    setConfirmDialog: (dialog: ConfirmDialogState | null) => void
  ) {
    this.setConfirmDialog = setConfirmDialog;
  }

  confirm(options: {
    title: string;
    message: string;
    action: () => void | Promise<void>;
  }): void {
    this.setConfirmDialog({
      show: true,
      title: options.title,
      message: options.message,
      action: options.action,
    });
  }
}
