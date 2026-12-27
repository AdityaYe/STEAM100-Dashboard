import app from "./app";
import { connectDB } from "./config/db";
import { startSteamTrackerJob } from "./jobs/steamTracker.job";
import { fetchSteamGames } from "./services/games.service";
import { saveTodayHistory } from "./services/history.service";
import { GameHistory } from "./models/GameHistory.models";
import { logger } from "./utils/logger";

const PORT = process.env.PORT || 5000;

const runStartupCheck = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (await GameHistory.exists({ date: today })) {
      logger.info("Today's data already exists");
      // warm the cache so the first visitor does not wait on Steam
      await fetchSteamGames();
    } else {
      logger.info("No data for today → inserting...");
      await saveTodayHistory();
    }
  } catch (error) {
    logger.error("Startup check failed:", error);
  }
};

const startServer = async () => {
  await connectDB();

  // Express 5 passes listen errors (e.g. EADDRINUSE) to this callback
  app.listen(PORT, (error?: Error) => {
    if (error) {
      logger.error("Failed to start server:", error);
      process.exit(1);
    }

    logger.info(`Server running on http://localhost:${PORT}`);
  });

  startSteamTrackerJob();
  await runStartupCheck();
};

startServer();
