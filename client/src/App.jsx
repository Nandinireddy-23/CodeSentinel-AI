
import { useState } from "react";
import "./App.css";
import Login from "./Login";
import { useAuth } from "./context/AuthContext";
import { logoutUser } from "./services/authService";

const API_URL = "https://code-sentinel-ai-i1xf.vercel.app";

const navigation = [
  { icon: "⌂", label: "Overview" },
  { icon: "⌘", label: "Code Analyzer" },
  { icon: "⚠", label: "Error Detection" },
  { icon: "◎", label: "Root Cause Analysis" },
  { icon: "✧", label: "AI Debugger" },
  { icon: "✓", label: "Fix Verification" },
  { icon: "◷", label: "Error History" },
  { icon: "▥", label: "Analytics" },
];

const issues = [
  {
    id: "ERR-2048",
    title: "Undefined variable reference",
    file: "src/auth/login.js",
    severity: "Critical",
    status: "Unresolved",
    time: "12 min ago",
  },
  {
    id: "ERR-2047",
    title: "API request timeout",
    file: "src/services/api.js",
    severity: "High",
    status: "Investigating",
    time: "38 min ago",
  },
  {
    id: "ERR-2046",
    title: "Missing dependency warning",
    file: "src/components/Header.jsx",
    severity: "Medium",
    status: "Resolved",
    time: "1 hour ago",
  },
];

