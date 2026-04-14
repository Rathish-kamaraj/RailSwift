import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import Card from '../components/Card';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const Bookings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useNotification();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelTarget, setCancelTarget] = useState(null);

  const fetchBookings = async () => {
    try {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const res = await fetch(`http://localhost:5000/api/bookings/my?userId=${user.id}`);
      if (!res.ok) throw new Error('API down');
      const data = await res.json();
      setBookings(data);
    } catch (e) {
      console.warn("Backend error, relying on local storage", e);
      const localData = JSON.parse(localStorage.getItem('railswiftBookings') || '[]');
      // Filter local bookings for current user just in case
      const userBookings = localData.filter(b => b.userId === user?.id || !b.userId);
      setBookings(userBookings.reverse());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, [user]);

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    const pnr = cancelTarget;
    setCancelTarget(null);
    try {
      showToast('Processing cancellation...', 'info');
      const res = await fetch(`http://localhost:5000/api/bookings/cancel/${pnr}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${data.message}. Refund of ₹${data.refundAmount} processed.`, 'success');
        fetchBookings(); // refresh UI
      } else {
        showToast(data.error || 'Failed to cancel', 'error');
      }
    } catch (e) {
      showToast('Server error during cancellation', 'error');
    }
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '4rem' }}>Loading flights & bookings...</div>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }} className="animate-fade-in">

      {cancelTarget && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <Card style={{ maxWidth: '400px', width: '90%', textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Cancel Ticket?</h3>
            <p style={{ color: 'var(--text-dark)', marginBottom: '2rem' }}>Are you sure you want to cancel PNR: <strong>{cancelTarget}</strong>? Refund will be securely added to your wallet.</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <Button variant="outline" onClick={() => setCancelTarget(null)}>No, Keep Ticket</Button>
              <Button variant="primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }} onClick={confirmCancel}>Yes, Cancel Now</Button>
            </div>
          </Card>
        </div>
      )}

      <h2 style={{ marginBottom: '2rem', color: 'var(--text-dark)' }}>My Bookings Dashboard</h2>
      
      {bookings.length === 0 ? (
        <Card style={{ textAlign: 'center' }}>
          <p className="text-light">You have no upcoming or past bookings.</p>
          <Button style={{ marginTop: '1rem' }} onClick={() => navigate('/')}>Book a Ticket</Button>
        </Card>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {bookings.map(booking => (
            <Card key={booking.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginBottom: '0.2rem' }}>PNR: {booking.pnr}</p>
                <h3 style={{ marginBottom: '0.5rem' }}>{booking.trainName} ({booking.trainNumber})</h3>
                <p style={{ color: 'var(--text-dark)', marginBottom: '0.25rem' }}>
                  <strong>{booking.fromStation} &rarr; {booking.toStation}</strong> &bull; {booking.departureTime} - {booking.arrivalTime}
                </p>
                <p style={{ color: 'var(--text-dark)' }}>
                  <strong>Coach/Seat:</strong> {booking.coachNumber}-{booking.seatNumber} &bull; <strong>Journey:</strong> {booking.journeyDate}
                </p>
                <p style={{ color: 'var(--text-dark)', marginTop: '0.25rem' }}>
                  <strong>Total Fare:</strong> ₹{booking.amount}
                  {booking.status === 'CANCELLED' && (
                    <span style={{ color: 'var(--success)', marginLeft: '0.8rem', fontSize: '0.9rem', fontWeight: 600 }}>
                      (Refund: ₹{booking.refundAmount || 0})
                    </span>
                  )}
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-light)', marginTop: '0.25rem' }}>
                  Booked On: {booking.createdAt ? new Date(booking.createdAt).toLocaleDateString() : new Date().toLocaleDateString()}
                </p>
              </div>
              
              <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '1rem', alignItems: 'flex-end' }}>
                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                  <div style={{ background: 'white', padding: '0.4rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                    <QRCodeCanvas 
                      value={JSON.stringify({
                        pnr: booking.pnr,
                        train: booking.trainNumber,
                        date: booking.journeyDate,
                        user: user?.name
                      })} 
                      size={64} 
                      level="L" 
                    />
                  </div>
                  <span style={{ 
                    padding: '0.3rem 0.8rem', 
                    borderRadius: '1rem', 
                    fontSize: '0.85rem', 
                    fontWeight: 600,
                    backgroundColor: booking.status === 'CONFIRMED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    color: booking.status === 'CONFIRMED' ? 'var(--success)' : 'var(--danger)'
                  }}>
                    {booking.status}
                  </span>
                </div>
                
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {booking.status === 'CONFIRMED' && (
                    <Button variant="outline" style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }} onClick={() => setCancelTarget(booking.pnr)}>
                      Cancel Ticket
                    </Button>
                  )}
                  <Button variant="primary" onClick={() => navigate(`/ticket?pnr=${booking.pnr}`)}>
                    View Ticket
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Bookings;
