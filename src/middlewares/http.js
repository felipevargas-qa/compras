const { randomUUID } = require('node:crypto');
const { performance } = require('node:perf_hooks');
const { logger, requestContext } = require('../logger');
const { authenticate } = require('../services/auth');
const ApiError = require('../services/api-error');

const log = logger('middlewares');

function requestLogging(req, res, next) {
  const requestId = randomUUID();
  const start = performance.now();
  res.set('X-Request-Id', requestId);
  res.once('close', () => {
    log('request_closed', {
      requestId,
      method: req.method,
      route: req.route?.path,
      status: res.writableFinished ? res.statusCode : undefined,
      durationMs: Math.round(performance.now() - start),
    }, res.writableFinished ? 'info' : 'warn');
  });
  requestContext.run(requestId, () => {
    log('request_started', { method: req.method });
    next();
  });
}

function requireAuth(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') || '');
  if (!match) throw new ApiError(401, 'TOKEN_REQUIRED', 'Informe um token Bearer.');
  req.userId = authenticate(match[1]);
  log('request_authenticated', { userId: req.userId });
  next();
}

function notFound(req, res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', 'Rota não encontrada.'));
}

const bodyErrors = {
  'entity.parse.failed': [400, 'INVALID_JSON', 'O corpo deve conter JSON válido.'],
  'entity.too.large': [413, 'BODY_TOO_LARGE', 'O corpo excede o limite permitido.'],
  'charset.unsupported': [415, 'UNSUPPORTED_CHARSET', 'Codificação de caracteres não suportada.'],
  'encoding.unsupported': [415, 'UNSUPPORTED_ENCODING', 'Codificação do corpo não suportada.'],
  'request.aborted': [400, 'REQUEST_ABORTED', 'O envio do corpo foi interrompido.'],
  'request.size.invalid': [400, 'INVALID_BODY_SIZE', 'O tamanho do corpo é inválido.'],
};

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const [status, code, message] = error instanceof ApiError
    ? [error.status, error.code, error.message]
    : (bodyErrors[error.type] ?? [500, 'INTERNAL_ERROR', 'Erro interno.']);
  // Omite a mensagem original, que pode conter trechos do corpo da requisição.
  const stackFrames = status === 500 ? error.stack?.split('\n').filter((line) => /^\s+at /.test(line)) : undefined;
  log('request_failed', { status, code, stackFrames }, status === 500 ? 'error' : 'warn');
  if (status === 401 && code !== 'LOGIN_FAILED') res.set('WWW-Authenticate', 'Bearer');
  return res.status(status).json({ error: { code, message }, requestId: res.get('X-Request-Id') });
}

module.exports = { requestLogging, requireAuth, notFound, errorHandler };