function App() {
  const { currentUser, loading } = useAuth();

  const [activePage, setActivePage] = useState("Overview");
  const [search, setSearch] = useState("");
  const [code, setCode] = useState("");
  const [analysisMessage, setAnalysisMessage] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);

  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyMessage, setHistoryMessage] = useState("");
  const [expandedAnalysis, setExpandedAnalysis] = useState(null);


  const [selectedFixRecord, setSelectedFixRecord] = useState("");
  const [fixOriginalCode, setFixOriginalCode] = useState("");
  const [fixSuggestedCode, setFixSuggestedCode] = useState("");
  const [fixRecommendation, setFixRecommendation] = useState("");
  const [fixPreview, setFixPreview] = useState(null);
  const [fixDecision, setFixDecision] = useState(null);
  const [fixVerification, setFixVerification] = useState(null);
  const [fixMessage, setFixMessage] = useState("");
  const [fixLoading, setFixLoading] = useState(false);


  if (loading) {
    return <div>Loading CodeSentinel AI...</div>;
  }

  if (!currentUser) {
    return <Login />;
  }

  const loadHistory = async () => {
    setHistoryLoading(true);
    setHistoryMessage("");

    try {
      const token = await currentUser.getIdToken(true);

      const response = await fetch(`${API_URL}/api/history`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || result.success === false) {
        throw new Error(result.message || "Unable to load history.");
      }

      setHistory(result.history || []);

      if (!result.history || result.history.length === 0) {
        setHistoryMessage("No analysis history found yet.");
      }
    } catch (error) {
      console.error("History loading error:", error);
      setHistoryMessage(
        error.message || "Unable to load analysis history."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!code.trim()) {
      setAnalysisMessage("Please enter some code before starting analysis.");
      setAnalysisResult(null);
      return;
    }

    setAnalysisMessage("Analyzing your code...");
    setAnalysisResult(null);

    try {
      const token = await currentUser.getIdToken(true);

      const response = await fetch(`${API_URL}/api/analyze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code,
          language: "javascript",
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Analysis failed.");
      }

      setAnalysisResult(result.analysis);

      const historyResponse = await fetch(`${API_URL}/api/history`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          code,
          language: "javascript",
          analysis: result.analysis,
        }),
      });

      const historyData = await historyResponse.json();

      if (!historyResponse.ok || !historyData.success) {
        throw new Error(
          historyData.message || "Analysis completed, but saving failed."
        );
      }

      setAnalysisMessage(
        result.analysis?.syntax?.hasError
          ? "Analysis completed with syntax errors. Your report has been saved."
          : "Analysis completed successfully! Your report has been saved."
      );

      await loadHistory();
    } catch (error) {
      console.error("Analysis error:", error);

      setAnalysisMessage(
        error.message || "Unable to complete code analysis."
      );
    }
  };


  
const handleSelectFixRecord = (recordId) => {
  const record = history.find((item) => item.id === recordId);

  if (!record) {
    setFixMessage("Selected analysis record could not be found.");
    return;
  }

  console.log("Selected Fix Record:", record);

  setSelectedFixRecord(recordId);

  setFixOriginalCode(
    typeof record.code === "string" ? record.code : ""
  );

  // Never present the original code as an automatically generated fix.
  setFixSuggestedCode("");

  const recommendations =
    record.analysis?.fixRecommendations || [];

  setFixRecommendation(
    recommendations
      .map((item) =>
        typeof item === "string"
          ? item
          : `${item.recommendation || item.message || ""} ${
              item.suggestedFix || ""
            }`
      )
      .join("\n\n")
  );

  setFixPreview(null);
  setFixDecision(null);
  setFixVerification(null);

  setFixMessage(
    "Review the recommendations and enter your corrected code before generating a preview."
  );
};



const handleGenerateFix = async () => {
  if (!fixOriginalCode.trim()) {
    setFixMessage("Please select an analysis record first.");
    return;
  }

  setFixLoading(true);
  setFixMessage("");
  setFixPreview(null);
  setFixDecision(null);
  setFixVerification(null);
  setFixSuggestedCode("");

  try {
    const token = await currentUser.getIdToken(true);

    const response = await fetch(`${API_URL}/api/fixes/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        originalCode: fixOriginalCode,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to generate a proposed fix.");
    }

    setFixSuggestedCode(result.suggestedCode || "");

    const unresolvedMessage =
      result.unresolvedIssues?.length > 0
        ? ` Manual review required: ${result.unresolvedIssues.join(" ")}`
        : "";

    setFixMessage(
      (result.message || "Proposed fix generated.") + unresolvedMessage
    );
  } catch (error) {
    setFixMessage(error.message || "Fix generation failed.");
  } finally {
    setFixLoading(false);
  }
};

  const handleFixPreview = async () => {
    if (!fixOriginalCode.trim() || !fixSuggestedCode.trim()) {
      setFixMessage("Please provide both original and proposed code.");
      return;
    }

    setFixLoading(true);
    setFixMessage("");
    setFixPreview(null);
    setFixDecision(null);
    setFixVerification(null);

    try {
      const token = await currentUser.getIdToken(true);

      const response = await fetch(`${API_URL}/api/fixes/preview`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originalCode: fixOriginalCode,
          suggestedCode: fixSuggestedCode,
          recommendation: fixRecommendation,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Unable to generate fix preview.");
      }

      setFixPreview(result);
      setFixMessage("Fix preview generated. Review the proposed changes.");
    } catch (error) {
      setFixMessage(error.message || "Fix preview failed.");
    } finally {
      setFixLoading(false);
    }
  };
  
  
const handleFixDecision = async (action) => {
  if (!fixPreview || !fixPreview.changesAvailable) {
    setFixMessage("Generate a valid preview with actual code changes first.");
    return;
  }

  if (
    !fixOriginalCode.trim() ||
    !fixSuggestedCode.trim() ||
    fixOriginalCode === fixSuggestedCode
  ) {
    setFixMessage("Cannot approve or reject an unchanged or empty proposal.");
    return;
  }

  setFixLoading(true);
  setFixMessage("");
  setFixVerification(null);

  try {
    const token = await currentUser.getIdToken(true);

    const response = await fetch(`${API_URL}/api/fixes/decision`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action,
        originalCode: fixOriginalCode,
        suggestedCode: fixSuggestedCode,
      }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Unable to process your decision.");
    }

    setFixDecision(result);
    setFixMessage(result.message);
  } catch (error) {
    setFixMessage(error.message || "Decision could not be processed.");
  } finally {
    setFixLoading(false);
  }
};


  const handleVerifyFix = async () => {
    if (!fixDecision?.approved) {
      setFixMessage("Please approve the proposed fix before verification.");
      return;
    }

    setFixLoading(true);
    setFixMessage("");
    setFixVerification(null);

    try {
      const token = await currentUser.getIdToken(true);

      const response = await fetch(`${API_URL}/api/fixes/verify`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originalCode: fixOriginalCode,
          fixedCode: fixSuggestedCode,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Code verification failed.");
      }

      setFixVerification(result);
      setFixMessage(result.message || "Verification completed.");
    } catch (error) {
      setFixMessage(error.message || "Unable to verify the proposed fix.");
    } finally {
      setFixLoading(false);
    }
  };




  const filteredIssues = issues.filter((issue) =>
    `${issue.id} ${issue.title} ${issue.file}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );


  const analyticsStats = history.reduce(
    (stats, record) => {
      const classification = record.analysis?.classification || {};
      const summary = classification.summary || {};
      const errors = classification.errors || [];

      stats.totalAnalyses += 1;
      stats.totalErrors += classification.totalErrors || 0;
      stats.high += summary.high || 0;
      stats.medium += summary.medium || 0;
      stats.low += summary.low || 0;

      errors.forEach((error) => {
        const category = error.category || "Other";
        stats.categories[category] =
          (stats.categories[category] || 0) + 1;
      });

      return stats;
    },
    {
      totalAnalyses: 0,
      totalErrors: 0,
      high: 0,
      medium: 0,
      low: 0,
      categories: {},
    }
  );

  const categoryStats = Object.entries(analyticsStats.categories);


  const openPage = (page) => {
    setActivePage(page);
    setExpandedAnalysis(null);

    if ([
      "Error History",
  
      "Error Detection",
  
      "Root Cause Analysis",
  
      "AI Debugger",
  
      "Fix Verification",
  
      "Analytics",
    ].includes(page)

  ) {
  loadHistory();
}
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-symbol">
            <span>⌘</span>
          </div>

          <div>
            <h2>
              CodeSentinel<span> AI</span>
            </h2>
            <p>INTELLIGENT DEBUGGING</p>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => (
            <button
              key={item.label}
              className={`nav-item ${
                activePage === item.label ? "active" : ""
              }`}
              onClick={() => openPage(item.label)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span>{item.label}</span>

              {item.label === "Error Detection" && (
                <span className="nav-count">
                  {history.reduce(
                    (total, record) =>
                      total +
                      (record.analysis?.classification?.errors?.length || 0),
                    0
                  )}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot"></span>
            <div>
              <strong>System operational</strong>
              <small>All services running</small>
            </div>
          </div>

          <button
            className={`nav-item ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("Settings")}
          >
            <span className="nav-icon">⚙</span>
            Settings
          </button>

          <div className="profile">
            <div className="avatar">CS</div>

            <div className="profile-info">
              <strong>
                {currentUser.email?.split("@")[0] || "Developer"}
              </strong>
              <small>{currentUser.email}</small>
            </div>

            <button
              className="profile-menu"
              onClick={async () => {
                try {
                  await logoutUser();
                } catch (error) {
                  console.error("Logout failed:", error);
                }
              }}
              title="Logout"
            >
              ↪
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activePage}</strong>
          </div>

          <div className="topbar-actions">
            <div className="environment">
              <span className="status-dot"></span>
              Development
            </div>

            <button className="icon-button" aria-label="Notifications">
              ♧
              <span className="notification-dot"></span>
            </button>

            <div className="top-avatar">CS</div>
          </div>
        </header>

        {activePage === "Overview" ? (
          <div className="dashboard">
            <section className="welcome-section">
              <div>
                <div className="eyebrow">
                  <span className="eyebrow-line"></span>
                  AI-POWERED CODE INTELLIGENCE
                </div>

                <h1>
                  Debug smarter.
                  <br />
                  Build <span>better software.</span>
                </h1>

                <p>
                  Your intelligent debugging workspace. Detect issues,
                  understand root causes, and move towards reliable fixes.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Code Analyzer")}
                >
                  <span>✧</span> Analyze your code <span>→</span>
                </button>
              </div>

              <div className="hero-visual">
                <div className="orbit orbit-one"></div>
                <div className="orbit orbit-two"></div>
                <div className="core-glow"></div>

                <div className="core">
                  <span>⌘</span>
                  <small>AI</small>
                </div>

                <div className="floating-code code-one">{"{ }"}</div>
                <div className="floating-code code-two">{"</>"}</div>
                <div className="floating-code code-three">✧</div>

                <div className="visual-label">INTELLIGENCE CORE</div>
              </div>
            </section>

            <section className="metrics-grid">
              <MetricCard
                label="Total errors detected"
                value="248"
                change="+12 this week"
                icon="⌘"
                tone="cyan"
              />

              <MetricCard
                label="Critical issues"
                value="08"
                change="Requires attention"
                icon="⚠"
                tone="red"
              />

              <MetricCard
                label="Issues resolved"
                value="186"
                change="75% resolution rate"
                icon="✓"
                tone="green"
              />

              <MetricCard
                label="Analysis sessions"
                value="64"
                change="Across your workspace"
                icon="✧"
                tone="violet"
              />
            </section>

            <section className="content-grid">
              <div className="panel issues-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">MONITORING</span>
                    <h2>Recent issues</h2>
                    <p>Track and investigate detected problems.</p>
                  </div>

                  <button
                    className="text-button"
                    onClick={() => openPage("Error History")}
                  >
                    View all →
                  </button>
                </div>

                <div className="issue-toolbar">
                  <span>RECENT ACTIVITY</span>

                  <input
                    type="search"
                    placeholder="Search issues..."
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search issues"
                  />
                </div>

                <div className="issue-list">
                  {filteredIssues.map((issue) => (
                    <div className="issue-row" key={issue.id}>
                      <div
                        className={`severity-icon ${issue.severity.toLowerCase()}`}
                      >
                        !
                      </div>

                      <div className="issue-details">
                        <strong>{issue.title}</strong>
                        <small>
                          {issue.id} <span>·</span> {issue.file}
                        </small>
                      </div>

                      <div className="issue-meta">
                        <span
                          className={`severity-label ${issue.severity.toLowerCase()}`}
                        >
                          {issue.severity}
                        </span>
                        <small>{issue.time}</small>
                      </div>
                    </div>
                  ))}

                  {filteredIssues.length === 0 && (
                    <div className="empty-state">
                      No matching issues found.
                    </div>
                  )}
                </div>

                <div className="demo-note">
                  Illustrative demo data — live monitoring is not connected yet.
                </div>
              </div>

              <div className="panel activity-panel">
                <div className="panel-heading">
                  <div>
                    <span className="section-kicker">WORKSPACE HEALTH</span>
                    <h2>System overview</h2>
                    <p>Development environment status.</p>
                  </div>
                </div>

                <div className="health-score">
                  <div className="health-ring">
                    <div>
                      <strong>94</strong>
                      <small>/100</small>
                    </div>
                  </div>

                  <div>
                    <strong>Healthy</strong>
                    <p>Demo workspace score</p>
                  </div>
                </div>

                <div className="health-divider"></div>

                <HealthRow label="Error monitoring" status="Demo mode" />
                <HealthRow label="AI analysis" status="Rule-based analysis" />
                <HealthRow label="Fix verification" status="In development" />

                <button
                  className="secondary-button"
                  onClick={() => setActivePage("Analytics")}
                >
                  Explore analytics →
                </button>
              </div>
            </section>

            <section className="quick-analysis panel">
              <div>
                <span className="section-kicker">START BUILDING</span>
                <h2>Find the problem before it finds you.</h2>
                <p>
                  Submit a code snippet and prepare it for intelligent
                  debugging.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage("Code Analyzer")}
              >
                Open code analyzer →
              </button>
            </section>
          </div>
        ) : activePage === "Code Analyzer" ? (
          <div className="page-content">
            <div className="page-heading">
              <span className="section-kicker">CODE INTELLIGENCE</span>
              <h1>Code Analyzer</h1>
              <p>
                Submit a code snippet to prepare it for code analysis.
              </p>
            </div>

            <div className="panel analyzer-panel">
              <div className="panel-heading">
                <div>
                  <h2>Source code input</h2>
                  <p>Paste your JavaScript source code.</p>
                </div>

                <span className="editor-language">SOURCE EDITOR</span>
              </div>

              <textarea
                className="code-input"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setAnalysisMessage("");
                }}
                placeholder={
                  "// Paste your code here...\n\nfunction example() {\n  // Your code\n}"
                }
                spellCheck="false"
              />

              <div className="analyzer-footer">
                <span>{code.length} characters</span>

                <button
                  className="primary-button"
                  onClick={handleAnalyze}
                  disabled={analysisMessage === "Analyzing your code..."}
                >
                  ✧ Analyze Code
                </button>
              </div>

              {analysisMessage && (
                <div className="analysis-message">
                  {analysisMessage}
                </div>
              )}

              {analysisResult && (
                <div className="analysis-results">
                  <h2>Analysis Results</h2>

                  <section>
                    <h3>1. Syntax Analysis</h3>
                    <p>
                      {analysisResult.syntax?.hasError
                        ? `Syntax Error: ${analysisResult.syntax.message}`
                        : "No JavaScript syntax errors detected."}
                    </p>
                  </section>

                  <section>
                    <h3>2. Variable Analysis</h3>
                    <pre>
                      {JSON.stringify(analysisResult.variables, null, 2)}
                    </pre>
                  </section>

                  <section>
                    <h3>3. Error Classification</h3>
                    <pre>
                      {JSON.stringify(analysisResult.classification, null, 2)}
                    </pre>
                  </section>

                  <section>
                    <h3>4. Error Explanations</h3>
                    <pre>
                      {JSON.stringify(
                        analysisResult.explanations || [],
                        null,
                        2
                      )}
                    </pre>
                  </section>

                  <section>
                    <h3>5. Root Cause Analysis</h3>
                    <pre>
                      {JSON.stringify(
                        analysisResult.rootCauses || [],
                        null,
                        2
                      )}
                    </pre>
                  </section>

                  <section>
                    <h3>6. Debugging Plans</h3>
                    <pre>
                      {JSON.stringify(
                        analysisResult.debuggingPlans || [],
                        null,
                        2
                      )}
                    </pre>
                  </section>

                  <section>
                    <h3>7. Fix Recommendations</h3>
                    <pre>
                      {JSON.stringify(
                        analysisResult.fixRecommendations || [],
                        null,
                        2
                      )}
                    </pre>
                  </section>
                </div>
              )}
            </div>
          </div>
        ) : activePage === "Error Detection" ? (
          <AnalysisRecords
            title="Error Detection"
            kicker="ERROR INTELLIGENCE"
            description="Inspect syntax, variable analysis, severity classification and detected issues for each code analysis."
            history={history}
            historyLoading={historyLoading}
            historyMessage={historyMessage}
            loadHistory={loadHistory}
            expandedAnalysis={expandedAnalysis}
            setExpandedAnalysis={setExpandedAnalysis}
            mode="errors"
          />
        ) : activePage === "Root Cause Analysis" ? (
          <AnalysisRecords
            title="Root Cause Analysis"
            kicker="INTELLIGENT DIAGNOSTICS"
            description="Review probable causes and supporting diagnostic information for each code analysis."
            history={history}
            historyLoading={historyLoading}
            historyMessage={historyMessage}
            loadHistory={loadHistory}
            expandedAnalysis={expandedAnalysis}
            setExpandedAnalysis={setExpandedAnalysis}
            mode="root"
          />
        
) : activePage === "AI Debugger" ? (
  <AnalysisRecords
    title="AI Debugger"
    kicker="INTELLIGENT DEBUGGING"
    description="Review debugging plans, recommended investigation steps and developer verification checklists."
    history={history}
    historyLoading={historyLoading}
    historyMessage={historyMessage}
    loadHistory={loadHistory}
    expandedAnalysis={expandedAnalysis}
    setExpandedAnalysis={setExpandedAnalysis}
    mode="debug"
  />
) : activePage === "Fix Verification" ? (
  <div className="page-content">
    <h1>Fix Verification</h1>
    <p>
      Review saved analysis, prepare a proposed correction, approve or reject
      it, and verify the corrected JavaScript code.
    </p>

    <div className="analysis-card">
      <h2>Select Saved Analysis</h2>

      {historyLoading ? (
        <p>Loading saved analyses...</p>
      ) : history.length === 0 ? (
        <p>No saved analyses found. Analyze some code first.</p>
      ) : (
        <select
          value={selectedFixRecord}
          onChange={(event) => handleSelectFixRecord(event.target.value)}
        >
          <option value="">Choose an analysis</option>
          {history.map((record, index) => (
            <option key={record.id} value={record.id}>
              Analysis #{history.length - index} — {record.language || "JavaScript"}
            </option>
          ))}
        </select>
      )}
    </div>

    {selectedFixRecord && (
      <>
        <div className="analysis-card">
          <h2>Original Code</h2>
          <textarea
            value={fixOriginalCode}
            readOnly
            rows={8}
          />
        </div>

        <div className="analysis-card">
          <h2>Fix Recommendations</h2>
          <p>{fixRecommendation || "No recommendations available for this analysis."}</p>
        </div>

        <div className="analysis-card">
          <h2>Proposed Corrected Code</h2>
          <textarea
            value={fixSuggestedCode}
            onChange={(event) => setFixSuggestedCode(event.target.value)}
            rows={12}
            placeholder="Edit the proposed corrected code here..."
          />

          
          <button
            onClick={handleGenerateFix}
            disabled={fixLoading || !fixOriginalCode.trim()}
          >
            {fixLoading ? "Generating Fix..." : "Generate Suggested Fix"}
          </button>

          <button
            onClick={handleFixPreview}
            disabled={fixLoading || !fixSuggestedCode.trim()}
          >
            {fixLoading ? "Generating Preview..." : "Preview Proposed Fix"}
          </button>

        </div>

        {fixPreview && (
          <div className="analysis-card">
            <h2>Fix Preview</h2>
            <p>{fixPreview.status}</p>
            <p>
              Changes available: {fixPreview.changesAvailable ? "Yes" : "No"}
            </p>

            <h3>Proposed Code</h3>
            <pre>{fixPreview.suggestedCode}</pre>

            {!fixDecision && (
              <div>
                <button
                  onClick={() => handleFixDecision("approve")}
                  disabled={fixLoading}
                >
                  Approve Fix
                </button>

                <button
                  onClick={() => handleFixDecision("reject")}
                  disabled={fixLoading}
                >
                  Reject Fix
                </button>
              </div>
            )}
          </div>
        )}

        {fixDecision?.approved && (
          <div className="analysis-card">
            <h2>Fix Approved</h2>
            <p>{fixDecision.message}</p>

            <button
              onClick={handleVerifyFix}
              disabled={fixLoading}
            >
              {fixLoading ? "Verifying..." : "Verify Corrected Code"}
            </button>
          </div>
        )}

        {fixDecision?.rejected && (
          <div className="analysis-card">
            <h2>Fix Rejected</h2>
            <p>{fixDecision.message}</p>
          </div>
        )}

        
  {fixVerification && (
    <div className="analysis-card">
      <h2>Verification Report</h2>

      <h3>
        {fixVerification.verified
          ? "✓ Verification Passed"
          : "✗ Verification Failed"}
      </h3>

      <p>
        Syntax Valid: {fixVerification.syntaxValid ? "Yes" : "No"}
      </p>

      <p>{fixVerification.message}</p>

      <h3>Original Code</h3>
      <pre>{fixVerification.originalCode}</pre>

      <h3>Corrected Code</h3>
      <pre>{fixVerification.fixedCode}</pre>

      <p>Status: {fixVerification.status}</p>
    </div>
  )}


        {fixMessage && <p>{fixMessage}</p>}
      </>
    )}
  </div>

        ) : activePage === "Error History" ? (
          <div className="page-content">
            <div className="page-heading">
              <span className="section-kicker">ANALYSIS RECORDS</span>
              <h1>Error History</h1>
              <p>
                Review and expand your previously saved code analysis sessions.
              </p>
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h2>Saved analyses</h2>
                  <p>{history.length} analysis records found.</p>
                </div>

                <button
                  className="secondary-button"
                  onClick={loadHistory}
                  disabled={historyLoading}
                >
                  {historyLoading ? "Refreshing..." : "↻ Refresh"}
                </button>
              </div>

              {historyLoading ? (
                <div className="empty-state">
                  Loading your analysis history...
                </div>
              ) : history.length === 0 ? (
                <div className="empty-state">
                  {historyMessage || "No saved analyses yet."}
                </div>
              ) : (
                <div className="analysis-history-list">
                  {history.map((record, index) => {
                    const isExpanded =
                      expandedAnalysis === `history-${record.id}`;

                    const analysis = record.analysis || {};

                    return (
                      <div className="panel analysis-record" key={record.id}>
                        <div className="panel-heading">
                          <div>
                            <h2>
                              Analysis #{history.length - index} ·{" "}
                              {record.language || "JavaScript"}
                            </h2>

                            <p>
                              {analysis.classification?.totalErrors ?? 0}
                              {" "}classified issues · ID: {record.id}
                            </p>

                            <small>
                              {record.createdAt
                                ? new Date(record.createdAt).toLocaleString()
                                : "Date unavailable"}
                            </small>
                          </div>

                          <div className="issue-meta">
                            <span className="severity-label">Saved</span>

                            <button
                              className="secondary-button"
                              onClick={() =>
                                setExpandedAnalysis(
                                  isExpanded
                                    ? null
                                    : `history-${record.id}`
                                )
                              }
                            >
                              {isExpanded ? "Hide Details ↑" : "View Details ↓"}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="analysis-results">
                            <h3>Submitted Code</h3>
                            <pre>{record.code || "Code unavailable."}</pre>

                            <h3>1. Syntax Analysis</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.syntax || {},
                                null,
                                2
                              )}
                            </pre>

                            <h3>2. Variable Analysis</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.variables || {},
                                null,
                                2
                              )}
                            </pre>

                            <h3>3. Error Classification</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.classification || {},
                                null,
                                2
                              )}
                            </pre>

                            <h3>4. Error Explanations</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.explanations || [],
                                null,
                                2
                              )}
                            </pre>

                            <h3>5. Root Cause Analysis</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.rootCauses || [],
                                null,
                                2
                              )}
                            </pre>

                            <h3>6. Debugging Plans</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.debuggingPlans || [],
                                null,
                                2
                              )}
                            </pre>

                            <h3>7. Fix Recommendations</h3>
                            <pre>
                              {JSON.stringify(
                                analysis.fixRecommendations || [],
                                null,
                                2
                              )}
                            </pre>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        
) : activePage === "Analytics" ? (
  <div className="page-content">
    <div className="page-heading">
      <span className="section-kicker">PROJECT INSIGHTS</span>
      <h1>Analytics Dashboard</h1>
      <p>
        Monitor code analysis activity, detected issues and error severity.
      </p>
    </div>

    <div className="panel">
      <h2>Analysis Overview</h2>

      <div className="metrics-grid">
        <div className="metric-card">
          <span>Total Analyses</span>
          <h2>{analyticsStats.totalAnalyses}</h2>
        </div>

        <div className="metric-card">
          <span>Total Issues</span>
          <h2>{analyticsStats.totalErrors}</h2>
        </div>

        <div className="metric-card">
          <span>High Severity</span>
          <h2>{analyticsStats.high}</h2>
        </div>

        <div className="metric-card">
          <span>Medium Severity</span>
          <h2>{analyticsStats.medium}</h2>
        </div>

        <div className="metric-card">
          <span>Low Severity</span>
          <h2>{analyticsStats.low}</h2>
        </div>
      </div>
    </div>

    <div className="panel">
      <h2>Severity Distribution</h2>

      {[
        { label: "High", count: analyticsStats.high },
        { label: "Medium", count: analyticsStats.medium },
        { label: "Low", count: analyticsStats.low },
      ].map((item) => (
        <div key={item.label} className="health-row">
          <span>{item.label}</span>
          <strong>{item.count}</strong>
        </div>
      ))}
    </div>

    <div className="panel">
      <h2>Error Category Distribution</h2>

      {categoryStats.length === 0 ? (
        <div className="empty-state">
          No classified issues found yet.
        </div>
      ) : (
        categoryStats.map(([category, count]) => (
          <div key={category} className="health-row">
            <span>{category}</span>
            <strong>{count}</strong>
          </div>
        ))
      )}
    </div>

    <div className="panel">
      <h2>Recent Analysis Activity</h2>

      {history.length === 0 ? (
        <div className="empty-state">
          No analysis history available.
        </div>
      ) : (
        history.slice(0, 5).map((record, index) => (
          <div className="health-row" key={record.id}>
            <span>
              Analysis #{history.length - index}
              {" · "}
              {record.language || "JavaScript"}
            </span>
            <strong>
              {record.analysis?.classification?.totalErrors || 0} issues
            </strong>
          </div>
        ))
      )}
    </div>
  </div>


        ) : (
          <div className="page-content">
            <div className="page-heading">
              <span className="section-kicker">CODESENTINEL WORKSPACE</span>
              <h1>{activePage}</h1>
              <p>
                This workspace module is planned for the next development
                phase.
              </p>
            </div>

            <div className="panel coming-soon">
              <div className="coming-icon">✧</div>
              <h2>{activePage}</h2>
              <p>
                We're building this module as part of the CodeSentinel AI
                development roadmap.
              </p>

              <button
                className="secondary-button"
                onClick={() => setActivePage("Overview")}
              >
                ← Back to overview
              </button>
            </div>
          </div>
        )}

        <footer className="footer">
          <span>© 2026 CodeSentinel AI</span>
          <span>Detect. Understand. Fix. Verify.</span>
          <span>
            <i className="status-dot"></i> Development environment
          </span>
        </footer>
      </main>
    </div>
  );
}

