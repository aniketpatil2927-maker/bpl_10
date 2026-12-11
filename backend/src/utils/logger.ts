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
    if (err instanceof Error) {
      const code = (err as { code?: string }).code;
      const aggErrors = (err as unknown as { errors?: Error[] }).errors;
      const causeMsg =
        !err.message && Array.isArray(aggErrors)
          ? aggErrors.map((e) => e.message).join('; ')
          : '';
      const detail = [code, err.message || causeMsg].filter(Boolean).join(' - ') || err.name;
      console.error(`[BPL-API] ${new Date().toISOString()} ERROR ${event}: ${detail}`);
      return;
    }
    console.error(`[BPL-API] ${new Date().toISOString()} ERROR ${event}: ${String(err || 'Unknown error')}`);
  },
};
