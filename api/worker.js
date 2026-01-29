// Simple background worker that pulls jobs from Redis and updates Postgres.
// It simulates work by sleeping 5-10 seconds, then randomly succeeds or fails.

const { Pool } = require("pg");
const { createClient } = require("redis");

const postgresConfig = {
  host: process.env.POSTGRES_HOST || "postgres",
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || "projectdc",
  password: process.env.POSTGRES_PASSWORD || "projectdc",
  database: process.env.POSTGRES_DB || "projectdc"
};

const redisUrl = process.env.REDIS_URL || "redis://redis:6379";
const queueName = "jobs";
const deadLetterQueueName = "jobs:dead";
const maxRetries = 3;

const pool = new Pool(postgresConfig);
const redisClient = createClient({ url: redisUrl });

// Helper: sleep for a set number of milliseconds.
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper: pick a random delay between 5 and 10 seconds.
function randomWorkDelay() {
  const minMs = 5000;
  const maxMs = 10000;
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

// Helper: randomly fail to demonstrate retries.
function shouldFail() {
  // Roughly 30% chance of failure.
  return Math.random() < 0.3;
}

// Main loop: keep waiting for jobs forever.
async function workLoop() {
  console.log("Worker started and waiting for jobs...");

  while (true) {
    try {
      // BRPOP blocks until a job is available.
      const result = await redisClient.brPop(queueName, 0);
      const jobId = Number(result.element);

      if (Number.isNaN(jobId)) {
        console.warn("Received invalid job ID", result.element);
        continue;
      }

      // Mark job as running.
      await pool.query(
        "UPDATE jobs SET status = 'running', updated_at = NOW() WHERE id = $1;",
        [jobId]
      );

      // Simulate doing the work.
      await sleep(randomWorkDelay());

      // Decide if the job succeeds or fails.
      if (shouldFail()) {
        // Update attempt count in the database.
        const attemptResult = await pool.query(
          "UPDATE jobs SET attempts = attempts + 1, updated_at = NOW() WHERE id = $1 RETURNING attempts;",
          [jobId]
        );

        const attempts = attemptResult.rows[0]?.attempts ?? 0;

        if (attempts < maxRetries) {
          // Re-queue the job for retry.
          await pool.query(
            "UPDATE jobs SET status = 'queued', updated_at = NOW() WHERE id = $1;",
            [jobId]
          );
          await redisClient.rPush(queueName, String(jobId));
          console.log(`Job ${jobId} failed, retrying (${attempts}/${maxRetries})`);
        } else {
          // Move to dead-letter queue after max retries.
          await pool.query(
            "UPDATE jobs SET status = 'failed', updated_at = NOW() WHERE id = $1;",
            [jobId]
          );
          await redisClient.rPush(deadLetterQueueName, String(jobId));
          console.log(`Job ${jobId} failed permanently, moved to DLQ`);
        }

        continue;
      }

      // Success path: mark as done.
      await pool.query(
        "UPDATE jobs SET status = 'done', updated_at = NOW() WHERE id = $1;",
        [jobId]
      );

      console.log(`Job ${jobId} completed successfully`);
    } catch (error) {
      // Log errors and keep the loop running.
      console.error("Worker error", error);
      await sleep(1000);
    }
  }
}

async function start() {
  try {
    await pool.connect();
    await redisClient.connect();
    await workLoop();
  } catch (error) {
    console.error("Failed to start worker", error);
    process.exit(1);
  }
}

start();
