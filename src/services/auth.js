const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const jwt = require('jsonwebtoken');
const { users } = require('../repositories/database');
const { makeUser, publicUser } = require('../models/records');
const { logger } = require('../logger');
const ApiError = require('./api-error');

const log = logger('services');
const deriveKey = promisify(scrypt);
const secret = process.env.JWT_SECRET || randomBytes(32);
const tokenOptions = { issuer: 'api-compras', audience: 'api-compras' };

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = body?.password;
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || typeof password !== 'string' || password.length < 8 || password.length > 128) {
    throw new ApiError(400, 'INVALID_CREDENTIALS', 'Informe um e-mail válido e uma senha de 8 a 128 caracteres.');
  }
  return { email, password };
}

async function register(body) {
  log('registration_started');
  const { email, password } = credentials(body);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 100) {
    throw new ApiError(400, 'INVALID_NAME', 'Informe um nome de 1 a 100 caracteres.');
  }

  const salt = randomBytes(16);
  const passwordHash = await deriveKey(password, salt, 64);
  if (users.find((user) => user.email === email)) {
    throw new ApiError(409, 'EMAIL_IN_USE', 'E-mail já cadastrado.');
  }

  return publicUser(users.insert(makeUser(name, email, salt, passwordHash)));
}

async function login(body) {
  log('login_started');
  const { email, password } = credentials(body);
  const user = users.find((record) => record.email === email);
  const key = await deriveKey(password, user?.salt ?? Buffer.alloc(16), 64);
  if (!user || !timingSafeEqual(key, user.passwordHash)) {
    throw new ApiError(401, 'LOGIN_FAILED', 'E-mail ou senha incorretos.');
  }

  const token = jwt.sign({}, secret, {
    ...tokenOptions, subject: user.id, algorithm: 'HS256', expiresIn: '1h',
  });
  log('token_issued', { userId: user.id });
  return { token, tokenType: 'Bearer', expiresIn: 3600 };
}

function authenticate(token) {
  log('token_verification_started');
  let claims;
  try {
    claims = jwt.verify(token, secret, { ...tokenOptions, algorithms: ['HS256'] });
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) throw error;
    throw new ApiError(401, 'INVALID_TOKEN', 'Token inválido ou expirado.');
  }
  if (typeof claims.sub !== 'string' || !users.get(claims.sub)) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Token inválido ou expirado.');
  }
  return claims.sub;
}

module.exports = { register, login, authenticate };
