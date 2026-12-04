const { logger } = require('../logger');

const log = logger('repositories');

class MemoryRepository {
  #records = new Map();

  constructor(collection) {
    this.collection = collection;
  }

  insert(record) {
    this.#records.set(record.id, record);
    log('record_inserted', { collection: this.collection, id: record.id });
    return record;
  }

  all() {
    const records = [...this.#records.values()];
    log('records_listed', { collection: this.collection, count: records.length });
    return records;
  }

  get(id) {
    const record = this.#records.get(id);
    log('record_lookup', { collection: this.collection, found: Boolean(record) });
    return record;
  }

  find(predicate) {
    const record = [...this.#records.values()].find(predicate);
    log('record_search', { collection: this.collection, found: Boolean(record) });
    return record;
  }
}

module.exports = {
  users: new MemoryRepository('users'),
  products: new MemoryRepository('products'),
  purchases: new MemoryRepository('purchases'),
};
