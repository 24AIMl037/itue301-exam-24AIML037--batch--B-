import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  // Live estimated charge calculated directly during render (not stored in separate state)
  const numericWeight = Number(weightKg);
  const isValidWeight = !Number.isNaN(numericWeight) && numericWeight >= 0.1 && numericWeight <= 30;
  const baseCharge = 50 + 20 * (isValidWeight ? numericWeight : 0);
  const estimatedCharge = isValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.hubs)) {
          setHubs(data.hubs);
          const firstActive = data.hubs.find((h) => h.isOperational);
          if (firstActive) {
            setOriginHubId(firstActive._id);
          } else if (data.hubs[0]) {
            setOriginHubId(data.hubs[0]._id);
          }
        }
      } catch {
        setError('Unable to load dispatch hubs. Please refresh the page.');
      } finally {
        setHubsLoading(false);
      }
    };

    fetchHubs();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (response.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to book parcel');
      }

      setBookedParcel(data.parcel);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      setError(err.message || 'Could not complete parcel booking');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Select an operational origin hub, enter parcel weight (0.1–30 kg), and get an instant fare estimate.
          </p>
        </div>
      </div>

      <div className="booking-layout">
        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}

          {bookedParcel && (
            <div className="alert alert-success">
              <strong>Parcel Booked!</strong> Tracking ID:{' '}
              <span className="mono">{bookedParcel.trackingId}</span> (Parcel ID:{' '}
              <span className="mono">{bookedParcel._id}</span>) — Charge: ₹{bookedParcel.charge}.{' '}
              <Link to="/my-parcels" className="inline-link">
                View in My Parcels
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="originHubId">Origin Hub</label>
              <select
                id="originHubId"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                {hubsLoading && <option value="">Loading hubs...</option>}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '' : '[Inactive]'}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Jaipur"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="weightKg">Weight (kg)</label>
                <input
                  id="weightKg"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="serviceType">Service Type</label>
                <select
                  id="serviceType"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard (1.0x)</option>
                  <option value="express">Express (1.5x)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || hubsLoading || !isValidWeight}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <aside className="card summary-card">
          <h2>Fare Estimate</h2>
          <p className="summary-formula">
            Formula: ₹50 base + ₹20 × weight (kg)
            {serviceType === 'express' ? ' × 1.5 (Express)' : ''}
          </p>

          <div className="summary-row">
            <span>Weight</span>
            <strong>{isValidWeight ? `${numericWeight} kg` : 'Enter 0.1–30 kg'}</strong>
          </div>
          <div className="summary-row">
            <span>Service</span>
            <strong className="capitalize">{serviceType}</strong>
          </div>
          <div className="summary-total">
            <span>Estimated Charge</span>
            <span className="total-amount">₹{estimatedCharge}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
