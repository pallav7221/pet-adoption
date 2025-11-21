import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { getMyApplications, deleteApplication } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './UserDashboard.css';

const UserDashboard = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const loaderRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchApplications();
  }, [page, limit]);

  // IntersectionObserver for infinite scroll
  useEffect(() => {
    const node = loaderRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const first = entries[0];
        if (first.isIntersecting && !loadingMore && !loading) {
          setPage((p) => (p < totalPages ? p + 1 : p));
        }
      },
      { root: null, rootMargin: '200px', threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loaderRef.current, loadingMore, loading, totalPages]);

  const fetchApplications = async () => {
    try {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);

      const res = await getMyApplications({ page, limit });
      const payload = res.data;

      // Support different response shapes and extract apps and pages
      let apps = [];
      let pages = 1;

      if (Array.isArray(payload)) {
        apps = payload;
        pages = 1;
      } else if (Array.isArray(payload.applications)) {
        apps = payload.applications;
        pages = payload.totalPages || payload.pages || 1;
      } else if (Array.isArray(payload.docs)) {
        apps = payload.docs;
        pages = payload.totalPages || payload.pages || 1;
      } else if (Array.isArray(payload.data)) {
        apps = payload.data;
        pages = payload.totalPages || payload.pages || 1;
      }

      setTotalPages(pages);

      if (page === 1) setApplications(apps);
      else setApplications((prev) => [...prev, ...apps]);

      setLoading(false);
      setLoadingMore(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch applications');
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleDeleteApplication = async (id) => {
    if (!window.confirm('Are you sure you want to delete this application?')) {
      return;
    }

    try {
      await deleteApplication(id);
      setApplications(applications.filter(app => app._id !== id));
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete application');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return 'status-pending';
      case 'Approved':
        return 'status-approved';
      case 'Rejected':
        return 'status-rejected';
      default:
        return '';
    }
  };

  if (loading) {
    return <div className="loading">Loading your applications...</div>;
  }

  return (
    <div className="user-dashboard">
      <div className="container">
        <div className="dashboard-header">
          <h1>My Dashboard</h1>
          <p>Welcome back, {user.name}!</p>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="dashboard-content">
          <div className="user-info-card">
            <h2>Profile Information</h2>
            <div className="info-item">
              <strong>Name:</strong> {user.name}
            </div>
            <div className="info-item">
              <strong>Email:</strong> {user.email}
            </div>
            {user.phone && (
              <div className="info-item">
                <strong>Phone:</strong> {user.phone}
              </div>
            )}
            {user.address && (
              <div className="info-item">
                <strong>Address:</strong> {user.address}
              </div>
            )}
          </div>

          <div className="applications-section">
            <h2>My Adoption Applications</h2>
            
            {applications.length === 0 ? (
              <div className="no-applications">
                <p>You haven't applied for any pets yet.</p>
                <Link to="/" className="btn btn-primary">
                  Browse Available Pets
                </Link>
              </div>
            ) : (
              <>
                <div className="applications-list">
                  {applications.map((application) => (
                  <div key={application._id} className="application-card">
                    <div className="application-pet-info">
                      <img
                        src={application.pet.image}
                        alt={application.pet.name}
                        className="application-pet-image"
                      />
                      <div className="application-details">
                        <h3>{application.pet.name}</h3>
                        <p className="pet-breed">
                          {application.pet.species} - {application.pet.breed}
                        </p>
                        <p className="application-date">
                          Applied on: {new Date(application.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    <div className="application-status-section">
                      <span className={`status-badge ${getStatusColor(application.status)}`}>
                        {application.status}
                      </span>
                      
                      {application.status === 'Pending' && (
                        <div className="application-actions">
                          <Link
                            to={`/pets/${application.pet._id}`}
                            className="btn btn-view-small"
                          >
                            View Pet
                          </Link>
                          <button
                            onClick={() => handleDeleteApplication(application._id)}
                            className="btn btn-delete-small"
                          >
                            Cancel
                          </button>
                        </div>
                      )}

                      {application.status === 'Approved' && (
                        <div className="approval-message">
                          <p>🎉 Congratulations! Your application has been approved.</p>
                        </div>
                      )}

                      {application.status === 'Rejected' && application.adminNotes && (
                        <div className="rejection-message">
                          <p><strong>Admin Notes:</strong> {application.adminNotes}</p>
                        </div>
                      )}
                    </div>

                    <div className="application-message">
                      <strong>Your Message:</strong>
                      <p>{application.message}</p>
                    </div>
                  </div>
                ))}
                </div>
                <div ref={loaderRef} className="loader">
                  {loadingMore && <div className="loading">Loading more...</div>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;

