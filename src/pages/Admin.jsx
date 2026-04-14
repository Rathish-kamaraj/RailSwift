import React, { useEffect, useState } from 'react';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useNotification } from '../context/NotificationContext';

const Admin = () => {
  const [stats, setStats] = useState({ totalBookings: 0, revenue: 0, activeTrains: 0 });
  const { showToast } = useNotification();

  useEffect(() => {
    fetch('http://localhost:5000/api/admin/stats')
      .then(res => res.json())
      .then(data => setStats(data))
      .catch(err => console.error("Admin stats fetch error:", err));
  }, []);

  const handleAddTrain = (e) => {
    e.preventDefault();
    // Simulate API call for adding train
    showToast('Train added to inventory successfully!', 'success');
    setStats(prev => ({ ...prev, activeTrains: prev.activeTrains + 1 }));
    e.target.reset();
  };

  return (
    <div style={{ display: 'flex', gap: '2rem' }} className="animate-fade-in">
      <div style={{ width: '250px', backgroundColor: 'var(--bg-card)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
        <h3 style={{ marginBottom: '2rem', color: 'var(--text-dark)' }}>Admin Panel</h3>
        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <li style={{ color: 'var(--primary-blue)', fontWeight: 500, cursor: 'pointer' }}>Dashboard</li>
          <li style={{ color: 'var(--text-light)', cursor: 'pointer' }}>Manage Trains</li>
          <li style={{ color: 'var(--text-light)', cursor: 'pointer' }}>All Bookings</li>
          <li style={{ color: 'var(--text-light)', cursor: 'pointer' }}>Users</li>
        </ul>
      </div>
      
      <div style={{ flex: 1 }}>
        <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>Dashboard Overview</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          <Card>
            <p style={{ color: 'var(--text-light)' }}>Total Bookings</p>
            <h2 style={{ color: 'var(--primary-blue)', fontSize: '2rem' }}>{stats.totalBookings}</h2>
          </Card>
          <Card>
            <p style={{ color: 'var(--text-light)' }}>Total Revenue</p>
            <h2 style={{ color: 'var(--success)', fontSize: '2rem' }}>₹{stats.revenue.toLocaleString()}</h2>
          </Card>
          <Card>
            <p style={{ color: 'var(--text-light)' }}>Active Trains</p>
            <h2 style={{ color: 'var(--warning)', fontSize: '2rem' }}>{stats.activeTrains}</h2>
          </Card>
        </div>

        <Card>
          <h3>Add New Train</h3>
          <div style={{ marginTop: '1rem' }}>
            <form onSubmit={handleAddTrain} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
              <FormInput label="Train Name" placeholder="e.g. Rajdhani Express" required />
              <FormInput label="Train Number" placeholder="e.g. 12952" required type="number" />
              <FormInput label="Source Station" placeholder="e.g. NDLS" required />
              <FormInput label="Destination Station" placeholder="e.g. BCT" required />
              <div style={{ gridColumn: 'span 2' }}>
                <Button type="submit">Submit to Inventory</Button>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Admin;
