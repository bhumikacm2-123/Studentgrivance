
import { useEffect, useState } from "react";

function BackendTest() {
  const [status, setStatus] = useState("Checking connection...");
  const [error, setError] = useState("");

  const checkBackend = async () => {
    try {
      setStatus("Connecting...");
      setError("");

      const response = await fetch("http://localhost:5000/");

      if (!response.ok) {
        throw new Error("Server error: " + response.status);
      }

      const data = await response.json();
      setStatus(data.message);
    } catch (err) {
      setStatus("Backend connection failed");
      setError(err.message);
    }
  };

  useEffect(() => {
    checkBackend();
  }, []);

  return (
    <div style={{ padding: "25px" }}>
      <h2>Backend Connection Test</h2>
      <p>{status}</p>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <button onClick={checkBackend}>Test Again</button>
    </div>
  );
}

export default BackendTest;
