'use strict';

// Discord bot launcher (project entry point).
require('dotenv').config();
const { start } = require('./discord-bot/src');

start();
