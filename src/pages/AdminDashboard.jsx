import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import { useNotification } from '../context/NotificationContext';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ totalBookings: 0, revenue: 0, activeTrains: 0, cancelledTickets: 0 });
  const [bookings, setBookings] = useState([]);
  const navigate = useNavigate();
  const { showToast } = useNotification();

  useEffect(() => {
    if (!localStorage.getItem('isAdmin')) {
      navigate('/auth');
      return;
    }
    
    fetchData();
  }, [navigate]);

  const fetchData = async () => {
    try {
      const statsRes = await fetch('http://localhost:5000/api/admin/stats');
      const statsData = await statsRes.json();
      setStats(statsData);

      const bookingsRes = await fetch('http://localhost:5000/api/admin/bookings');
      const bookingsData = await bookingsRes.json();
      setBookings(bookingsData);
    } catch (err) {
      console.error("Admin data fetch error:", err);
      showToast('Failed to fetch admin data', 'error');
    }
  };

  const handleCancel = async (pnr) => {
    if (!window.confirm(`Are you sure you want to cancel booking ${pnr}?`)) return;

    try {
      const res = await fetch(`http://localhost:5000/api/admin/cancel/${pnr}`, { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showToast('Booking cancelled successfully', 'success');
        fetchData(); // Refresh UI
      } else {
        showToast(data.error || 'Failed to cancel booking', 'error');
      }
    } catch (err) {
      console.error("Cancel error:", err);
      showToast('Backend error', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('isAdmin');
    navigate('/auth');
  };

  return (
    <div className="animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2 style={{ color: 'var(--text-dark)' }}>Admin Dashboard</h2>
        <Button onClick={handleLogout} variant="secondary">Admin Logout</Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem', marginBottom: '2.5rem' }}>
        <Card>
          <p style={{ color: 'var(--text-light)', marginBottom: '0.5rem' }}>Total Bookings</p>
          <h2 style={{ color: 'var(--primary-blue)', fontSize: '2rem' }}>{stats.totalBookings}</h2>
        </Card>
        <Card>
          <p style={{ color: 'var(--text-light)', marginBottom: '0.5rem' }}>Total Revenue</p>
          <h2 style={{ color: 'var(--success)', fontSize: '2rem' }}>₹{stats.revenue.toLocaleString()}</h2>
        </Card>
        <Card>
          <p style={{ color: 'var(--text-light)', marginBottom: '0.5rem' }}>Active Trains</p>
          <h2 style={{ color: 'var(--warning)', fontSize: '2rem' }}>{stats.activeTrains}</h2>
        </Card>
        <Card>
          <p style={{ color: 'var(--text-light)', marginBottom: '0.5rem' }}>Cancelled Tickets</p>
          <h2 style={{ color: '#dc3545', fontSize: '2rem' }}>{stats.cancelledTickets}</h2>
        </Card>
      </div>

      <Card>
        <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>All Bookings</h3>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-light)' }}>
                <th style={{ padding: '1rem', whiteSpace: 'nowrap' }}>PNR</th>
                <th style={{ padding: '1rem' }}>Train Name</th>
                <th style={{ padding: '1rem' }}>User Name</th>
                <th style={{ padding: '1rem' }}>Journey Date</th>
                <th style={{ padding: '1rem' }}>Status</th>
                <th style={{ padding: '1rem' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length > 0 ? bookings.map((b) => {
                let userName = "Unknown";
                try {
                  const passObj = JSON.parse(b.passengers);
                  if (passObj && passObj.length > 0) {
                    userName = passObj[0].name;
                  }
                } catch { } // ignore

                const isCancelled = b.status === 'CANCELLED';

                return (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                    <td style={{ padding: '1rem', fontWeight: '500' }}>{b.pnr}</td>
                    <td style={{ padding: '1rem' }}>{b.trainName} ({b.trainNumber})</td>
                    <td style={{ padding: '1rem' }}>{userName}</td>
                    <td style={{ padding: '1rem' }}>{b.journeyDate}</td>
                    <td style={{ padding: '1rem', fontWeight: 'bold', color: isCancelled ? '#dc3545' : '#28a745' }}>
                      {b.status}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <Button 
                        disabled={isCancelled} 
                        onClick={() => handleCancel(b.pnr)}
                        style={{ 
                          padding: '0.5rem 1rem', 
                          fontSize: '0.85rem',
                          backgroundColor: isCancelled ? '#ccc' : '#dc3545',
                          borderColor: isCancelled ? '#ccc' : '#dc3545',
                          color: '#fff'
                        }}
                      >
                        {isCancelled ? 'Cancelled' : 'Cancel'}
                      </Button>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan="6" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-light)' }}>
                    No bookings found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default AdminDashboard;
