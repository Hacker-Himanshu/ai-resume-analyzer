"use client";

import { useState } from "react";

type Analysis = {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  suggestion: string;
};

export default function Home() {
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [result, setResult] = useState<Analysis | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyzeResume() {
    if (!resumeFile || !jobDescription.trim()) {
      setMessage("Please upload a PDF resume and paste the job description.");
      return;
    }

    setLoading(true);
    setMessage("");
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("resume", resumeFile);
      formData.append("jobDescription", jobDescription);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Analysis failed.");
      }

      setResult(data);
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-8">
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-3xl font-bold text-slate-900">
          SMART RESUME ANALYZER
        </h1>

        <p className="mt-3 text-slate-600">
          Upload a PDF resume and paste a job description for AI feedback.
        </p>

        <div className="mt-8">
          <label className="block font-semibold text-slate-800">
            Upload PDF Resume
          </label>

          <input
            type="file"
            accept=".pdf,application/pdf"
            onChange={(event) =>
              setResumeFile(event.target.files?.[0] || null)
            }
            className="mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
          />

          {resumeFile && (
            <p className="mt-2 text-sm text-green-600">
              Selected file: {resumeFile.name}
            </p>
          )}

          <p className="mt-2 text-sm text-slate-500">
            PDF only, maximum file size 5 MB.
          </p>
        </div>

        <div className="mt-6">
          <label className="block font-semibold text-slate-800">
            Job Description
          </label>

          <textarea
            value={jobDescription}
            onChange={(event) => setJobDescription(event.target.value)}
            placeholder="Paste the job description here..."
            className="mt-2 h-48 w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900"
          />
        </div>

        {message && (
          <p className="mt-4 font-medium text-red-600">{message}</p>
        )}

        <button
          onClick={analyzeResume}
          disabled={loading}
          className="mt-6 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
        >
          {loading ? "Analyzing..." : "Analyze My Resume"}
        </button>

        {result && (
          <section className="mt-8 rounded-xl bg-slate-100 p-6">
            <h2 className="text-2xl font-bold text-slate-900">
              Analysis Result
            </h2>

            <p className="mt-4 text-xl font-semibold text-blue-700">
              Job Match Score: {result.score}%
            </p>

            <h3 className="mt-5 font-bold text-slate-800">Matched Skills</h3>
            <p className="mt-2 text-slate-700">
              {result.matchedSkills.join(", ")}
            </p>

            <h3 className="mt-5 font-bold text-slate-800">
              Skills to Improve
            </h3>
            <p className="mt-2 text-slate-700">
              {result.missingSkills.join(", ")}
            </p>

            <h3 className="mt-5 font-bold text-slate-800">Suggestion</h3>
            <p className="mt-2 text-slate-700">{result.suggestion}</p>
          </section>
        )}
      </div>
    </main>
  );
}