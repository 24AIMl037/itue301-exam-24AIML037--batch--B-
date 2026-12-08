const EventEmitter = require('events');

class ParcelEmitter extends EventEmitter {}

// Export one shared singleton instance across the application
const parcelEvents = new ParcelEmitter();

module.exports = parcelEvents;
