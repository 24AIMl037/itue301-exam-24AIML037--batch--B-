const parcelEvents = require('../events/parcelEvents');

const registerNotificationListeners = () => {
  parcelEvents.on('parcel-booked', async (payload) => {
    const startTime = new Date().toISOString();
    try {
      const { trackingId, destinationCity, email } = payload || {};
      console.log(
        `[NOTIFY] start | ${startTime} | Sending SMS/email alert to ${email} for ${trackingId} -> ${destinationCity}`
      );

      // Simulate asynchronous 2-second SMS notification gateway call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const doneTime = new Date().toISOString();
      console.log(
        `[NOTIFY] done  | ${doneTime} | Notification delivered for ${trackingId} (${email})`
      );
    } catch (error) {
      console.error(`[NOTIFY] error | ${new Date().toISOString()} | ${error.message}`);
    }
  });

  parcelEvents.on('error', (error) => {
    console.error(`[NOTIFY] emitter error | ${new Date().toISOString()} | ${error.message}`);
  });
};

module.exports = registerNotificationListeners;
