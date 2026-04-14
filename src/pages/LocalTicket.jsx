import React from 'react';
import Card from '../components/Card';

const LocalTicket = () => {
  return (
    <div style={{ maxWidth: '400px', margin: '2rem auto' }} className="animate-fade-in ticket-page">
      <Card className="ticket-card" noPadding>
        <div className="ticket-header" style={{ background: 'var(--primary-blue)', color: 'white', padding: '1.5rem', textAlign: 'center' }}>
          <h2>Chennai Metro</h2>
          <p>Scan to Travel</p>
        </div>
        
        <div style={{ padding: '2rem', textAlign: 'center' }}>
          <div style={{ padding: '1rem', border: '2px dashed var(--border-color)', display: 'inline-block', marginBottom: '1.5rem' }}>
            <img src="https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=METRO-12048X09" alt="Metro QR Ticket" />
          </div>
          
          <h3 style={{ marginBottom: '0.5rem', color: 'var(--text-dark)' }}>Valid for 1 Trip</h3>
          <p style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>
            Source: <strong>Wimco Nagar</strong><br/>
            Destination: <strong>Central</strong>
          </p>
          <p style={{ color: 'var(--success)', marginTop: '1rem', fontWeight: 600 }}>Active - Scan at Gate</p>
        </div>
        
        <div className="ticket-footer" style={{ borderTop: '2px dashed var(--border-color)', padding: '1rem', textAlign: 'center', background: 'var(--bg-main)' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
            Ticket ID: MTR-923184<br />
            Purchased: {new Date().toLocaleDateString()}
          </p>
        </div>
      </Card>
    </div>
  );
};

export default LocalTicket;
