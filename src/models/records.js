const { randomUUID } = require('node:crypto');
const { logger } = require('../logger');

const log = logger('models');

function makeUser(name, email, salt, passwordHash) {
  const user = { id: randomUUID(), name, email, salt, passwordHash };
  log('user_created', { userId: user.id });
  return user;
}

function publicUser({ id, name, email }) {
  return { id, name, email };
}

function makeProduct(id, name, priceCents) {
  log('product_created', { productId: id });
  return { id, name, priceCents };
}

function makePurchase(userId, items) {
  const purchase = {
    id: randomUUID(),
    userId,
    items,
    totalCents: items.reduce((total, item) => total + item.subtotalCents, 0),
    createdAt: new Date().toISOString(),
  };
  log('purchase_created', { purchaseId: purchase.id, itemCount: items.length });
  return purchase;
}

module.exports = { makeUser, publicUser, makeProduct, makePurchase };
