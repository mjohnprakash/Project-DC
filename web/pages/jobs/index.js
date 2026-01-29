// Jobs list page with a refresh button.
import Link from "next/link";
import { useEffect, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export default function JobsListPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  async function fetchJobs() {
    setLoading(true);
    try {
      const response = await fetch(`${apiBaseUrl}/jobs`);
      const data = await response.json();
      setJobs(data);
    } catch (error) {
      console.error("Failed to fetch jobs", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchJobs();
  }, []);

  return (
    <main>
      <div className="grid">
        <div className="card">
          <h1>Jobs</h1>
          <p>Track work items dispatched to decentralized workers.</p>
          <div style={{ display: "flex", gap: "12px" }}>
            <button type="button" onClick={fetchJobs} className="secondary">
              Refresh
            </button>
            <Link href="/jobs/new" className="link-button">
              Create Job
            </Link>
          </div>
        </div>

        <div className="card">
          <h2>Job List</h2>
          {loading ? (
            <p>Loading...</p>
          ) : jobs.length === 0 ? (
            <p>No jobs yet. Create the first one!</p>
          ) : (
            <ul>
              {jobs.map((job) => (
                <li key={job.id} style={{ marginBottom: "12px" }}>
                  <strong>{job.name}</strong> — {job.description || "No description"}
                  <div>
                    <span className={`badge ${job.status}`}>{job.status}</span>
                    <span style={{ marginLeft: "8px", fontSize: "12px" }}>
                      Attempts: {job.attempts}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </main>
  );
}
