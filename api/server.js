// Simple Express API for creating and listing jobs.
// Everything is intentionally straightforward and commented for beginners.

const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const { createClient } = require("redis");

const app = express();
const port = process.env.PORT || 8000;

// Read connection details from environment variables.
const postgresConfig = {
  host: process.env.POSTGRES_HOST || "postgres",
  port: Number(process.env.POSTGRES_PORT || 5432),
  user: process.env.POSTGRES_USER || "projectdc",
  password: process.env.POSTGRES_PASSWORD || "projectdc",
  database: process.env.POSTGRES_DB || "projectdc"
};

const redisUrl = process.env.REDIS_URL || "redis://redis:6379";

// Create Postgres connection pool.
const pool = new Pool(postgresConfig);

// Create Redis client for pushing jobs into the queue.
const redisClient = createClient({ url: redisUrl });

app.use(cors());
app.use(express.json());

// Helper: ensure the jobs table exists.
async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS jobs (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'queued',
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);
}

// Health check endpoint for convenience.
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Create a new job and push it into the Redis queue.
app.post("/jobs", async (req, res) => {
  try {
    const { name, description } = req.body;

    // Basic validation to keep input safe and clear.
    if (!name || typeof name !== "string") {
      return res.status(400).json({ error: "name is required" });
    }

    // Insert the job into Postgres with a queued status.
    const result = await pool.query(
      `
      INSERT INTO jobs (name, description, status, attempts)
      VALUES ($1, $2, 'queued', 0)
      RETURNING *;
      `,
      [name, description || ""]
    );

    const job = result.rows[0];

    // Push the job ID into the Redis queue.
    await redisClient.lPush("jobs", String(job.id));

    return res.status(201).json(job);
  } catch (error) {
    console.error("Failed to create job", error);
    return res.status(500).json({ error: "failed to create job" });
  }
});

// List all jobs in reverse creation order.
app.get("/jobs", async (_req, res) => {
  try {
    const result = await pool.query("SELECT * FROM jobs ORDER BY id DESC;");
    return res.json(result.rows);
  } catch (error) {
    console.error("Failed to fetch jobs", error);
    return res.status(500).json({ error: "failed to fetch jobs" });
  }
});

// Fetch a single job by ID.
app.get("/jobs/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "invalid job id" });
    }

    const result = await pool.query("SELECT * FROM jobs WHERE id = $1;", [id]);

    if (!result.rows[0]) {
      return res.status(404).json({ error: "job not found" });
    }

    return res.json(result.rows[0]);
  } catch (error) {
    console.error("Failed to fetch job", error);
    return res.status(500).json({ error: "failed to fetch job" });
  }
});

// Start the server after connections are ready.
async function start() {
  try {
    await pool.connect();
    await redisClient.connect();
    await ensureSchema();

    app.listen(port, () => {
      console.log(`API listening on port ${port}`);
    });
  } catch (error) {
    console.error("Failed to start API", error);
    process.exit(1);
  }
}

start();
