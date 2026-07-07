const PLACEHOLDER_PATTERN = /\{\{([\w.]+)\}\}/g;

export class PromptVariableResolver {
  resolve(template: string, context: Record<string, unknown>): string {
    return template.replace(PLACEHOLDER_PATTERN, (match, path) => {
      const value = this.getValueByPath(context, path);
      return value === undefined || value === null ? '' : String(value);
    });
  }

  private getValueByPath(context: Record<string, unknown>, path: string): unknown {
    const parts = path.split('.');
    let current: unknown = context;

    for (const part of parts) {
      if (current === null || current === undefined) {
        return undefined;
      }
      if (typeof current === 'object' && part in current) {
        current = (current as Record<string, unknown>)[part];
      } else {
        return undefined;
      }
    }

    return current;
  }
}
