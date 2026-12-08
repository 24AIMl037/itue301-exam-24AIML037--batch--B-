import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    const fetchMyParcels = async () => {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`${API_URL}/api/v1/parcels/my`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.status === 401) {
          logout();
          navigate('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Request failed');
        }

        const data = await response.json();
        setParcels(data.parcels || []);
      } catch {
        setError('Unable to load your parcels. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchMyParcels();
  }, [token, logout, navigate]);

  const handleCancel = async (parcelId) => {
    setActionError('');
    try {
      const response = await fetch(`${API_URL}/api/v1/parcels/${parcelId}/cancel`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Unable to cancel parcel');
      }

      // Update state directly using the returned parcel without re-fetching everything
      setParcels((prev) =>
        prev.map((item) => (item._id === parcelId ? data.parcel : item))
      );
    } catch (err) {
      setActionError(err.message || 'Failed to cancel parcel');
    }
  };

  const filteredParcels =
    statusFilter === 'all'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">Track active shipments or cancel booked parcels.</p>
        </div>

        <div className="header-controls">
          <label htmlFor="statusFilter" className="sr-only">
            Filter by status
          </label>
          <select
            id="statusFilter"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Statuses</option>
            <option value="booked">Booked</option>
            <option value="in-transit">In Transit</option>
            <option value="out-for-delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <Link to="/book" className="btn btn-primary">
            + Book New Parcel
          </Link>
        </div>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {loading && (
        <div className="state-box">
          <div className="spinner" />
          <p>Loading your parcels...</p>
        </div>
      )}

      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="state-box">
          <p>
            {parcels.length === 0
              ? 'You have not booked any parcels yet.'
              : 'No parcels match the selected status filter.'}
          </p>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcel-grid">
          {filteredParcels.map((parcel) => (
            <div key={parcel._id} className="parcel-wrapper">
              <ParcelCard
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={() => handleCancel(parcel._id)}
              />
              <div className="parcel-meta-bar">
                <span>ID: <code className="mono">{parcel._id}</code></span>
                {parcel.originHubId?.name && <span>Origin: {parcel.originHubId.name}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
