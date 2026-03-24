const now = () => new Date().toISOString();

const format = (scope, message, metadata) => {
  if (!metadata) {
    return `${now()} [${scope}] ${message}`;
  }
  return `${now()} [${scope}] ${message} ${JSON.stringify(metadata)}`;
};

const logger = {
  info(scope, message, metadata) {
    console.info(format(scope, message, metadata));
  },
  warn(scope, message, metadata) {
    console.warn(format(scope, message, metadata));
  },
  error(scope, message, metadata) {
    console.error(format(scope, message, metadata));
  },
  debug(scope, message, metadata) {
    if (import.meta.env.DEV) {
      console.debug(format(scope, message, metadata));
    }
  }
};

export default logger;
