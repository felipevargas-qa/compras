const { products } = require('./repositories/database');
const { makeProduct } = require('./models/records');
const { register } = require('./services/auth');
const { checkout } = require('./services/shopping');

async function seed() {
  for (const product of [
    makeProduct('arroz', 'Arroz 1 kg', 799),
    makeProduct('feijao', 'Feijão 1 kg', 949),
    makeProduct('leite', 'Leite integral 1 L', 529),
  ]) {
    products.insert(product);
  }

  const ana = await register({ name: 'Ana', email: 'ana@example.com', password: 'Compras123!' });
  const bruno = await register({ name: 'Bruno', email: 'bruno@example.com', password: 'Compras456!' });
  checkout(ana.id, { items: [{ productId: 'arroz', quantity: 2 }, { productId: 'feijao', quantity: 1 }] });
  checkout(bruno.id, { items: [{ productId: 'leite', quantity: 3 }] });
}

module.exports = seed;
