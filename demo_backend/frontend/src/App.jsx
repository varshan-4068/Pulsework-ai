import { useEffect, useState } from "react";

const API_URL = "http://localhost:4444/api/employees";

export default function App() {
  const [employees, setEmployees] = useState([]);
  const [name, setName] = useState("");
  const [position, setPosition] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchEmployees();
  }, []);

  async function fetchEmployees() {
    try {
      setLoading(true);
      setError("");
      const res = await fetch(API_URL);
      if (!res.ok) {
        throw new Error(`Failed to fetch employees (${res.status})`);
      }
      const data = await res.json();
      setEmployees(data);
    } catch (err) {
      setError(err.message || "Could not connect to backend");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim() || !position.trim()) return;

    try {
      setSubmitting(true);
      setError("");
      const res = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          position: position.trim(),
        }),
      });
      if (!res.ok) {
        throw new Error(`Failed to add employee (${res.status})`);
      }
      const created = await res.json();
      setEmployees((prev) => [...prev, created]);
      setName("");
      setPosition("");
    } catch (err) {
      setError(err.message || "Could not add employee");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container">
      <h1>Employees</h1>

      <form className="form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <input
          type="text"
          placeholder="Position"
          value={position}
          onChange={(e) => setPosition(e.target.value)}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? "Adding..." : "Add Employee"}
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {loading ? (
        <p>Loading employees...</p>
      ) : employees.length === 0 ? (
        <p>No employees found.</p>
      ) : (
        <ul className="list">
          {employees.map((emp) => (
            <li key={emp.id} className="list-item">
              <span>
                <strong>{emp.name}</strong> — {emp.position}
              </span>
              <span className="badge">#{emp.id}</span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