function AnalysisRecords({
  title,
  kicker,
  description,
  history,
  historyLoading,
  historyMessage,
  loadHistory,
  expandedAnalysis,
  setExpandedAnalysis,
  mode,
}) {
  const getKey = (record) => `${mode}-${record.id}`;

  return (
    <div className="page-content">
      <div className="page-heading">
        <span className="section-kicker">{kicker}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <div className="panel">
        <div className="panel-heading">
          <div>
            <h2>
              {mode === "errors"
                ? "Analysis Records"
                : mode === "root"
                ? "Root Cause Records"
                : "Debugging Reports"}
            </h2>
            <p>{history.length} saved analyses</p>
          </div>

          <button
            className="secondary-button"
            onClick={loadHistory}
            disabled={historyLoading}
          >
            {historyLoading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {historyLoading ? (
          <div className="empty-state">
            Loading your analysis records...
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            {historyMessage ||
              "No saved analyses found. Analyze your code first."}

            <button
              className="secondary-button"
              onClick={() => {
                setExpandedAnalysis(null);
                window.location.hash = "Code Analyzer";
              }}
            >
              Analyze your code
            </button>
          </div>
        ) : (
          <div className="analysis-history-list">
            {history.map((record, index) => {
              const analysis = record.analysis || {};
              const classification = analysis.classification || {};
              const errors = classification.errors || [];
              const summary = classification.summary || {};
              const variables = analysis.variables || {};
              const causes = analysis.rootCauses || [];
              const plans = analysis.debuggingPlans || [];

              const debugGroups = Object.values(
  plans.reduce((groups, plan, index) => {
    const key = [
      plan.category || "Debugging Plan",
      plan.probableCause || "",
      plan.explanation || "",
    ].join("|");

    if (!groups[key]) {
      groups[key] = {
        id: key,
        category: plan.category || "Debugging Plan",
        probableCause: plan.probableCause,
        explanation: plan.explanation,
        debuggingSteps: plan.debuggingSteps || [],
        checks: plan.checks || [],
        status: plan.status,
        issues: [],
      };
    }

    groups[key].issues.push({
      message: plan.errorMessage || "No error message available.",
      originalIndex: index,
    });

    return groups;
  }, {})
);

              const isExpanded = expandedAnalysis === getKey(record);

              const issueCount =
                errors.length +
                (analysis.syntax?.hasError ? 1 : 0) +
                (variables.undefinedCount || 0) +
                (variables.unusedCount || 0) +
                (variables.unusedFunctionCount || 0) +
                (variables.duplicateDeclarationCount || 0) +
                (variables.unreachableCodeCount || 0) +
                (variables.suspiciousPatternCount || 0) +
                (variables.potentialLogicIssueCount || 0);

              return (
                <div className="panel analysis-record" key={record.id}>
                  <div className="panel-heading">
                    <div>
                      <h2>Analysis #{history.length - index}</h2>

                      <p>
                        {record.language || "JavaScript"} ·{" "}
                        {record.createdAt
                          ? new Date(record.createdAt).toLocaleString()
                          : "Date unavailable"}
                      </p>

                      <small>Analysis ID: {record.id}</small>
                    </div>

                    <div className="issue-meta">
                      <span className="severity-label">
                        {mode === "errors"
                          ? `${issueCount} findings`
                          : mode === "root"
                          ? `${causes.length} root causes`
                          : `${plans.length} debugging plans`}
                      </span>

                      <button
                        className="secondary-button"
                        onClick={() =>
                          setExpandedAnalysis(
                            isExpanded ? null : getKey(record)
                          )
                        }
                      >
                        {isExpanded ? "Hide Details ↑" : "View Details ↓"}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="issue-list">
                      <div className="issue-details">
                        <h3>Submitted Code</h3>
                        <pre>
                          {record.code || "Code preview unavailable."}
                        </pre>
                      </div>

                      {mode === "errors" && (
                        <>
                          <h3>1. Syntax Analysis</h3>

                          <div className="empty-state">
                            <strong>
                              {analysis.syntax?.hasError
                                ? "Syntax error detected"
                                : "No syntax errors detected"}
                            </strong>
                            <p>
                              {analysis.syntax?.message ||
                                "Syntax report unavailable."}
                            </p>

                            {analysis.syntax?.location && (
                              <p>
                                Location:{" "}
                                {JSON.stringify(analysis.syntax.location)}
                              </p>
                            )}
                          </div>

                          <h3>2. Variable Analysis</h3>

                          <FindingSummary
                            label="Undefined variables"
                            count={variables.undefinedCount}
                          />

                          {Array.isArray(variables.undefinedVariables) &&
                            variables.undefinedVariables.map((item, i) => (
                              <FindingRow
                                key={`undefined-${i}`}
                                title="Undefined variable"
                                item={item}
                              />
                            ))}

                          <FindingSummary
                            label="Unused variables"
                            count={variables.unusedCount}
                          />

                          {Array.isArray(variables.unusedVariables) &&
                            variables.unusedVariables.map((item, i) => (
                              <FindingRow
                                key={`unused-${i}`}
                                title="Unused variable"
                                item={item}
                              />
                            ))}

                          <FindingSummary
                            label="Unused functions"
                            count={variables.unusedFunctionCount}
                          />

                          {Array.isArray(variables.unusedFunctions) &&
                            variables.unusedFunctions.map((item, i) => (
                              <FindingRow
                                key={`function-${i}`}
                                title="Unused function"
                                item={item}
                              />
                            ))}

                          <h3>Additional Code Checks</h3>

                          <FindingSummary
                            label="Duplicate declarations"
                            count={variables.duplicateDeclarationCount}
                          />
                          <FindingSummary
                            label="Unreachable code"
                            count={variables.unreachableCodeCount}
                          />
                          <FindingSummary
                            label="Suspicious patterns"
                            count={variables.suspiciousPatternCount}
                          />
                          <FindingSummary
                            label="Potential logic issues"
                            count={variables.potentialLogicIssueCount}
                          />

                          <h3>3. Severity Summary</h3>

                          <div className="issue-meta">
                            <span className="severity-label critical">
                              High: {summary.high || 0}
                            </span>
                            <span className="severity-label high">
                              Medium: {summary.medium || 0}
                            </span>
                            <span className="severity-label medium">
                              Low: {summary.low || 0}
                            </span>
                          </div>

                          <h3>4. Classified Errors</h3>

                          {errors.length === 0 ? (
                            <div className="empty-state">
                              No classified issues were detected in this
                              analysis. The submitted code passed the current
                              checks.
                            </div>
                          ) : (
                            errors.map((error, errorIndex) => (
                              <div
                                className="issue-row"
                                key={`${record.id}-${errorIndex}`}
                              >
                                <div className="severity-icon">!</div>

                                <div className="issue-details">
                                  <strong>
                                    {error.category ||
                                      error.type ||
                                      "Detected issue"}
                                  </strong>
                                  <small>
                                    {error.message ||
                                      error.description ||
                                      "No additional details available."}
                                  </small>
                                </div>

                                <div className="issue-meta">
                                  <span className="severity-label">
                                    {error.severity || "Detected"}
                                  </span>
                                </div>
                              </div>
                            ))
                          )}
                        </>
                      )}

                      {mode === "debug" && (
  <>
    <h3>Intelligent Debugging Recommendations</h3>

    {debugGroups.length === 0 ? (
      <div className="empty-state">
        No debugging recommendations were generated.
        When no issues are detected, debugging may not be necessary.
      </div>
    ) : (
      debugGroups.map((group, groupIndex) => (
        <div
          className="issue-row"
          key={`${record.id}-debug-${groupIndex}`}
        >
          <div className="severity-icon">
            {groupIndex + 1}
          </div>

          <div className="issue-details">
            <strong>{group.category}</strong>

            <small>
              {group.issues.length} related issue
              {group.issues.length !== 1 ? "s" : ""}
            </small>

            <div>
              <strong>Detected Issues</strong>

              {group.issues.map((issue, index) => (
                <small key={index}>
                  {index + 1}. {issue.message}
                </small>
              ))}
            </div>

            <div>
              <strong>Probable Cause</strong>
              <small>
                {group.probableCause ||
                  "Further investigation is required."}
              </small>
            </div>

            <div>
              <strong>Explanation</strong>
              <small>
                {group.explanation ||
                  "No explanation available."}
              </small>
            </div>

            <div>
              <strong>Shared Debugging Steps</strong>

              {group.debuggingSteps.length > 0 ? (
                group.debuggingSteps.map((step, index) => (
                  <small key={index}>
                    {index + 1}. {step}
                  </small>
                ))
              ) : (
                <small>No debugging steps available.</small>
              )}
            </div>

            <div>
              <strong>Developer Verification Checklist</strong>

              {group.checks.length > 0 ? (
                group.checks.map((check, index) => (
                  <small key={index}>□ {check}</small>
                ))
              ) : (
                <small>No checklist available.</small>
              )}
            </div>

            <small>
              {group.status ||
                "Suggested debugging guidance — not yet verified."}
            </small>
          </div>
        </div>
      ))
    )}

    <div className="empty-state">
      These are rule-based debugging suggestions.
      Review and test recommended changes before applying them.
      No source code is automatically modified.
    </div>
  </>
)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function FindingRow({ title, item }) {
  const description =
    typeof item === "string"
      ? item
      : item?.name ||
        item?.message ||
        item?.variable ||
        item?.description ||
        JSON.stringify(item);

  return (
    <div className="issue-row">
      <div className="severity-icon">!</div>
      <div className="issue-details">
        <strong>{title}</strong>
        <small>{description}</small>
      </div>
    </div>
  );
}

function FindingSummary({ label, count }) {
  return (
    <div className="issue-row">
      <div className="issue-details">
        <strong>{label}</strong>
        <small>{count || 0} found</small>
      </div>
    </div>
  );
}

function MetricCard({ label, value, change, icon, tone }) {
  return (
    <div className="metric-card">
      <div className={`metric-icon ${tone}`}>{icon}</div>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <small>{change}</small>
    </div>
  );
}

function HealthRow({ label, status }) {
  return (
    <div className="health-row">
      <span>{label}</span>
      <small>{status}</small>
    </div>
  );
}

export default App;
