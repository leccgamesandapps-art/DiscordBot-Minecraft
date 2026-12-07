'use strict';

const config = require('../config');
const { SqliteStore } = require('./sqlite-store');
const { PostgresStore } = require('./postgres-store');

/**
 * Create the appropriate store based on configuration.
 * - DATABASE_URL set  -> PostgreSQL
 * - otherwise          -> SQLite (local dev)
 */
async function createStore() {
  if (config.databaseUrl) {
    const store = new PostgresStore(config.databaseUrl);
    await store.init();
    return store;
  }
  return new SqliteStore(config.sqlitePath);
}

module.exports = { createStore };
