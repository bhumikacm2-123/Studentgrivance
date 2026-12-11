
import { useState, useEffect, useRef } from "react";
import AdminDashboard from "./AdminDashboard";
import NotificationPanel from "./NotificationPanel";
import BackendTest from "./BackendTest";
import "./App.css";

const API = "http://localhost:5000/api";
const SERVER = "http://localhost:5000";

function App() {
  const savedUser = localStorage.getItem("user");
  const savedToken = localStorage.getItem("token");

  const [page, setPage] = useState(() => {
    if (savedUser && savedToken) {
      const parsedUser = JSON.parse(savedUser);
      return parsedUser.role === "admin"
        ? "admin-dashboard"
        : "dashboard";
    }
    return "login";
  });

  const [user, setUser] = useState(
    savedUser ? JSON.parse(savedUser) : null
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [grievances, setGrievances] = useState([]);
  const [showForm, setShowForm] = useState(false);

  // Attachment state
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    studentId: "",
    department: "",
    phone: ""
  });

  const [grievanceForm, setGrievanceForm] = useState({
    title: "",
    category: "Academic",
    description: "",
    priority: "Medium"
  });

  const token = localStorage.getItem("token");

  // Fetch student's grievances
  const fetchGrievances = async () => {
    if (!token) return;

    try {
      const response = await fetch(`${API}/grievances/my`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (response.ok) {
        setGrievances(data.grievances || []);
      } else {
        setMessage(data.message || "Unable to load grievances.");
      }
    } catch (error) {
      setMessage("Unable to connect to the server.");
    }
  };

  useEffect(() => {
    if (page === "dashboard") {
      fetchGrievances();
    }
  }, [page]);

  // Registration form input changes
  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };

  // Login and registration
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const endpoint = page === "register" ? "register" : "login";

      const response = await fetch(`${API}/auth/${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Something went wrong.");
      }

      if (page === "register") {
        setMessage(data.message);
        setPage("login");

        setForm({
          name: "",
          email: "",
          password: "",
          studentId: "",
          department: "",
          phone: ""
        });
      } else {
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));

        setUser(data.user);

        if (data.user.role === "admin") {
          setPage("admin-dashboard");
        } else {
          setPage("dashboard");
        }
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Handle attachment selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png"
    ];

    if (!allowedTypes.includes(file.type)) {
      setMessage("Only PDF, JPG, JPEG and PNG files are allowed.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("File size must not exceed 5 MB.");
      e.target.value = "";
      setSelectedFile(null);
      return;
    }

    setMessage("");
    setSelectedFile(file);
  };

  // Submit grievance with optional attachment
  const handleGrievanceSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const formData = new FormData();

      formData.append("title", grievanceForm.title);
      formData.append("category", grievanceForm.category);
      formData.append("description", grievanceForm.description);
      formData.append("priority", grievanceForm.priority);

      if (selectedFile) {
        formData.append("attachment", selectedFile);
      }

      const response = await fetch(`${API}/grievances`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit grievance.");
      }

      setMessage("Grievance submitted successfully!");

      setGrievanceForm({
        title: "",
        category: "Academic",
        description: "",
        priority: "Medium"
      });

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setShowForm(false);
      await fetchGrievances();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    setGrievances([]);
    setPage("login");
    setMessage("You have logged out successfully.");
  };

  const pendingCount = grievances.filter(
    (g) => !["Resolved", "Rejected"].includes(g.status)
  ).length;

  const resolvedCount = grievances.filter(
    (g) => g.status === "Resolved"
  ).length;

  // Admin Dashboard
  if (page === "admin-dashboard") {
    return (
      <AdminDashboard
        user={user}
        token={token}
        onLogout={handleLogout}
      />
    );
  }

  // Student Dashboard
  if (page === "dashboard") {
    return (
      <div className="dashboard-page">
        <header className="dashboard-header">
          <div className="brand">
            <div className="brand-icon">SG</div>
            <div>
              <h2>Student Grievance Portal</h2>
              <p>Student Support System</p>
            </div>
          </div>

          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </header>

        <main className="dashboard-content">
          <div className="dashboard-welcome">
            <div>
              <p className="dashboard-label">STUDENT DASHBOARD</p>
              <h1>Welcome, {user?.name || "Student"}!</h1>
              <p>Manage your grievances and track their progress.</p>
            </div>

            <div className="student-avatar">
              {(user?.name || "S").charAt(0).toUpperCase()}
            </div>
          </div>

          {message && (
            <div className="message dashboard-message">
              {message}
              <button onClick={() => setMessage("")}>×</button>
            </div>
          )}

          <div className="dashboard-cards">
            <div className="dashboard-card">
              <div className="card-icon blue">▤</div>
              <p>Total Grievances</p>
              <h2>{grievances.length}</h2>
              <span>All submitted grievances</span>
            </div>

            <div className="dashboard-card">
              <div className="card-icon orange">◷</div>
              <p>Pending</p>
              <h2>{pendingCount}</h2>
              <span>Awaiting action</span>
            </div>

            <div className="dashboard-card">
              <div className="card-icon green">✓</div>
              <p>Resolved</p>
              <h2>{resolvedCount}</h2>
              <span>Successfully resolved</span>
            </div>
          </div>

          <div className="dashboard-grid">
            <NotificationPanel token={localStorage.getItem("token")} />
            <section className="dashboard-panel">
              <div className="panel-heading-row">
                <div>
                  <h2>My Grievances</h2>
                  <p className="panel-description">
                    View and track all your submissions.
                  </p>
                </div>

                <button
                  className="submit-btn new-grievance-btn"
                  onClick={() => {
                    setShowForm(!showForm);
                    setMessage("");
                  }}
                >
                  {showForm ? "Close Form" : "+ New Grievance"}
                </button>
              </div>

              {showForm && (
                <form
                  className="grievance-form"
                  onSubmit={handleGrievanceSubmit}
                >
                  <h3>Submit a New Grievance</h3>

                  <label>Grievance Title</label>
                  <input
                    value={grievanceForm.title}
                    onChange={(e) =>
                      setGrievanceForm({
                        ...grievanceForm,
                        title: e.target.value
                      })
                    }
                    placeholder="Enter grievance title"
                    required
                  />

                  <label>Category</label>
                  <select
                    value={grievanceForm.category}
                    onChange={(e) =>
                      setGrievanceForm({
                        ...grievanceForm,
                        category: e.target.value
                      })
                    }
                  >
                    {[
                      "Academic",
                      "Examination",
                      "Hostel",
                      "Library",
                      "Infrastructure",
                      "Fees",
                      "Transport",
                      "Harassment",
                      "Other"
                    ].map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>

                  <label>Priority</label>
                  <select
                    value={grievanceForm.priority}
                    onChange={(e) =>
                      setGrievanceForm({
                        ...grievanceForm,
                        priority: e.target.value
                      })
                    }
                  >
                    {["Low", "Medium", "High", "Urgent"].map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>

                  <label>Description</label>
                  <textarea
                    value={grievanceForm.description}
                    onChange={(e) =>
                      setGrievanceForm({
                        ...grievanceForm,
                        description: e.target.value
                      })
                    }
                    placeholder="Explain your grievance in detail..."
                    rows="5"
                    required
                  />

                  <label>Attach Supporting Document (Optional)</label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleFileChange}
                  />

                  {selectedFile && (
                    <p className="selected-file">
                      Selected file: {selectedFile.name}
                    </p>
                  )}

                  <p className="file-help">
                    Accepted formats: PDF, JPG, JPEG, PNG.
                    Maximum size: 5 MB.
                  </p>

                  <button
                    className="submit-btn"
                    type="submit"
                    disabled={loading}
                  >
                    {loading ? "Submitting..." : "Submit Grievance"}
                  </button>
                </form>
              )}

              {grievances.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">▤</div>
                  <h3>No grievances yet</h3>
                  <p>
                    Click New Grievance to submit your first complaint.
                  </p>
                </div>
              ) : (
                <div className="grievance-list">
                  {grievances.map((grievance) => (
                    <article
                      className="grievance-item"
                      key={grievance._id}
                    >
                      <div className="grievance-item-heading">
                        <div>
                          <p className="grievance-id">
                            Grievance ID: {grievance.grievanceId || "Not assigned"}
                          </p>

                          <h3>{grievance.title}</h3>
                        </div>

                        <span
                          className={`status-badge ${grievance.status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {grievance.status}
                        </span>
                      </div>

                      <p>{grievance.description}</p>

                      <div className="grievance-meta">
                        <span>Category: {grievance.category}</span>
                        <span>Priority: {grievance.priority}</span>
                        <span>
                          {new Date(
                            grievance.createdAt
                          ).toLocaleDateString()}
                        </span>
                      </div>

                      {grievance.attachment && (
                        <div className="attachment-display">
                          <strong>Supporting Document:</strong>
                          <a
                            href={`${SERVER}${grievance.attachment}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            View / Download Attachment
                          </a>
                        </div>
                      )}

                      {grievance.adminResponse && (
                        <div className="admin-response">
                          <strong>Admin Response:</strong>
                          <p>{grievance.adminResponse}</p>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-panel profile-panel">
              <h2>Student Profile</h2>

              <div className="profile-avatar">
                {(user?.name || "S").charAt(0).toUpperCase()}
              </div>

              <h3>{user?.name || "Student"}</h3>
              <p>{user?.email || ""}</p>

              <div className="profile-details">
                <div>
                  <span>Account Type</span>
                  <strong>Student</strong>
                </div>

                <div>
                  <span>Student ID</span>
                  <strong>{user?.studentId || "Not provided"}</strong>
                </div>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  // Login and Registration
  return (
    <div className="auth-page">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">SG</div>
          <div>
            <h2>Student Grievance Portal</h2>
            <p>Student Support System</p>
          </div>
        </div>
      </header>

      <main className="auth-container">
        <section className="welcome-panel">
          <span className="tag">STUDENT SUPPORT SYSTEM</span>
          <h1>Every Voice Matters.</h1>
          <p>
            A transparent and secure platform to submit,
            manage and track student grievances.
          </p>

          <div className="feature">
            <span>01</span>
            <div>
              <h3>Submit Grievances</h3>
              <p>Share your concerns securely.</p>
            </div>
          </div>

          <div className="feature">
            <span>02</span>
            <div>
              <h3>Track Progress</h3>
              <p>Monitor your grievance status.</p>
            </div>
          </div>

          <div className="feature">
            <span>03</span>
            <div>
              <h3>Get Support</h3>
              <p>Receive updates and responses.</p>
            </div>
          </div>
        </section>

        <section className="form-panel">
          <div className="form-heading">
            <h2>{page === "login" ? "Welcome Back!" : "Create Account"}</h2>
            <p>
              {page === "login"
                ? "Sign in to access your student account."
                : "Register to start using the portal."}
            </p>
          </div>

          <div className="tabs">
            <button
              className={page === "login" ? "active" : ""}
              onClick={() => {
                setPage("login");
                setMessage("");
              }}
            >
              Login
            </button>

            <button
              className={page === "register" ? "active" : ""}
              onClick={() => {
                setPage("register");
                setMessage("");
              }}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {page === "register" && (
              <>
                <label>Full Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                />

                <label>Student ID</label>
                <input
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  placeholder="Enter your student ID"
                />

                <label>Department</label>
                <input
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                  placeholder="Enter your department"
                />

                <label>Phone Number</label>
                <input
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                />
              </>
            )}

            <label>Email Address</label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Enter your password"
              minLength="6"
              required
            />

            {message && <div className="message">{message}</div>}

            <button
              className="submit-btn"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : page === "login"
                  ? "Sign In"
                  : "Create Account"}
            </button>
          </form>

          <p className="security-note">
            Your information is protected and secure.
          </p>
        </section>
      </main>
    </div>
  );
}

export default App;
