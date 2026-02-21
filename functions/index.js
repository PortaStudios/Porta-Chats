const functions = require("firebase-functions");
const admin = require("firebase-admin");
admin.initializeApp();

exports.deleteExpiredMessages = functions.pubsub
  .schedule("every 1 hours")
  .onRun(async (context) => {
    const now = Date.now();
    const cutoff = now - 86400000; // 24 hours

    const groupsRef = admin.database().ref("groups");
    const groupsSnapshot = await groupsRef.once("value");

    const updates = {};

    groupsSnapshot.forEach((group) => {
      const messagesSnapshot = group.child("messages");
      messagesSnapshot.forEach((msg) => {
        if (msg.child("timestamp").val() < cutoff) {
          // Add to atomic update object
          updates[`groups/${group.key}/messages/${msg.key}`] = null;
        }
      });
    });

    // Perform atomic multi-path update if there are messages to delete
    if (Object.keys(updates).length > 0) {
      await admin.database().ref().update(updates);
      console.log(`Deleted ${Object.keys(updates).length} expired messages.`);
    } else {
      console.log("No expired messages found.");
    }

    return null;
  });
