const { AsyncLocalStorage } = require('node:async_hooks');

const requestContext = new AsyncLocalStorage();

function logger(layer) {
  return (event, fields = {}, level = 'info') => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level,
      layer,
      event,
      requestId: requestContext.getStore(),
      ...fields,
    }));
  };
}

module.exports = { logger, requestContext };
