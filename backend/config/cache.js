const NodeCache = require('node-cache');

// 60-second TTL cache for hub listings
const hubCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = hubCache;
