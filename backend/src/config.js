'use strict';

require('dotenv').config();

const config = {
  port: parseInt(process.env.BACKEND_PORT || '8080', 10),
  apiKey: process.env.BACKEND_API_KEY || '',
  databaseUrl: process.env.DATABASE_URL || '',
  sqlitePath: process.env.SQLITE_PATH || './backend/data/links.db',
};

module.exports = config;
