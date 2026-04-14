import React, { useState } from 'react';
import Card from '../components/Card';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import { useNotification } from '../context/NotificationContext';

const PnrStatus = () => {
  const [pnr, setPnr] = useState('');
  const [status, setStatus] = useState(null);
  const { showToast } = useNotification();

  const checkStatus = (e) => {
    e.preventDefault();
    if (!/^\d{10}$/.test(pnr)) {
      showToast('PNR must be exactly 10 digits long', 'error');
      return;
    }
      // Mock status check
    // Mock status check
    setStatus({
      pnr,
      train: 'Rajdhani Express (12952)',
      date: '15 Oct 2026',
      passenger: 'Rathish',
      status: 'CONFIRMED',
      seat: 'B4 - 23',
      board: 'Platform 4',
      chartStatus: 'Chart Prepared'
    });
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center' }} className="animate-fade-in">
      <h2 style={{ marginBottom: '1rem', color: 'var(--primary-blue)' }}>Check PNR Status</h2>
      <p style={{ color: 'var(--text-light)', marginBottom: '2rem' }}>
        Enter your 10-digit PNR number to check current reservation status
      </p>

      <Card>
        <form onSubmit={checkStatus} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '2rem' }}>
          <div style={{ flex: 1, textAlign: 'left' }}>
            <FormInput 
              label="PNR Number" 
              placeholder="Enter 10 digit PNR" 
              value={pnr}
              onChange={(e) => setPnr(e.target.value)}
              required
            />
          </div>
          <Button type="submit" style={{ marginBottom: '1rem' }}>Check Status</Button>
        </form>

        {status && (
          <div className="animate-fade-in" style={{ textAlign: 'left', background: 'var(--bg-main)', padding: '1.5rem', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
              <div>
                <span style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>Status</span>
                <h3 style={{ color: 'var(--success)' }}>{status.status}</h3>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>Current Coach/Seat</span>
                <h3>{status.seat}</h3>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem', background: '#f8fafc', padding: '1rem', borderRadius: '8px' }}>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Boarding Platform</p>
                <p style={{ fontWeight: 'bold' }}>{status.board}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Chart Status</p>
                <p style={{ fontWeight: 'bold' }}>{status.chartStatus}</p>
              </div>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default PnrStatus;
