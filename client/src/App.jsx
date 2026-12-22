import { useState, useEffect } from "react";
import {
  RadialBarChart,
  RadialBar,
  PolarAngleAxis,
  RadarChart,
  PolarGrid,
  Radar,
  LineChart,
  Line,
  CartesianGrid,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import "./App.css";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const MAX = { keywords: 40, sections: 20, length: 15, verbs: 15, contact: 10 };
const LABELS = {
  keywords: "Keywords",
  sections: "Sections",
  length: "Length",
  verbs: "Action verbs",
  contact: "Contact",
};

const scoreColor = (s) => (s >= 75 ? "#22c55e" : s >= 50 ? "#f59e0b" : "#ef4444");
const scoreLabel = (s) =>
  s >= 75 ? "Excellent" : s >= 50 ? "Good, can improve" : "Needs work";

const Chips = ({ items, color }) =>
  items && items.length ? (
    items.map((s) => (
      <span key={s} className={`chip ${color}`}>
        {s}
      </span>
    ))
  ) : (
    <span className="muted">None</span>
  );

function App() {
  const [tab, setTab] = useState("analyze");
  const [dark, setDark] = useState(false);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [jd, setJd] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const muted = dark ? "#9aa3c0" : "#6b7280";
  const grid = dark ? "#2a3050" : "#e6e8f0";
  const tipStyle = {
    background: dark ? "#1a1f33" : "#ffffff",
    border: `1px solid ${grid}`,
    borderRadius: 8,
    color: dark ? "#e8eaf6" : "#1f2437",
  };

  const loadHistory = async () => {
    try {
      const res = await fetch(`${API}/api/history`);
      setHistory(await res.json());
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleUpload = async () => {
    if (!file) return setError("Please choose a resume file first.");
    setError("");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("jobDescription", jd);

      const res = await fetch(`${API}/api/upload`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");

      setResult(data);
      loadHistory();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this analysis?")) return;
    try {
      await fetch(`${API}/api/history/${id}`, { method: "DELETE" });
      loadHistory();
    } catch (err) {
      console.log(err);
    }
  };

  // Stats
  const total = history.length;
  const avg = total
    ? Math.round(history.reduce((a, h) => a + h.atsScore, 0) / total)
    : 0;
  const best = total ? Math.max(...history.map((h) => h.atsScore)) : 0;
  const lastMatch = total ? history[0].matchPercent : 0;

  // Chart data
  const breakdownData = result
    ? Object.keys(MAX).map((k) => ({
        name: LABELS[k],
        percent: Math.round((result.ats.breakdown[k] / MAX[k]) * 100),
      }))
    : [];

  const trend = [...history].reverse().map((h, i) => ({
    name: `#${i + 1}`,
    ats: h.atsScore,
    match: h.matchPercent,
  }));

  const missCount = {};
  history.forEach((h) =>
    (h.missing || []).forEach((s) => {
      missCount[s] = (missCount[s] || 0) + 1;
    })
  );
  const topMissing = Object.entries(missCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  const titles = {
    analyze: ["Analyze Resume", "Upload a resume and compare it with a job"],
    history: ["History", "All your previous analyses"],
    insights: ["Insights", "Trends across your analyses"],
  };

  return (
    <div className={`dash ${dark ? "dark" : ""}`}>
      <aside className="sidebar">
        <div className="logo">📄 ResumeAI</div>
        <button
          className={`nav-btn ${tab === "analyze" ? "active" : ""}`}
          onClick={() => setTab("analyze")}
        >
          🔍 Analyze
        </button>
        <button
          className={`nav-btn ${tab === "history" ? "active" : ""}`}
          onClick={() => setTab("history")}
        >
          🕘 History
        </button>
        <button
          className={`nav-btn ${tab === "insights" ? "active" : ""}`}
          onClick={() => setTab("insights")}
        >
          📈 Insights
        </button>
        <button className="theme-btn" onClick={() => setDark(!dark)}>
          {dark ? "☀️ Light mode" : "🌙 Dark mode"}
        </button>
      </aside>

      <main className="main">
        <div className="topbar">
          <h1>{titles[tab][0]}</h1>
          <p>{titles[tab][1]}</p>
        </div>

        <div className="stats">
          <div className="stat">
            <div className="stat-icon">📊</div>
            <div>
              <small>Total analyses</small>
              <strong>{total}</strong>
            </div>
          </div>
          <div className="stat">
            <div className="stat-icon">⭐</div>
            <div>
              <small>Average ATS</small>
              <strong>{avg}</strong>
            </div>
          </div>
          <div className="stat">
            <div className="stat-icon">🏆</div>
            <div>
              <small>Best ATS</small>
              <strong>{best}</strong>
            </div>
          </div>
          <div className="stat">
            <div className="stat-icon">🎯</div>
            <div>
              <small>Last job match</small>
              <strong>{lastMatch}%</strong>
            </div>
          </div>
        </div>

        {tab === "analyze" && (
          <>
            <div className="panel">
              <h2>Upload resume</h2>
              <label
                className={`drop ${dragging ? "over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
                }}
              >
                <input
                  type="file"
                  accept=".pdf,.docx"
                  hidden
                  onChange={(e) => setFile(e.target.files[0])}
                />
                {file
                  ? `📄 ${file.name}`
                  : "Drag and drop your resume here, or click to browse (PDF or DOCX)"}
              </label>
              <textarea
                rows={5}
                placeholder="Paste the job description here"
                value={jd}
                onChange={(e) => setJd(e.target.value)}
              />
              <button className="btn" onClick={handleUpload} disabled={loading}>
                {loading ? "Analyzing..." : "Analyze resume"}
              </button>
              {error && <p className="error">{error}</p>}
            </div>

            {result && (
              <>
                <div className="cols">
                  <div className="panel">
                    <h2>ATS score</h2>
                    <div className="gauge">
                      <ResponsiveContainer width="100%" height={230}>
                        <RadialBarChart
                          innerRadius="70%"
                          outerRadius="100%"
                          data={[{ value: result.ats.total }]}
                          startAngle={90}
                          endAngle={-270}
                        >
                          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                          <RadialBar
                            dataKey="value"
                            cornerRadius={10}
                            fill={scoreColor(result.ats.total)}
                            background
                          />
                        </RadialBarChart>
                      </ResponsiveContainer>
                      <div className="gauge-center">
                        <strong>{result.ats.total}</strong>
                        <span>out of 100</span>
                      </div>
                    </div>
                    <div
                      className="verdict"
                      style={{ color: scoreColor(result.ats.total) }}
                    >
                      {scoreLabel(result.ats.total)}
                    </div>
                  </div>

                  <div className="panel">
                    <h2>Score breakdown</h2>
                    <ResponsiveContainer width="100%" height={260}>
                      <RadarChart data={breakdownData} outerRadius="75%">
                        <PolarGrid stroke={grid} />
                        <PolarAngleAxis
                          dataKey="name"
                          tick={{ fill: muted, fontSize: 12 }}
                        />
                        <Radar
                          name="Score %"
                          dataKey="percent"
                          stroke="#6366f1"
                          fill="#6366f1"
                          fillOpacity={0.45}
                        />
                        <Tooltip contentStyle={tipStyle} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="cols">
                  <div className="panel">
                    <h2>Job match: {result.matchPercent}%</h2>
                    <p className="muted">Matched skills</p>
                    <Chips items={result.matched} color="green" />
                    <p className="muted">Missing skills</p>
                    <Chips items={result.missing} color="red" />
                  </div>

                  <div className="panel">
                    <h2>AI tips</h2>
                    {(result.tips || []).length === 0 ? (
                      <p className="muted">No tips available.</p>
                    ) : (
                      <ul className="tips">
                        {result.tips.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="panel">
                  <h2>Candidate details</h2>
                  <p>Email: {result.email || "Not found"}</p>
                  <p>Phone: {result.phone || "Not found"}</p>
                  <p className="muted">Skills found in resume</p>
                  <Chips items={result.resumeSkills} color="blue" />
                  <p className="muted">Sections found</p>
                  <Chips items={result.sections} color="yellow" />
                </div>
              </>
            )}
          </>
        )}

        {tab === "history" && (
          <div className="panel">
            <h2>Previous analyses</h2>
            {history.length === 0 ? (
              <p className="muted">No analyses yet.</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>File</th>
                      <th>ATS</th>
                      <th>Match</th>
                      <th>Date</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((h) => (
                      <tr key={h._id}>
                        <td>{h.fileName}</td>
                        <td>
                          <span
                            className="badge"
                            style={{ background: scoreColor(h.atsScore) }}
                          >
                            {h.atsScore}/100
                          </span>
                        </td>
                        <td>{h.matchPercent}%</td>
                        <td>{new Date(h.createdAt).toLocaleString()}</td>
                        <td>
                          <button className="del" onClick={() => handleDelete(h._id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === "insights" && (
          <>
            <div className="panel">
              <h2>ATS score and job match over time</h2>
              {trend.length < 2 ? (
                <p className="muted">Analyze at least 2 resumes to see the trend.</p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={trend}>
                    <CartesianGrid stroke={grid} strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fill: muted }} />
                    <YAxis domain={[0, 100]} tick={{ fill: muted }} />
                    <Tooltip contentStyle={tipStyle} />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="ats"
                      name="ATS score"
                      stroke="#6366f1"
                      strokeWidth={3}
                    />
                    <Line
                      type="monotone"
                      dataKey="match"
                      name="Job match %"
                      stroke="#22c55e"
                      strokeWidth={3}
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="panel">
              <h2>Most frequently missing skills</h2>
              {topMissing.length === 0 ? (
                <p className="muted">No missing skills recorded yet.</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart
                    data={topMissing}
                    layout="vertical"
                    margin={{ left: 10, right: 20 }}
                  >
                    <XAxis type="number" allowDecimals={false} tick={{ fill: muted }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={90}
                      tick={{ fill: muted }}
                    />
                    <Tooltip contentStyle={tipStyle} />
                    <Bar
                      dataKey="count"
                      name="Times missing"
                      fill="#ef4444"
                      radius={[0, 6, 6, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;