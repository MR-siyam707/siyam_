
const GLOBAL_KEY = "persistent_bot_uptime";

let startTimePromise = null;

async function getStartTime() {
  if (!global.db || !global.db.globalData) {
    throw new Error("Global database is not ready.");
  }

  const database = global.db.globalData;

  if (!startTimePromise) {
    startTimePromise = (async () => {
      let saved = await database.get(GLOBAL_KEY);

      if (!saved) {
        const startedAt = Date.now();

        try {
          saved = await database.create(GLOBAL_KEY, {
            data: { startedAt }
          });
        } catch (error) {
          // Another command may have created it at the same time.
          saved = await database.get(GLOBAL_KEY);
          if (!saved) throw error;
        }
      }

      let startedAt = Number(saved?.data?.startedAt);

      if (!Number.isFinite(startedAt) || startedAt <= 0) {
        startedAt = Date.now();

        if (saved) {
          await database.set(
            GLOBAL_KEY,
            { startedAt },
            "data.startedAt"
          );
        } else {
          await database.create(GLOBAL_KEY, {
            data: { startedAt }
          });
        }
      }

      return startedAt;
    })().catch(error => {
      startTimePromise = null;
      throw error;
    });
  }

  return startTimePromise;
}

function formatDuration(milliseconds) {
  const totalSeconds = Math.floor(milliseconds / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds };
}

async function getPersistentUptime() {
  const startedAt = await getStartTime();
  const elapsedMs = Math.max(0, Date.now() - startedAt);

  return {
    startedAt,
    elapsedMs,
    ...formatDuration(elapsedMs)
  };
}

module.exports = {
  getPersistentUptime
};
            
