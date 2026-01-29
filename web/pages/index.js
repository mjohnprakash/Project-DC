// Simple login screen (no real authentication, just navigation).
import { useRouter } from "next/router";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    // In this MVP we simply navigate to the jobs list.
    if (email && password) {
      router.push("/jobs");
    }
  }

  return (
    <main>
      <div className="card">
        <h1>Central Dashboard</h1>
        <p>Log in to manage jobs.</p>
        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          <button type="submit">Enter Dashboard</button>
        </form>
      </div>
    </main>
  );
}
