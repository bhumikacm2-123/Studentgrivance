
import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

const API = "http://localhost:5000/api";

function AdminDashboard({ user, token, onLogout }) {
  // State variables
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [responseText, setResponseText] = useState({});
  const [updatingId, setUpdatingId] = useState("");

  const [reports, setReports] = useState(null);
  const [reportLoading, setReportLoading] = useState(true);
  const [reportError, setReportError] = useState("");

  // Dashboard statistics
  const totalCount = grievances.length;

  const pendingCount = grievances.filter((g) =>
    ["Submitted", "Under Review", "In Progress"].includes(g.status)
  ).length;

  const resolvedCount = grievances.filter(
    (g) => g.status === "Resolved"
  ).length;

  const rejectedCount = grievances.filter(
    (g) => g.status === "Rejected"
  ).length;

  // Fetch all grievances
  const fetchGrievances = async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API}/grievances/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load grievances.");
      }

      setGrievances(data.grievances || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch reports
  const fetchReports = async () => {
    try {
      setReportLoading(true);
      setReportError("");

      const response = await fetch(`${API}/reports`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load reports.");
      }

      setReports(data);
    } catch (error) {
      setReportError(error.message);
    } finally {
      setReportLoading(false);
    }
  };

  // Download PDF report
  const downloadPDF = () => {
    if (grievances.length === 0) {
      alert("No grievance data available to download.");
      return;
    }

    const doc = new jsPDF();

    const total = grievances.length;
    const resolved = grievances.filter(
      (g) => g.status === "Resolved"
    ).length;
    const rejected = grievances.filter(
      (g) => g.status === "Rejected"
    ).length;
    const pending = total - resolved - rejected;

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("STUDENT GRIEVANCE PORTAL", 105, 18, {
      align: "center"
    });

    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text("College Administration Report", 105, 26, {
      align: "center"
    });

    doc.setFontSize(10);
    doc.text(
      `Generated Date: ${new Date().toLocaleDateString()}`,
      14,
      38
    );

    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.text("Grievance Summary", 14, 50);

    autoTable(doc, {
      startY: 55,
      head: [["Total", "Pending", "Resolved", "Rejected"]],
      body: [[total, pending, resolved, rejected]],
      theme: "grid",
      styles: {
        halign: "center",
        fontSize: 10
      }
    });

    const tableStartY = doc.lastAutoTable.finalY + 15;

    doc.text("Grievance Details", 14, tableStartY);

    autoTable(doc, {
      startY: tableStartY + 5,
      head: [[
        "Grievance ID",
        "Student",
        "Category",
        "Priority",
        "Status",
        "Date"
      ]],
      body: grievances.map((g) => [
        g.grievanceId || "N/A",
        g.student?.name || "Unknown",
        g.category || "N/A",
        g.priority || "N/A",
        g.status || "N/A",
        g.createdAt
          ? new Date(g.createdAt).toLocaleDateString()
          : "N/A"
      ]),
      theme: "striped",
      styles: {
        fontSize: 8,
        cellPadding: 3,
        overflow: "linebreak"
      },
      margin: {
        left: 14,
        right: 14
      }
    });

    const pageCount = doc.internal.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(9);
      doc.text(`Page ${i} of ${pageCount}`, 105, 290, {
        align: "center"
      });
    }

    doc.save("Student_Grievance_Report.pdf");
  };

  // Download Excel report
  const downloadExcel = () => {
    if (grievances.length === 0) {
      alert("No grievance data available to download.");
      return;
    }

    const total = grievances.length;
    const resolved = grievances.filter(
      (g) => g.status === "Resolved"
    ).length;
    const rejected = grievances.filter(
      (g) => g.status === "Rejected"
    ).length;
    const pending = total - resolved - rejected;

    const workbook = XLSX.utils.book_new();

    const summaryData = [
      ["STUDENT GRIEVANCE PORTAL"],
      ["Grievance Management Report"],
      ["Generated Date", new Date().toLocaleDateString()],
      [],
      ["Report Summary", "Count"],
      ["Total Grievances", total],
      ["Pending Grievances", pending],
      ["Resolved Grievances", resolved],
      ["Rejected Grievances", rejected]
    ];

    const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);

    summarySheet["!cols"] = [
      { wch: 28 },
      { wch: 20 }
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      summarySheet,
      "Summary"
    );

    const grievanceData = grievances.map((g) => ({
      "Grievance ID": g.grievanceId || "N/A",
      "Student Name": g.student?.name || "Unknown",
      "Student Email": g.student?.email || "N/A",
      "Student ID": g.student?.studentId || "N/A",
      "Title": g.title || "N/A",
      "Category": g.category || "N/A",
      "Priority": g.priority || "N/A",
      "Status": g.status || "N/A",
      "Description": g.description || "N/A",
      "Submission Date": g.createdAt
        ? new Date(g.createdAt).toLocaleDateString()
        : "N/A"
    }));

    const detailSheet = XLSX.utils.json_to_sheet(grievanceData);

    detailSheet["!cols"] = [
      { wch: 25 },
      { wch: 22 },
      { wch: 28 },
      { wch: 18 },
      { wch: 30 },
      { wch: 20 },
      { wch: 15 },
      { wch: 18 },
      { wch: 45 },
      { wch: 18 }
    ];

    XLSX.utils.book_append_sheet(
      workbook,
      detailSheet,
      "Grievance Details"
    );

    XLSX.writeFile(
      workbook,
      "Student_Grievance_Report.xlsx"
    );
  };

  // Load dashboard data
  useEffect(() => {
    if (token) {
      fetchGrievances();
      fetchReports();
    }
  }, [token]);

  // Update grievance status
  const handleStatusChange = async (id, status) => {
    try {
      setUpdatingId(id);
      setMessage("");

      const response = await fetch(
        `${API}/grievances/admin/${id}/status`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update status.");
      }

      setMessage("Grievance status updated successfully!");

      await fetchGrievances();
      await fetchReports();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdatingId("");
    }
  };

  // Submit admin response
  const handleResponseSubmit = async (id) => {
    const adminResponse = responseText[id]?.trim();

    if (!adminResponse) {
      setMessage("Please enter an admin response.");
      return;
    }

    try {
      setUpdatingId(id);
      setMessage("");

      const response = await fetch(
        `${API}/grievances/admin/${id}/respond`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ adminResponse })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit response.");
      }

      setMessage("Admin response submitted successfully!");

      setResponseText((previous) => ({
        ...previous,
        [id]: ""
      }));

      await fetchGrievances();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setUpdatingId("");
    }
  };

  // Search and filter grievances
  const filteredGrievances = grievances.filter((grievance) => {
    const search = searchTerm.toLowerCase();

    const matchesSearch =
      grievance.title?.toLowerCase().includes(search) ||
      grievance.grievanceId?.toLowerCase().includes(search) ||
      grievance.student?.name?.toLowerCase().includes(search) ||
      grievance.student?.email?.toLowerCase().includes(search) ||
      grievance.category?.toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "All" ||
      grievance.status === statusFilter;

    const matchesCategory =
      categoryFilter === "All" ||
      grievance.category === categoryFilter;

    const matchesPriority =
      priorityFilter === "All" ||
      grievance.priority === priorityFilter;

    const grievanceDate = grievance.createdAt
      ? new Date(grievance.createdAt)
      : null;

    const matchesStartDate =
      !startDate ||
      (grievanceDate &&
        grievanceDate >= new Date(`${startDate}T00:00:00`));

    const matchesEndDate =
      !endDate ||
      (grievanceDate &&
        grievanceDate <= new Date(`${endDate}T23:59:59.999`));

    return (
      matchesSearch &&
      matchesStatus &&
      matchesCategory &&
      matchesPriority &&
      matchesStartDate &&
      matchesEndDate
    );
  });

  // Calculate chart bar width
  const getBarWidth = (count, items) => {
    if (!items || items.length === 0) {
      return "0%";
    }

    const maxCount = Math.max(
      ...items.map((item) => Number(item.count) || 0)
    );

    if (maxCount === 0) {
      return "0%";
    }

    return `${(Number(count) / maxCount) * 100}%`;
  };

  // Format monthly report label
  const getMonthLabel = (item) => {
    const year = item._id?.year;
    const month = item._id?.month;

    if (!year || !month) return "Unknown";

    return new Date(year, month - 1).toLocaleString("en-US", {
      month: "short",
      year: "numeric"
    });
  };

  // Reusable report chart
  const renderReportChart = (title, items, color = "#4f46e5") => (
    <div className="dashboard-panel" style={{ flex: "1 1 300px" }}>
      <h3 style={{ marginBottom: "20px" }}>{title}</h3>

      {!items || items.length === 0 ? (
        <p>No data available.</p>
      ) : (
        items.map((item, index) => {
          const label = item._id || "Unknown";

          return (
            <div
              key={`${label}-${index}`}
              style={{ marginBottom: "18px" }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "7px",
                  gap: "10px"
                }}
              >
                <span>{label}</span>
                <strong>{item.count}</strong>
              </div>

              <div
                style={{
                  width: "100%",
                  height: "10px",
                  background: "#e5e7eb",
                  borderRadius: "10px",
                  overflow: "hidden"
                }}
              >
                <div
                  style={{
                    width: getBarWidth(item.count, items),
                    height: "100%",
                    background: color,
                    borderRadius: "10px",
                    transition: "width 0.4s ease"
                  }}
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="dashboard-page">

      {/* Header */}
      <header className="dashboard-header">
        <div className="brand">
          <div className="brand-icon">SG</div>

          <div>
            <h2>Student Grievance Portal</h2>
            <p>Administration Panel</p>
          </div>
        </div>

        <button className="logout-btn" onClick={onLogout}>
          Logout
        </button>
      </header>

      <main className="dashboard-content">

        {/* Welcome section */}
        <div className="dashboard-welcome">
          <div>
            <p className="dashboard-label">ADMIN DASHBOARD</p>
            <h1>Welcome, {user?.name || "Administrator"}!</h1>
            <p>Manage, review and respond to student grievances.</p>
          </div>

          <div className="student-avatar">A</div>
        </div>

        {/* Success and error messages */}
        {message && (
          <div className="message dashboard-message">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {/* Dashboard statistics */}
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <div className="card-icon blue">▤</div>
            <p>Total Grievances</p>
            <h2>{totalCount}</h2>
            <span>All submitted complaints</span>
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

          <div className="dashboard-card">
            <div className="card-icon orange">!</div>
            <p>Rejected</p>
            <h2>{rejectedCount}</h2>
            <span>Rejected complaints</span>
          </div>
        </div>

        {/* Reports and analytics */}
        <section style={{ marginTop: "30px" }}>
          <div className="dashboard-panel">

            <div className="panel-heading-row">
              <div>
                <h2>Reports & Analytics</h2>
                <p className="panel-description">
                  Analyse grievance statistics and monthly reports.
                </p>
              </div>

              <button
                className="submit-btn"
                onClick={fetchReports}
                disabled={reportLoading}
              >
                {reportLoading ? "Loading..." : "Refresh Reports"}
              </button>
            </div>

            {reportLoading ? (
              <div className="empty-state">
                <h3>Loading reports...</h3>
              </div>
            ) : reportError ? (
              <div className="empty-state">
                <h3>Unable to load reports</h3>
                <p>{reportError}</p>
                <p>
                  Please make sure you are logged in with an administrator
                  account.
                </p>
              </div>
            ) : reports ? (
              <>
                <div
                  className="dashboard-cards"
                  style={{ marginTop: "20px" }}
                >
                  <div className="dashboard-card">
                    <p>Total Reports</p>
                    <h2>{reports.summary?.total ?? 0}</h2>
                    <span>Total grievances</span>
                  </div>

                  <div className="dashboard-card">
                    <p>Pending</p>
                    <h2>{reports.summary?.pending ?? 0}</h2>
                    <span>Awaiting resolution</span>
                  </div>

                  <div className="dashboard-card">
                    <p>Resolved</p>
                    <h2>{reports.summary?.resolved ?? 0}</h2>
                    <span>Completed grievances</span>
                  </div>

                  <div className="dashboard-card">
                    <p>Rejected</p>
                    <h2>{reports.summary?.rejected ?? 0}</h2>
                    <span>Rejected grievances</span>
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "20px",
                    marginTop: "25px"
                  }}
                >
                  {renderReportChart(
                    "Grievances by Status",
                    reports.byStatus,
                    "#4f46e5"
                  )}

                  {renderReportChart(
                    "Grievances by Category",
                    reports.byCategory,
                    "#0891b2"
                  )}

                  {renderReportChart(
                    "Grievances by Priority",
                    reports.byPriority,
                    "#d97706"
                  )}
                </div>

                {/* Monthly report */}
                <div
                  className="dashboard-panel"
                  style={{ marginTop: "20px" }}
                >
                  <h3 style={{ marginBottom: "20px" }}>
                    Monthly Grievance Report
                  </h3>

                  {!reports.monthly || reports.monthly.length === 0 ? (
                    <p>No monthly report data available.</p>
                  ) : (
                    reports.monthly.map((item, index) => (
                      <div
                        key={`${item._id?.year}-${item._id?.month}-${index}`}
                        style={{ marginBottom: "18px" }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: "7px"
                          }}
                        >
                          <span>{getMonthLabel(item)}</span>
                          <strong>{item.count}</strong>
                        </div>

                        <div
                          style={{
                            width: "100%",
                            height: "12px",
                            background: "#e5e7eb",
                            borderRadius: "10px",
                            overflow: "hidden"
                          }}
                        >
                          <div
                            style={{
                              width: getBarWidth(
                                item.count,
                                reports.monthly
                              ),
                              height: "100%",
                              background: "#16a34a",
                              borderRadius: "10px"
                            }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <h3>No report data available</h3>
              </div>
            )}
          </div>
        </section>

        {/* Grievance management */}
        <section className="dashboard-panel">

          <div className="panel-heading-row">
            <div>
              <h2>Grievance Management</h2>
              <p className="panel-description">
                View and manage all student complaints.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap: "wrap"
              }}
            >
              <button
                className="submit-btn"
                onClick={fetchGrievances}
                disabled={loading}
              >
                {loading ? "Loading..." : "Refresh Grievances"}
              </button>

              <button className="submit-btn" onClick={downloadPDF}>
                Download PDF
              </button>

              <button className="submit-btn" onClick={downloadExcel}>
                Download Excel
              </button>
            </div>
          </div>

          {/* Search and filters */}
          <div className="grievance-filters">
            <input
              type="text"
              placeholder="Search by ID, title, student or category..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Submitted">Submitted</option>
              <option value="Under Review">Under Review</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>

              {[...new Set(
                grievances.map((g) => g.category).filter(Boolean)
              )].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
            >
              <option value="All">All Priorities</option>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>

            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Start date"
            />

            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="End date"
            />

            <button
              type="button"
              className="submit-btn"
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("All");
                setCategoryFilter("All");
                setPriorityFilter("All");
                setStartDate("");
                setEndDate("");
              }}
            >
              Clear Filters
            </button>
          </div>

          {/* Results count */}
          <div
            style={{
              marginTop: "18px",
              marginBottom: "18px",
              padding: "14px 18px",
              background: "#f1f5f9",
              borderRadius: "8px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px"
            }}
          >
            <strong>Filtered Grievance Results</strong>

            <span>
              Showing {filteredGrievances.length} of {grievances.length} grievances
            </span>
          </div>

          {/* Grievance list */}
          {loading ? (
            <div className="empty-state">
              <h3>Loading grievances...</h3>
            </div>
          ) : filteredGrievances.length === 0 ? (
            <div className="empty-state">
              <h3>No grievances found</h3>
              <p>Try changing your search or filter.</p>
            </div>
          ) : (
            <div className="grievance-list">

              {filteredGrievances.map((grievance) => (
                <article
                  className="grievance-item"
                  key={grievance._id}
                  style={{
                    padding: "22px",
                    marginBottom: "22px",
                    border: "1px solid #e2e8f0",
                    borderRadius: "12px",
                    background: "#ffffff"
                  }}
                >

                  {/* Grievance heading */}
                  <div
                    className="grievance-item-heading"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                      flexWrap: "wrap",
                      gap: "12px"
                    }}
                  >
                    <div>
                      <p className="grievance-id">
                        Grievance ID: {grievance.grievanceId || "Not assigned"}
                      </p>

                      <h3>{grievance.title || "Untitled Grievance"}</h3>
                    </div>

                    <span
                      className={`status-badge ${grievance.status
                        ?.toLowerCase()
                        .replaceAll(" ", "-")}`}
                    >
                      {grievance.status || "Unknown"}
                    </span>
                  </div>

                  {/* Complaint description */}
                  <div
                    style={{
                      marginTop: "20px",
                      padding: "16px",
                      background: "#f8fafc",
                      borderRadius: "8px"
                    }}
                  >
                    <h4>Complaint Description</h4>

                    <p style={{ marginTop: "8px", lineHeight: "1.6" }}>
                      {grievance.description || "No description provided."}
                    </p>
                  </div>

                  {/* Student information */}
                  <div style={{ marginTop: "20px" }}>
                    <h4>Student Information</h4>

                    <div
                      className="grievance-meta"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                        gap: "12px",
                        marginTop: "12px"
                      }}
                    >
                      <span>
                        <strong>Student Name:</strong>{" "}
                        {grievance.student?.name || "Unknown"}
                      </span>

                      <span>
                        <strong>Email:</strong>{" "}
                        {grievance.student?.email || "N/A"}
                      </span>

                      <span>
                        <strong>Student ID:</strong>{" "}
                        {grievance.student?.studentId || "N/A"}
                      </span>

                      <span>
                        <strong>Category:</strong>{" "}
                        {grievance.category || "N/A"}
                      </span>

                      <span>
                        <strong>Priority:</strong>{" "}
                        {grievance.priority || "N/A"}
                      </span>

                      <span>
                        <strong>Submission Date:</strong>{" "}
                        {grievance.createdAt
                          ? new Date(grievance.createdAt).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </div>
                  </div>

                  {/* Student attachment */}
                  <div style={{ marginTop: "20px" }}>
                    <h4>Student Attachment</h4>

                    {grievance.attachment ? (
                      <a
                        href={`http://localhost:5000${grievance.attachment}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: "inline-block",
                          marginTop: "10px"
                        }}
                      >
                        View / Download Attachment
                      </a>
                    ) : (
                      <p style={{ marginTop: "8px" }}>
                        No attachment submitted.
                      </p>
                    )}
                  </div>

                  {/* Status update */}
                  <div
                    className="admin-control"
                    style={{
                      marginTop: "22px",
                      paddingTop: "18px",
                      borderTop: "1px solid #e2e8f0"
                    }}
                  >
                    <label>Update Grievance Status</label>

                    <select
                      value={grievance.status || "Submitted"}
                      disabled={updatingId === grievance._id}
                      onChange={(e) =>
                        handleStatusChange(
                          grievance._id,
                          e.target.value
                        )
                      }
                    >
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>

                  {/* Previous admin response */}
                  <div style={{ marginTop: "20px" }}>
                    <h4>Admin Response</h4>

                    {grievance.adminResponse ? (
                      <div
                        className="admin-response"
                        style={{
                          marginTop: "10px",
                          padding: "14px",
                          background: "#f0fdf4",
                          borderRadius: "8px"
                        }}
                      >
                        <strong>Previous Response:</strong>
                        <p style={{ marginTop: "8px" }}>
                          {grievance.adminResponse}
                        </p>
                      </div>
                    ) : (
                      <p style={{ marginTop: "8px" }}>
                        No response has been submitted yet.
                      </p>
                    )}
                  </div>

                  {/* Submit new admin response */}
                  <div className="admin-control" style={{ marginTop: "18px" }}>
                    <label>Write Admin Response</label>

                    <textarea
                      rows="3"
                      placeholder="Enter your response to the student..."
                      value={responseText[grievance._id] || ""}
                      onChange={(e) =>
                        setResponseText((previous) => ({
                          ...previous,
                          [grievance._id]: e.target.value
                        }))
                      }
                    />

                    <button
                      className="submit-btn"
                      disabled={updatingId === grievance._id}
                      onClick={() =>
                        handleResponseSubmit(grievance._id)
                      }
                    >
                      {updatingId === grievance._id
                        ? "Updating..."
                        : "Submit Response"}
                    </button>
                  </div>

                </article>
              ))}

            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
