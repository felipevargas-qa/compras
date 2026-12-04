const { products, purchases } = require('../repositories/database');
const { makePurchase } = require('../models/records');
const { logger } = require('../logger');
const ApiError = require('./api-error');

const log = logger('services');

function listProducts() {
  log('product_listing_started');
  return products.all();
}

function checkout(userId, body) {
  log('checkout_started', { userId });
  if (!Array.isArray(body?.items) || body.items.length < 1 || body.items.length > 100) {
    throw new ApiError(400, 'INVALID_ITEMS', 'Informe de 1 a 100 itens.');
  }

  const productIds = new Set();
  const items = body.items.map((item) => {
    if (typeof item?.productId !== 'string' || !item.productId.trim()
        || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) {
      throw new ApiError(400, 'INVALID_ITEM', 'Informe um productId e uma quantidade inteira de 1 a 1000.');
    }
    if (productIds.has(item.productId)) {
      throw new ApiError(400, 'DUPLICATE_PRODUCT', 'Informe cada produto apenas uma vez.');
    }
    productIds.add(item.productId);

    const product = products.get(item.productId);
    if (!product) {
      throw new ApiError(404, 'PRODUCT_NOT_FOUND', 'Produto não encontrado.');
    }
    return {
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      unitPriceCents: product.priceCents,
      subtotalCents: product.priceCents * item.quantity,
    };
  });

  return purchases.insert(makePurchase(userId, items));
}

module.exports = { listProducts, checkout };
