import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [cacheHeader, setCacheHeader] = useState('');
  const [hubMessage, setHubMessage] = useState('');
  const [hubError, setHubError] = useState('');

  const [parcelId, setParcelId] = useState('');
  const [nextStatus, setNextStatus] = useState('in-transit');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadHubs = async () => {
    setLoadingHubs(true);
    setHubError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/hubs`);
      const xCache = response.headers.get('X-Cache');
      if (xCache) setCacheHeader(xCache);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to fetch hubs');
      setHubs(data.hubs || []);
    } catch (err) {
      setHubError(err.message || 'Unable to load hubs');
    } finally {
      setLoadingHubs(false);
    }
  };

  useEffect(() => {
    loadHubs();
  }, []);

  const handleToggleHub = async (hub) => {
    setHubMessage('');
    setHubError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isOperational: !hub.isOperational }),
      });

      if (response.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update hub');

      setHubs((prev) => prev.map((item) => (item._id === hub._id ? data.hub : item)));
      setHubMessage(
        `Updated "${data.hub.name}" to ${data.hub.isOperational ? 'Operational' : 'Inactive'} (hub cache invalidated).`
      );
    } catch (err) {
      setHubError(err.message || 'Could not update hub');
    }
  };

  const handleUpdateParcelStatus = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setStatusError('');
    setUpdatingStatus(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${parcelId.trim()}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (response.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update parcel status');

      setStatusMessage(
        `Parcel ${data.parcel.trackingId} moved to "${data.parcel.status}".`
      );
      setParcelId('');
    } catch (err) {
      setStatusError(err.message || 'Unable to update parcel status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Manage dispatch hubs and advance parcel delivery stages.
          </p>
        </div>
        {cacheHeader && (
          <span className="cache-pill">Hubs X-Cache: {cacheHeader}</span>
        )}
      </div>

      <div className="agent-grid">
        <div className="card">
          <div className="card-header-row">
            <h2>Hub Operations</h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={loadHubs}>
              Refresh Hubs
            </button>
          </div>

          {hubMessage && <div className="alert alert-success">{hubMessage}</div>}
          {hubError && <div className="alert alert-error">{hubError}</div>}

          {loadingHubs ? (
            <p>Loading hubs...</p>
          ) : (
            <div className="hub-list">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <div className="hub-sub">
                      {hub.city} — {hub.pincode}
                    </div>
                  </div>
                  <div className="hub-actions">
                    <span
                      className={`status-badge ${
                        hub.isOperational ? 'status-delivered' : 'status-cancelled'
                      }`}
                    >
                      {hub.isOperational ? 'Operational' : 'Inactive'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleToggleHub(hub)}
                    >
                      {hub.isOperational ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2>Advance Parcel Status</h2>
          <p className="page-subtitle">
            Allowed forward sequence: booked → in-transit → out-for-delivery → delivered
          </p>

          {statusMessage && <div className="alert alert-success">{statusMessage}</div>}
          {statusError && <div className="alert alert-error">{statusError}</div>}

          <form onSubmit={handleUpdateParcelStatus} className="form-stack">
            <div className="form-group">
              <label htmlFor="parcelId">Parcel ID (MongoDB _id)</label>
              <input
                id="parcelId"
                type="text"
                value={parcelId}
                onChange={(e) => setParcelId(e.target.value)}
                placeholder="Paste parcel _id"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="nextStatus">Next Status</label>
              <select
                id="nextStatus"
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value)}
              >
                <option value="in-transit">in-transit</option>
                <option value="out-for-delivery">out-for-delivery</option>
                <option value="delivered">delivered</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" disabled={updatingStatus}>
              {updatingStatus ? 'Updating...' : 'Update Parcel Status'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
