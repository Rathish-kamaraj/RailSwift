import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useNotification } from '../context/NotificationContext';

const LocalBooking = () => {
  const navigate = useNavigate();
  const { showToast, showPushNotification } = useNotification();
  const [ticketCount, setTicketCount] = useState(1);
  const farePerTicket = 40; // Metro fixed fare logic

  const handleBookTicket = () => {
    showToast('Metro Ticket Generated!', 'success');
    showPushNotification('Metro Transaction', `₹${ticketCount * farePerTicket} debited. Ticket MTR-923184 generated.`, 'sms');
    navigate('/local-ticket');
  };

  return (
    <div style={{ maxWidth: '600px', margin: '2rem auto' }} className="animate-fade-in">
      <Card>
        <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', color: 'var(--text-dark)' }}>
          Metro / Local Ticket
        </h2>

        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem', margin: '2rem 0' }}>
          <Button variant="outline" onClick={() => setTicketCount(Math.max(1, ticketCount - 1))}> - </Button>
          <span style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--text-dark)' }}>{ticketCount}</span>
          <Button variant="outline" onClick={() => setTicketCount(Math.min(10, ticketCount + 1))}> + </Button>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '1rem', color: 'var(--text-light)' }}>
          Tickets
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', margin: '2rem 0', paddingTop: '1.5rem', display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '1.2rem', fontWeight: 600 }}>Total Fare:</span>
          <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--primary-blue)' }}>₹{ticketCount * farePerTicket}</span>
        </div>

        <Button className="w-full" onClick={handleBookTicket}>
          Proceed to Generate Ticket
        </Button>
      </Card>
    </div>
  );
};

export default LocalBooking;
