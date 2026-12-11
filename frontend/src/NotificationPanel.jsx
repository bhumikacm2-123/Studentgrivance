
import { useState, useEffect } from "react";

const API = "http://localhost:5000/api";

function NotificationPanel({ token }) {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API}/notifications`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load notifications.");
      }

      setNotifications(data.notifications || []);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token]);

  const markAsRead = async (id) => {
    try {
      const response = await fetch(
        `${API}/notifications/${id}/read`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to mark as read.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item._id === id ? { ...item, isRead: true } : item
        )
      );
    } catch (error) {
      setMessage(error.message);
    }
  };

  const unreadCount = notifications.filter(
    (item) => !item.isRead
  ).length;

  return (
    <section className="notification-panel">
      <div className="notification-heading">
        <div>
          <h2>Notifications</h2>
          <p>
            You have {unreadCount} unread notification(s).
          </p>
        </div>

        <button onClick={fetchNotifications}>
          Refresh
        </button>
      </div>

      {message && <p className="notification-error">{message}</p>}

      {loading ? (
        <p>Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <div className="notification-empty">
          <h3>No notifications yet</h3>
          <p>Admin updates will appear here.</p>
        </div>
      ) : (
        <div className="notification-list">
          {notifications.map((item) => (
            <article
              key={item._id}
              className={`notification-item ${
                item.isRead ? "read" : "unread"
              }`}
            >
              <div>
                <strong>{item.type}</strong>

                <p>{item.message}</p>

                <small>
                  {new Date(item.createdAt).toLocaleString()}
                </small>

                {item.grievance?.grievanceId && (
                  <p>
                    Grievance ID: {item.grievance.grievanceId}
                  </p>
                )}
              </div>

              {!item.isRead && (
                <button onClick={() => markAsRead(item._id)}>
                  Mark as read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default NotificationPanel;
