"use client";

import { useState } from "react";
import axios from "axios";

const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;

export default function Connection() {
  const [status, setStatus] = useState<{ mongo?: boolean } | null>(null);
  const [error, setError] = useState("");

  const checkConnection = async () => {
    setError("");
    try {
      const response = await axios.get(`${HTTP_SERVER}/lab6/status`);
      setStatus(response.data);
    } catch {
      setStatus(null);
      setError("Unable to read the MongoDB connection status.");
    }
  };

  return (
    <section id="wd-lab6-connection" className="mb-8">
      <h2 className="mb-3 text-2xl font-semibold">MongoDB Connection</h2>
      <button
        type="button"
        onClick={checkConnection}
        className="rounded bg-blue-600 px-4 py-2 text-white"
      >
        Check Connection
      </button>
      {status && (
        <p className="mt-3">
          MongoDB: {status.mongo ? "Connected" : "Not connected"}
        </p>
      )}
      {error && <p className="mt-3 text-red-600">{error}</p>}
    </section>
  );
}
