import { useEffect, useState } from "react";
import {
  Link,
  Navigate,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  Bug,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, errorMessage } from "./api.js";
import { useAuth } from "./auth.jsx";

const statusLabels = {
  open: "Open",
  assigned: "Assigned",
  in_progress: "In progress",
  fixed: "Fixed",
  testing: "Testing",
  closed: "Closed",
  reopened: "Reopened",
};
const roles = ["admin", "developer", "tester", "reporter"];
const canMove = {
  open: {
    admin: ["assigned", "in_progress"],
    developer: ["assigned", "in_progress"],
  },
  assigned: {
    admin: ["in_progress", "open"],
    developer: ["in_progress", "open"],
  },
  in_progress: {
    admin: ["fixed", "assigned"],
    developer: ["fixed", "assigned"],
  },
  fixed: { admin: ["testing"], developer: ["testing"], tester: ["testing"] },
  testing: { admin: ["closed", "reopened"], tester: ["closed", "reopened"] },
  reopened: { admin: ["in_progress"], developer: ["in_progress"] },
  closed: { admin: ["reopened"] },
};
const chartColors = [
  "#d87354",
  "#d1a23a",
  "#458a78",
  "#6688b6",
  "#92805e",
  "#77816c",
  "#ac6d6b",
];
const dateFormat = (value) =>
  new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

