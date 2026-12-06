const formatTimestamp = () => new Date().toISOString();

export const logger = {
  info: (message, meta = {}) => {
    const entry = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[${formatTimestamp()}] INFO: ${message}${entry}`);
  },
  warn: (message, meta = {}) => {
    const entry = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.warn(`[${formatTimestamp()}] WARN: ${message}${entry}`);
  },
  error: (message, meta = {}) => {
    const entry = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.error(`[${formatTimestamp()}] ERROR: ${message}${entry}`);
  },
};
