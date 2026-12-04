const express = require('express');
const swaggerUi = require('swagger-ui-express');
const spec = require('../../swagger.json');
const { requireAuth } = require('../middlewares/http');
const auth = require('../services/auth');
const shopping = require('../services/shopping');
const { logger } = require('../logger');

const log = logger('controllers');

async function register(req, res) {
  log('registration_received');
  res.status(201).json(await auth.register(req.body));
}

async function login(req, res) {
  log('login_received');
  res.json(await auth.login(req.body));
}

function listProducts(req, res) {
  log('product_listing_received');
  res.json(shopping.listProducts());
}

function checkout(req, res) {
  log('checkout_received');
  res.status(201).json(shopping.checkout(req.userId, req.body));
}

function health(req, res) {
  log('health_checked');
  res.set('Cache-Control', 'no-store').status(200).json({ status: 'ok' });
}

const router = express.Router();
const json = express.json({ limit: '32kb' });

router.get('/health', health);
router.post('/usuarios', json, register);
router.post('/login', json, login);
router.get('/produtos', requireAuth, listProducts);
router.post('/compras', requireAuth, json, checkout);
router.get('/swagger.json', (req, res) => res.json(spec));
router.use('/docs', swaggerUi.serve, swaggerUi.setup(spec));

module.exports = router;
