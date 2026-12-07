'use strict';

const connect = require('./connect');
const view = require('./view');
const verify = require('./verify');
const disconnect = require('./disconnect');
const help = require('./help');

module.exports = [connect, view, verify, disconnect, help];
