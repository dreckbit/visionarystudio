export abstract class AiError extends Error {
  abstract readonly code: string;
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = this.constructor.name;
  }
}

export class AiProviderError extends AiError {
  readonly code = 'AI_PROVIDER_ERROR';
  constructor(
    message: string,
    readonly providerId: string,
    readonly status?: number,
    options?: ErrorOptions
  ) {
    super(message, options);
  }
}

export class AiConfigError extends AiError {
  readonly code = 'AI_CONFIG_ERROR';
}

export class AiValidationError extends AiError {
  readonly code = 'AI_VALIDATION_ERROR';
}
