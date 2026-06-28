import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const logsDir = path.resolve(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const logFile = path.join(logsDir, 'app.log');

function now(): string {
  return new Date().toISOString();
}

function write(level: string, ...args: unknown[]): void {
  const message = args.map(a => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
  const line = `[${now()}] [${level}] ${message}\n`;
  fs.appendFileSync(logFile, line);
  // Also keep console output for development
  console.log(`[${level}]`, ...args);
}

export const logger = {
  info: (...args: unknown[]) => write('INFO', ...args),
  error: (...args: unknown[]) => write('ERROR', ...args),
  warn: (...args: unknown[]) => write('WARN', ...args),
  debug: (...args: unknown[]) => write('DEBUG', ...args),
};

export default logger;
