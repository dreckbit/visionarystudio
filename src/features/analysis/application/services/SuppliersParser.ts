export class SuppliersParser {
  static parse(input: string): string[] {
    if (!input || !input.trim()) return [];
    return input
      .split(',')
      .map(p => p.trim())
      .filter(p => p.length > 0);
  }

  static parseCount(input: string): number {
    return SuppliersParser.parse(input).length;
  }
}
