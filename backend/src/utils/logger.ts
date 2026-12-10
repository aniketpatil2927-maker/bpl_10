export const logger = {
  info(event: string, meta?: Record<string, string | number | boolean | undefined>): void {
    const details = meta ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[BPL-API] ${new Date().toISOString()} INFO ${event}${details}`);
  },
  warn(event: string, meta?: Record<string, string | number | boolean | undefined>): void {
    const details = meta ? ` ${JSON.stringify(meta)}` : '';
    console.warn(`[BPL-API] ${new Date().toISOString()} WARN ${event}${details}`);
  },
  error(event: string, err?: unknown): void {
    const msg = err instanceof Error ? err.message : String(err || 'Unknown error');
    console.error(`[BPL-API] ${new Date().toISOString()} ERROR ${event}: ${msg}`);
  },
};
