const express = require('express');
const routes = require('./controllers/handlers');
const { requestLogging, notFound, errorHandler } = require('./middlewares/http');
const { logger } = require('./logger');
const seed = require('./seed');

const log = logger('server');
const app = express();

app.disable('x-powered-by');
app.use(requestLogging);

app.use(routes);
app.use(notFound);
app.use(errorHandler);

function startupFailed(error) {
  log('startup_failed', { code: error.code, message: error.message }, 'error');
  process.exitCode = 1;
}

async function start() {
  log('seed_started');
  await seed();
  log('seed_completed');
  const host = process.env.HOST || '127.0.0.1';
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, host, () => {
    log('server_listening', { host, port: server.address().port });
  });
  server.once('error', startupFailed);
}

start().catch(startupFailed);
