import cluster from "cluster";
import * as dotenv from "dotenv";

// Load environment variables before we read configuration values derived from them.
dotenv.config();

// Main entry point of the application
async function main() {
  // Check if this is the primary (master) process
  if (cluster.isPrimary) {
    const { startMaster } = await import("./Master");
    console.log("Starting master process...");
    await startMaster();
  } else {
    const { startWorker } = await import("./Worker");
    // This is a worker process
    console.log("Starting worker process...");
    await startWorker();
  }
}

// Start the application
main().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