function Protected({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  return user ? (
    children
  ) : (
    <Navigate to="/login" replace state={{ from: location.pathname }} />
  );
}

function App() {
  const { user, logout } = useAuth();
  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/*"
        element={
          <Protected>
            <Shell onLogout={logout} />
          </Protected>
        }
      />
    </Routes>
  );
}

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(email, password);
      navigate(location.state?.from || "/", { replace: true });
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-page">
      <section className="login-story">
        <div className="brand brand-light">
          <span className="brand-mark">
            <Bug size={18} />
          </span>
          <span>TRACEPOINT</span>
        </div>
        <div className="story-copy">
          <span className="eyebrow">ENGINEERING OPERATIONS / 01</span>
          <h1>
            Find the fault.
            <br />
            <em>Move work forward.</em>
          </h1>
          <p>
            A clear line from first report to verified fix. Keep every issue,
            owner and decision in view.
          </p>
        </div>
        <div className="story-footer">
          <span>ISSUE TRACKING SYSTEM</span>
          <span>BUILD 1.0.0</span>
        </div>
        <span className="story-index">TP / 24</span>
      </section>
      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="mobile-brand brand">
            <span className="brand-mark">
              <Bug size={18} />
            </span>
            <span>TRACEPOINT</span>
          </div>
          <div className="login-heading">
            <span className="eyebrow">WORKSPACE ACCESS</span>
            <h2>Welcome back.</h2>
            <p>Sign in to continue to your issue desk.</p>
          </div>
          <form onSubmit={submit} className="form-stack">
            <label>
              Email address
              <input
                type="email"
                autoComplete="username"
                required
                maxLength="254"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete="current-password"
                required
                maxLength="128"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
              />
            </label>
            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}
            <button className="button button-dark button-wide" disabled={busy}>
              {busy ? "Signing in..." : "Sign in"}
              <ArrowRight size={16} />
            </button>
          </form>
          <p className="login-note">
            <ShieldCheck size={15} /> Protected workspace · Session expires
            after 8 hours
          </p>
        </div>
        <div className="login-bottom">
          <span>TRACEPOINT ISSUE DESK</span>
          <span>SECURE SIGN IN</span>
        </div>
      </section>
    </main>
  );
}

function Shell({ onLogout }) {
  const { user } = useAuth();
  const location = useLocation();
  const [system, setSystem] = useState(null);
  useEffect(() => {
    if (user.role === "admin")
      api
        .get("/system")
        .then(({ data }) => setSystem(data))
        .catch(() => setSystem(null));
  }, [user.role]);
  const navItems = [
    { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/bugs", label: "All issues", icon: Bug },
    { to: "/my-bugs", label: "My issues", icon: ClipboardList },
    { to: "/profile", label: "Profile", icon: UserRound },
    ...(user.role === "admin"
      ? [{ to: "/users", label: "Team", icon: Users }]
      : []),
  ];
  const heading = location.pathname.includes("/users")
    ? "Team directory"
    : location.pathname.includes("/profile")
      ? "Profile settings"
      : location.pathname.includes("/bugs/new")
        ? "Report an issue"
        : location.pathname.includes("/bugs/")
          ? "Issue workspace"
          : location.pathname.includes("/my-bugs")
            ? "My issues"
            : location.pathname.includes("/bugs")
              ? "Issue tracker"
              : "Operations overview";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Bug size={18} />
          </span>
          <span>TRACEPOINT</span>
        </Link>
        <div className="workspace-label">PROJECT WORKSPACE</div>
        <div className="project-choice">
          <span className="project-avatar">B</span>
          <span>
            <b>Bug tracker</b>
            <small>Engineering team</small>
          </span>
          <span className="project-dot" />
        </div>
        <nav className="main-nav" aria-label="Main navigation">
          <span className="nav-caption">WORKSPACE</span>
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `nav-link${isActive ? " active" : ""}`
              }
            >
              <Icon size={17} strokeWidth={1.8} />
              <span>{label}</span>
              {label === "All issues" && <span className="nav-key">⌘ I</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="pipeline-state">
          <div className="pipeline-icon">
            <Activity size={15} />
          </div>
          <div>
            <b>Pipeline online</b>
            <small>Checks passing</small>
          </div>
          <span className="online-dot" />
        </div>
        {system && (
          <div className="system-label">{system.database} · PostgreSQL</div>
        )}
        <div className="sidebar-account">
          <div className="avatar">
            {user.name
              .split(" ")
              .map((part) => part[0])
              .slice(0, 2)
              .join("")}
          </div>
          <div className="account-copy">
            <b>{user.name}</b>
            <small>{user.role}</small>
          </div>
          <button
            className="icon-button logout-button"
            title="Sign out"
            aria-label="Sign out"
            onClick={onLogout}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{heading}</b>
          </div>
          <div className="top-actions">
            <span className="top-date">
              {new Date().toLocaleDateString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <Link to="/bugs/new" className="button button-accent button-small">
              <Plus size={15} /> New issue
            </Link>
          </div>
        </header>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="bugs" element={<BugList />} />
          <Route path="my-bugs" element={<BugList mine />} />
          <Route path="bugs/new" element={<BugForm />} />
          <Route path="bugs/:id" element={<BugDetail />} />
          <Route path="bugs/:id/edit" element={<BugForm />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="users"
            element={
              user.role === "admin" ? (
                <UsersPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api
      .get("/dashboard")
      .then(({ data: result }) => setData(result))
      .catch((cause) => setError(errorMessage(cause)))
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} />;
  const stats = data.stats;
  const cards = [
    ["Total issues", stats.total, "All visible reports", Bug, "stat-ink"],
    ["Open queue", stats.open, "Open + assigned", ArrowDownRight, "stat-coral"],
    [
      "In progress",
      stats.in_progress,
      "Being investigated",
      Activity,
      "stat-blue",
    ],
    ["Under test", stats.testing, "Awaiting verification", Check, "stat-green"],
  ];
  return (
    <div className="page-content dashboard-page">
      <PageHeading
        eyebrow="LIVE PROJECT SIGNAL"
        title="Good work starts with clarity."
        description="A live view of what needs attention across your project."
        action={
          <Link to="/bugs/new" className="button button-dark">
            <Plus size={16} /> Report an issue
          </Link>
        }
      />
      <section className="stats-grid">
        {cards.map(([label, value, hint, Icon, tone], index) => (
          <article
            className={`stat-card ${tone}`}
            key={label}
            style={{ animationDelay: `${index * 55}ms` }}
          >
            <div className="stat-top">
              <span>{label}</span>
              <Icon size={17} />
            </div>
            <div className="stat-number">{value}</div>
            <div className="stat-hint">{hint}</div>
          </article>
        ))}
      </section>
      <section className="dashboard-lower">
        <div className="panel chart-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">LIVE DISTRIBUTION</span>
              <h2>Issues by status</h2>
            </div>
            <Link to="/bugs" className="text-link">
              All issues <ArrowRight size={14} />
            </Link>
          </div>
          {data.byStatus.length ? (
            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.byStatus}
                  margin={{ top: 12, right: 10, left: -22, bottom: 2 }}
                >
                  <CartesianGrid vertical={false} stroke="#e8e6df" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(value) => statusLabels[value]}
                    tick={{ fontSize: 11, fill: "#77786f" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#77786f" }}
                  />
                  <Tooltip
                    cursor={{ fill: "#efeee9" }}
                    formatter={(value) => [value, "Issues"]}
                    labelFormatter={(label) => statusLabels[label]}
                  />
                  <Bar
                    dataKey="value"
                    fill="#4d766a"
                    radius={[3, 3, 0, 0]}
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              title="No issues yet"
              detail="Reports will appear here."
            />
          )}
        </div>
        <div className="panel distribution-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">PRIORITY MIX</span>
              <h2>Where it matters</h2>
            </div>
            <SlidersHorizontal size={17} className="muted-icon" />
          </div>
          <div className="priority-chart">
            {data.byPriority.length ? (
              <>
                <ResponsiveContainer width="52%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.byPriority}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={47}
                      outerRadius={68}
                      paddingAngle={3}
                      stroke="none"
                    >
                      {data.byPriority.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={chartColors[index % chartColors.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value, name) => [value, name]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="legend-list">
                  {data.byPriority.map((item, index) => (
                    <div className="legend-row" key={item.name}>
                      <span
                        className="legend-dot"
                        style={{
                          background: chartColors[index % chartColors.length],
                        }}
                      />
                      <span>{item.name}</span>
                      <b>{item.value}</b>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                title="Nothing to chart"
                detail="Priority counts will show here."
              />
            )}
          </div>
          <div className="severity-breakdown">
            <div className="severity-chart-title">
              <span>Severity</span>
              <span>ISSUES</span>
            </div>
            {data.bySeverity.map((item, index) => (
              <div className="severity-row" key={item.name}>
                <span>{item.name}</span>
                <div>
                  <i
                    style={{
                      width: `${stats.total ? (item.value / stats.total) * 100 : 0}%`,
                      background: chartColors[(index + 1) % chartColors.length],
                    }}
                  />
                </div>
                <b>{item.value}</b>
              </div>
            ))}
          </div>
          <div className="mini-stats">
            <div>
              <span>Critical severity</span>
              <b>{stats.critical}</b>
            </div>
            <div>
              <span>High priority</span>
              <b>{stats.high_priority}</b>
            </div>
            <div>
              <span>Closed</span>
              <b>{stats.closed}</b>
            </div>
          </div>
        </div>
      </section>
      <section className="panel recent-panel">
        <div className="panel-header">
          <div>
            <span className="eyebrow">LATEST ACTIVITY</span>
            <h2>Recently updated</h2>
          </div>
          <Link to="/bugs" className="text-link">
            View tracker <ArrowRight size={14} />
          </Link>
        </div>
        <BugTable bugs={data.recent} compact />
      </section>
    </div>
  );
}

function BugList({ mine = false }) {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const [bugs, setBugs] = useState([]);
  const [team, setTeam] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
  });
  const [filters, setFilters] = useState({
    q: params.get("q") || "",
    status: "",
    priority: "",
    severity: "",
    assigned_to: "",
    reporter_id: "",
  });
  const [searchText, setSearchText] = useState(filters.q);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  useEffect(() => {
    api
      .get("/users/options")
      .then(({ data }) => setTeam(data.users))
      .catch(() => setTeam([]));
  }, []);
  useEffect(() => {
    const query = { ...filters, page, limit: 20 };
    if (mine) {
      if (user.role === "reporter") query.reporter_id = user.id;
      else if (user.role === "developer") query.assigned_to = user.id;
      else if (user.role === "admin") query.reporter_id = user.id;
      else if (user.role === "tester") query.status = "testing";
    }
    api
      .get("/bugs", { params: query })
      .then(({ data }) => {
        setBugs(data.bugs);
        setPagination(data.pagination);
        setError("");
      })
      .catch((cause) => setError(errorMessage(cause)))
      .finally(() => setLoading(false));
  }, [filters, page, mine, user.id, user.role]);
  function setFilter(name, value) {
    setPage(1);
    setFilters((current) => ({ ...current, [name]: value }));
  }
  return (
    <div className="page-content">
      <PageHeading
        eyebrow={mine ? "PERSONAL QUEUE" : "ISSUE REGISTER"}
        title={mine ? "My issues" : "All issues"}
        description={`${pagination.total} issue${pagination.total === 1 ? "" : "s"} in view`}
        action={
          <Link to="/bugs/new" className="button button-dark">
            <Plus size={16} /> Report issue
          </Link>
        }
      />
      <section className="filter-bar">
        <form
          className="search-field"
          onSubmit={(event) => {
            event.preventDefault();
            setFilter("q", searchText);
          }}
        >
          <Search size={17} />
          <input
            aria-label="Search issues"
            placeholder="Search by ID, title or description"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
          />
          <button type="submit" className="search-submit">
            Search
          </button>
        </form>
        <div className="filter-selects">
          <label>
            <span className="sr-only">Status</span>
            <select
              value={filters.status}
              onChange={(event) => setFilter("status", event.target.value)}
            >
              <option value="">Any status</option>
              {Object.entries(statusLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Priority</span>
            <select
              value={filters.priority}
              onChange={(event) => setFilter("priority", event.target.value)}
            >
              <option value="">Any priority</option>
              {["critical", "high", "medium", "low"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Severity</span>
            <select
              value={filters.severity}
              onChange={(event) => setFilter("severity", event.target.value)}
            >
              <option value="">Any severity</option>
              {["blocker", "critical", "major", "minor"].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Assignee</span>
            <select
              value={filters.assigned_to}
              onChange={(event) => setFilter("assigned_to", event.target.value)}
            >
              <option value="">Any assignee</option>
              {team
                .filter((person) =>
                  ["admin", "developer"].includes(person.role),
                )
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            <span className="sr-only">Reporter</span>
            <select
              value={filters.reporter_id}
              onChange={(event) => setFilter("reporter_id", event.target.value)}
            >
              <option value="">Any reporter</option>
              {team
                .filter((person) => person.role === "reporter")
                .map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </section>
      {error ? (
        <ErrorState message={error} />
      ) : loading ? (
        <Loading />
      ) : (
        <section className="panel table-panel">
          <BugTable bugs={bugs} />
          <div className="pagination">
            <span>
              Showing {bugs.length ? (page - 1) * pagination.limit + 1 : 0}–
              {Math.min(page * pagination.limit, pagination.total)} of{" "}
              {pagination.total}
            </span>
            <div>
              <button
                className="icon-button"
                aria-label="Previous page"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft size={16} />
              </button>
              <span className="page-number">{page}</span>
              <button
                className="icon-button"
                aria-label="Next page"
                disabled={page * pagination.limit >= pagination.total}
                onClick={() => setPage((value) => value + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function BugTable({ bugs }) {
  if (!bugs.length)
    return (
      <EmptyState
        title="No issues found"
        detail="Try changing your filters or report a new issue."
      />
    );
  return (
    <div className="table-scroll">
      <table className="bug-table">
        <thead>
          <tr>
            <th>Issue</th>
            <th>Priority</th>
            <th>Severity</th>
            <th>Status</th>
            <th>Assignee</th>
            <th>Updated</th>
          </tr>
        </thead>
        <tbody>
          {bugs.map((bug) => (
            <tr key={bug.id}>
              <td>
                <Link to={`/bugs/${bug.id}`} className="issue-cell">
                  <span className="issue-id">{bug.bug_number}</span>
                  <b>{bug.title}</b>
                </Link>
              </td>
              <td>
                <span className={`priority-label priority-${bug.priority}`}>
                  {bug.priority}
                </span>
              </td>
              <td>
                <span className={`severity-label severity-${bug.severity}`}>
                  {bug.severity}
                </span>
              </td>
              <td>
                <StatusPill status={bug.status} />
              </td>
              <td className="assignee-cell">
                {bug.assignee_name || (
                  <span className="unassigned">Unassigned</span>
                )}
              </td>
              <td className="date-cell">{dateFormat(bug.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function StatusPill({ status }) {
  return (
    <span className={`status-pill status-${status}`}>
      <span />
      {statusLabels[status] || status}
    </span>
  );
}

function BugForm() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "",
    priority: "medium",
    severity: "major",
    assigned_to: "",
  });
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user.role === "admin")
      api
        .get("/users")
        .then(({ data }) =>
          setUsers(
            data.users.filter((person) =>
              ["developer", "admin"].includes(person.role),
            ),
          ),
        )
        .catch(() => {});
    if (editing)
      api
        .get(`/bugs/${id}`)
        .then(({ data }) =>
          setForm({
            title: data.bug.title,
            description: data.bug.description,
            category: data.bug.category,
            priority: data.bug.priority,
            severity: data.bug.severity,
            assigned_to: data.bug.assigned_to || "",
          }),
        )
        .catch((cause) => setError(errorMessage(cause)));
  }, [editing, id, user.role]);
  function update(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }
  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const payload = {
      ...form,
      category: form.category.trim() || "General",
      ...(user.role === "admin"
        ? { assigned_to: form.assigned_to ? Number(form.assigned_to) : null }
        : {}),
    };
    try {
      if (editing) await api.put(`/bugs/${id}`, payload);
      else await api.post("/bugs", payload);
      navigate(editing ? `/bugs/${id}` : "/bugs");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-content form-page">
      <PageHeading
        eyebrow={editing ? "ISSUE DETAILS" : "NEW REPORT"}
        title={editing ? "Update issue" : "Report an issue"}
        description="Capture enough detail to help the team reproduce and resolve the problem."
      />
      <div className="form-layout">
        <form className="panel bug-form" onSubmit={submit}>
          <div className="form-section-title">
            <span>01</span>
            <div>
              <b>Issue description</b>
              <small>
                Be specific. The details help us reproduce the problem.
              </small>
            </div>
          </div>
          <label>
            Title
            <input
              autoFocus
              minLength="5"
              maxLength="160"
              required
              value={form.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="What isn't working?"
            />
          </label>
          <label>
            Description
            <textarea
              minLength="10"
              maxLength="10000"
              required
              rows="6"
              value={form.description}
              onChange={(event) => update("description", event.target.value)}
              placeholder="What happened? What did you expect to happen? Include steps to reproduce."
            />
          </label>
          <label>
            Category
            <input
              maxLength="80"
              value={form.category}
              onChange={(event) => update("category", event.target.value)}
              placeholder="e.g. Authentication, Dashboard"
            />
          </label>
          <div className="form-section-title form-section-spaced">
            <span>02</span>
            <div>
              <b>Triage information</b>
              <small>Help the team understand impact and urgency.</small>
            </div>
          </div>
          <div className="form-row">
            <label>
              Priority
              <select
                value={form.priority}
                onChange={(event) => update("priority", event.target.value)}
              >
                {["low", "medium", "high", "critical"].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
            <label>
              Severity
              <select
                value={form.severity}
                onChange={(event) => update("severity", event.target.value)}
              >
                {["minor", "major", "critical", "blocker"].map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </label>
          </div>
          {user.role === "admin" && (
            <label>
              Assign to
              <select
                value={form.assigned_to}
                onChange={(event) => update("assigned_to", event.target.value)}
              >
                <option value="">Unassigned</option>
                {users.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} · {person.role}
                  </option>
                ))}
              </select>
            </label>
          )}
          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}
          <div className="form-actions">
            <Link
              to={editing ? `/bugs/${id}` : "/bugs"}
              className="button button-outline"
            >
              Cancel
            </Link>
            <button className="button button-dark" disabled={busy}>
              {busy ? "Saving..." : editing ? "Save changes" : "Create issue"}
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
        <aside className="form-aside">
          <div className="aside-marker">
            <CircleHelp size={18} />
          </div>
          <span className="eyebrow">A USEFUL REPORT</span>
          <h3>Signal over noise.</h3>
          <p>
            Clear reproduction steps, what you expected, and what actually
            happened are the fastest path to a fix.
          </p>
          <div className="aside-rule" />
          <span className="aside-foot">
            REPORTS ARE VISIBLE TO YOUR PROJECT TEAM
          </span>
        </aside>
      </div>
    </div>
  );
}

function BugDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [error, setError] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const mayEdit =
    user.role === "admin" ||
    (user.role === "developer" &&
      Number(record?.bug.assigned_to) === Number(user.id));
  async function load() {
    try {
      const { data } = await api.get(`/bugs/${id}`);
      setRecord(data);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }
  useEffect(() => {
    api
      .get(`/bugs/${id}`)
      .then(({ data }) => {
        setRecord(data);
        setError("");
      })
      .catch((cause) => setError(errorMessage(cause)));
  }, [id]);
  async function changeStatus(status) {
    setBusy(true);
    setError("");
    try {
      await api.put(`/bugs/${id}/status`, { status });
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  async function addComment(event) {
    event.preventDefault();
    if (!comment.trim()) return;
    setBusy(true);
    setError("");
    try {
      await api.post(`/bugs/${id}/comments`, { comment });
      setComment("");
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  async function removeBug() {
    if (
      !window.confirm(
        "Delete this issue and its comments? This cannot be undone.",
      )
    )
      return;
    try {
      await api.delete(`/bugs/${id}`);
      navigate("/bugs");
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }
  if (error && !record)
    return (
      <div className="page-content">
        <ErrorState message={error} />
      </div>
    );
  if (!record) return <Loading />;
  const { bug, comments, history } = record;
  const nextStatuses = canMove[bug.status]?.[user.role] || [];
  return (
    <div className="page-content detail-page">
      <div className="detail-back">
        <Link to="/bugs">
          <ChevronLeft size={15} /> Back to issues
        </Link>
        <span className="eyebrow">
          {bug.bug_number} / {bug.category}
        </span>
      </div>
      <div className="detail-title-row">
        <div>
          <div className="detail-tags">
            <StatusPill status={bug.status} />
            <span className={`priority-label priority-${bug.priority}`}>
              {bug.priority} priority
            </span>
            <span className={`severity-label severity-${bug.severity}`}>
              {bug.severity} severity
            </span>
          </div>
          <h1>{bug.title}</h1>
          <p className="detail-meta">
            Reported by <b>{bug.reporter_name}</b> · Created{" "}
            {dateFormat(bug.created_at)} · Updated {dateFormat(bug.updated_at)}
          </p>
        </div>
        <div className="detail-actions">
          {mayEdit && (
            <Link className="button button-outline" to={`/bugs/${id}/edit`}>
              Edit issue
            </Link>
          )}
          {user.role === "admin" && (
            <button
              className="icon-button danger-icon"
              aria-label="Delete issue"
              title="Delete issue"
              onClick={removeBug}
            >
              <X size={17} />
            </button>
          )}
        </div>
      </div>
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel detail-description">
            <div className="panel-header">
              <div>
                <span className="eyebrow">REPORT</span>
                <h2>Description</h2>
              </div>
              <span className="detail-category">{bug.category}</span>
            </div>
            <p className="description-text">{bug.description}</p>
          </section>
          <section className="panel comments-panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">DISCUSSION</span>
                <h2>
                  Comments{" "}
                  <span className="count-badge">{comments.length}</span>
                </h2>
              </div>
              <MessageSquare size={17} className="muted-icon" />
            </div>
            <div className="comment-list">
              {comments.length ? (
                comments.map((item) => (
                  <article className="comment-item" key={item.id}>
                    <div className="avatar comment-avatar">
                      {item.user_name
                        .split(" ")
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div className="comment-body">
                      <div className="comment-meta">
                        <b>{item.user_name}</b>
                        <span>{item.role}</span>
                        <time>{dateFormat(item.created_at)}</time>
                      </div>
                      <p>{item.comment}</p>
                    </div>
                  </article>
                ))
              ) : (
                <p className="muted-copy">
                  No comments yet. Start the conversation.
                </p>
              )}
            </div>
            <form className="comment-form" onSubmit={addComment}>
              <textarea
                aria-label="Add a comment"
                maxLength="2000"
                rows="3"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Add a comment or update..."
              />
              <div>
                <span>{comment.length}/2000</span>
                <button
                  className="button button-dark button-small"
                  disabled={busy || !comment.trim()}
                >
                  Add comment <ArrowRight size={14} />
                </button>
              </div>
            </form>
          </section>
        </div>
        <aside className="detail-sidebar">
          <section className="panel properties-panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">OWNERSHIP</span>
                <h2>People</h2>
              </div>
            </div>
            <dl className="property-list">
              <div>
                <dt>Reporter</dt>
                <dd>
                  <span className="avatar mini-avatar">
                    {bug.reporter_name[0]}
                  </span>
                  {bug.reporter_name}
                </dd>
              </div>
              <div>
                <dt>Assignee</dt>
                <dd>
                  {bug.assignee_name ? (
                    <>
                      <span className="avatar mini-avatar">
                        {bug.assignee_name[0]}
                      </span>
                      {bug.assignee_name}
                    </>
                  ) : (
                    <span className="unassigned">Unassigned</span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
          <section className="panel workflow-panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">WORKFLOW</span>
                <h2>Move issue</h2>
              </div>
            </div>
            <div className="workflow-track">
              {[
                "open",
                "assigned",
                "in_progress",
                "fixed",
                "testing",
                "closed",
              ].map((status, index) => (
                <div
                  className={`workflow-step${bug.status === status ? " current" : ""}${["closed", "reopened"].includes(bug.status) && status === "closed" ? " current" : ""}`}
                  key={status}
                >
                  <span className="workflow-dot">{index + 1}</span>
                  <span>{statusLabels[status]}</span>
                </div>
              ))}
            </div>
            {nextStatuses.length ? (
              <div className="workflow-buttons">
                {nextStatuses.map((status) => (
                  <button
                    className="button button-outline button-small"
                    key={status}
                    disabled={busy}
                    onClick={() => changeStatus(status)}
                  >
                    {status === "reopened"
                      ? "Reopen issue"
                      : `Move to ${statusLabels[status]}`}
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy workflow-note">
                No available transitions for your role.
              </p>
            )}
          </section>
          <section className="panel history-panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">AUDIT TRAIL</span>
                <h2>Recent changes</h2>
              </div>
            </div>
            {history.length ? (
              <div className="history-list">
                {history.slice(0, 8).map((item, index) => (
                  <div
                    className="history-item"
                    key={`${item.field}-${item.created_at}-${index}`}
                  >
                    <span className="history-dot" />
                    <p>
                      <b>{item.user_name}</b> changed {item.field} from{" "}
                      <span>{item.old_value || "none"}</span> to{" "}
                      <span>{item.new_value || "none"}</span>
                    </p>
                    <time>{dateFormat(item.created_at)}</time>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted-copy">No changes recorded yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function ProfilePage() {
  const { user, updateSession } = useAuth();
  const [name, setName] = useState(user.name);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const body = { name: name.trim() };
    if (newPassword) {
      body.current_password = currentPassword;
      body.new_password = newPassword;
    }
    try {
      const { data } = await api.put("/auth/profile", body);
      updateSession(data.user, data.token);
      setCurrentPassword("");
      setNewPassword("");
      setMessage("Profile updated.");
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-content form-page">
      <PageHeading
        eyebrow="ACCOUNT SETTINGS"
        title="Your profile"
        description="Update your display name or change your password."
      />
      <div className="form-layout profile-layout">
        <form className="panel bug-form" onSubmit={save}>
          <div className="form-section-title">
            <span>01</span>
            <div>
              <b>Account details</b>
              <small>
                {user.email} · {user.role}
              </small>
            </div>
          </div>
          <label>
            Display name
            <input
              required
              minLength="2"
              maxLength="100"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="form-section-title form-section-spaced">
            <span>02</span>
            <div>
              <b>Change password</b>
              <small>Leave blank to keep your current password.</small>
            </div>
          </div>
          <label>
            Current password
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              autoComplete="new-password"
              minLength="10"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="10+ characters, mixed case, number and symbol"
            />
          </label>
          {message && <div className="success-message">{message}</div>}
          {error && (
            <div className="alert" role="alert">
              {error}
            </div>
          )}
          <div className="form-actions">
            <button className="button button-dark" disabled={busy}>
              {busy ? "Saving..." : "Save profile"}
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
        <aside className="form-aside">
          <div className="aside-marker">
            <ShieldCheck size={18} />
          </div>
          <span className="eyebrow">ACCOUNT SECURITY</span>
          <h3>Keep access yours.</h3>
          <p>
            Password changes are verified against your current password and take
            effect immediately.
          </p>
        </aside>
      </div>
    </div>
  );
}

function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleChanges, setRoleChanges] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "developer",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function loadUsers() {
    const { data } = await api.get("/users");
    setUsers(data.users);
  }
  useEffect(() => {
    api
      .get("/users")
      .then(({ data }) => setUsers(data.users))
      .catch((cause) => setError(errorMessage(cause)));
  }, []);
  async function create(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/users", form);
      setForm({ name: "", email: "", password: "", role: "developer" });
      setShowForm(false);
      await loadUsers();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  async function saveRole(person) {
    setBusy(true);
    setError("");
    try {
      await api.put(`/users/${person.id}`, { role: roleChanges[person.id] });
      setRoleChanges((current) => {
        const next = { ...current };
        delete next[person.id];
        return next;
      });
      await loadUsers();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  async function removeUser(person) {
    if (!window.confirm(`Delete ${person.name}'s account?`)) return;
    setBusy(true);
    setError("");
    try {
      await api.delete(`/users/${person.id}`);
      await loadUsers();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="page-content">
      <PageHeading
        eyebrow="ACCESS CONTROL"
        title="Team directory"
        description={`${users.length} registered team members`}
        action={
          <button
            className="button button-dark"
            onClick={() => setShowForm((value) => !value)}
          >
            {showForm ? <X size={15} /> : <Plus size={16} />}
            {showForm ? "Cancel" : "Add member"}
          </button>
        }
      />
      {error && (
        <div className="alert" role="alert">
          {error}
        </div>
      )}
      {showForm && (
        <form className="panel user-create-form" onSubmit={create}>
          <div className="panel-header">
            <div>
              <span className="eyebrow">NEW ACCOUNT</span>
              <h2>Invite a team member</h2>
            </div>
          </div>
          <div className="user-form-grid">
            <label>
              Name
              <input
                required
                minLength="2"
                maxLength="100"
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
              />
            </label>
            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
              />
            </label>
            <label>
              Temporary password
              <input
                type="password"
                required
                minLength="10"
                value={form.password}
                onChange={(event) =>
                  setForm({ ...form, password: event.target.value })
                }
              />
            </label>
            <label>
              Role
              <select
                value={form.role}
                onChange={(event) =>
                  setForm({ ...form, role: event.target.value })
                }
              >
                {roles.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-actions">
            <button className="button button-dark" disabled={busy}>
              {busy ? "Creating..." : "Create account"}
            </button>
          </div>
        </form>
      )}
      <section className="panel table-panel user-table-panel">
        <div className="table-scroll">
          <table className="bug-table user-table">
            <thead>
              <tr>
                <th>Team member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th aria-label="Actions"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((person) => (
                <tr key={person.id}>
                  <td>
                    <div className="person-cell">
                      <span className="avatar mini-avatar">
                        {person.name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)
                          .join("")}
                      </span>
                      <b>{person.name}</b>
                    </div>
                  </td>
                  <td className="assignee-cell">{person.email}</td>
                  <td>
                    <div className="role-editor">
                      <select
                        aria-label={`Role for ${person.name}`}
                        value={roleChanges[person.id] ?? person.role}
                        disabled={busy || person.id === Number(currentUser.id)}
                        onChange={(event) =>
                          setRoleChanges((current) => ({
                            ...current,
                            [person.id]: event.target.value,
                          }))
                        }
                      >
                        {roles.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </select>
                      {roleChanges[person.id] && (
                        <button
                          className="icon-button"
                          title="Save role"
                          aria-label={`Save role for ${person.name}`}
                          disabled={busy}
                          onClick={() => saveRole(person)}
                        >
                          <Save size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="date-cell">{dateFormat(person.created_at)}</td>
                  <td>
                    <button
                      className="icon-button danger-icon"
                      title="Delete account"
                      aria-label={`Delete ${person.name}`}
                      disabled={busy || person.id === Number(currentUser.id)}
                      onClick={() => removeUser(person)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Loading() {
  return (
    <div className="loading-state" role="status">
      <span className="loading-mark" />
      Loading workspace...
    </div>
  );
}

function EmptyState({ title, detail }) {
  return (
    <div className="empty-state">
      <span className="empty-mark">
        <Bug size={18} />
      </span>
      <b>{title}</b>
      <p>{detail}</p>
    </div>
  );
}

function ErrorState({ message }) {
  return (
    <div className="error-state" role="alert">
      <X size={16} />
      {message}
    </div>
  );
}

export default App;
