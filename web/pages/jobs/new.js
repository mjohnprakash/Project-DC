// Create job form page.
import Link from "next/link";
import { useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function CreateJobPage() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");

    try {
      const response = await fetch(`${apiBaseUrl}/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ name, description })
      });

      if (!response.ok) {
        const errorPayload = await response.json();
        setMessage(`Error: ${errorPayload.error || "failed to create job"}`);
        return;
      }

      setName("");
      setDescription("");
      setMessage("Job created! It is now queued for workers.");
    } catch (error) {
      console.error("Failed to create job", error);
      setMessage("Error: unable to reach the API");
    }
  }

  return (
    <main>
      <div className="grid">
        <div className="card">
          <h1>Create Job</h1>
          <p>Submit a new job to the decentralized worker pool.</p>
          <form onSubmit={handleSubmit}>
            <label htmlFor="name">Job Name</label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />

            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              rows="4"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <button type="submit">Create Job</button>
          </form>
          {message && <p>{message}</p>}
        </div>

        <div className="card">
          <h2>Next Steps</h2>
          <p>Return to the jobs list to watch status updates.</p>
          <Link href="/jobs" className="link-button secondary">
            Back to Jobs
          </Link>
        </div>
      </div>
    </main>
  );
}
