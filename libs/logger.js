/** Structured JSON logs (one line per event) for CloudWatch Logs Insights. Never log request bodies or secrets. */
function write(level, message, fields = {}) {
  const line = JSON.stringify({ level, message, ...fields });
  if (level === 'error') console.error(line);
  else console.log(line);
}

export const logger = {
  info: (message, fields) => write('info', message, fields),
  warn: (message, fields) => write('warn', message, fields),
  error: (message, fields) => write('error', message, fields),
};

export function errorFields(error) {
  return {
    errorName: error?.name,
    errorMessage: error?.message,
    stack: error?.stack,
  };
}
