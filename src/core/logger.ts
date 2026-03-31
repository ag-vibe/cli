export type Logger = {
  info: (message: string) => void;
  warn: (message: string) => void;
  error: (message: string) => void;
};

function write(level: string, message: string, json: boolean): void {
  if (json) {
    process.stderr.write(`${JSON.stringify({ level, message })}\n`);
    return;
  }
  process.stderr.write(`[${level}] ${message}\n`);
}

export function createLogger(json: boolean): Logger {
  return {
    info: (message) => write("info", message, json),
    warn: (message) => write("warn", message, json),
    error: (message) => write("error", message, json),
  };
}
