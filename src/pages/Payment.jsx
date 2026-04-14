import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useNotification } from '../context/NotificationContext';
import { useAuth } from '../context/AuthContext';

const Payment = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast, showPushNotification } = useNotification();
  const { user } = useAuth();
  
  const [method, setMethod] = useState('card');
  const [success, setSuccess] = useState(false);

  // Inherited State Payload
  const checkoutAmount = location.state?.amount || 1620;
  const trainName = location.state?.trainName || 'Express Train';
  const trainNumber = location.state?.trainNumber || '';
  const fromStation = location.state?.fromStation || '';
  const toStation = location.state?.toStation || '';
  const departureTime = location.state?.departureTime || '';
  const arrivalTime = location.state?.arrivalTime || '';
  const seatNumber = location.state?.seatNumber || '';
  const coachNumber = location.state?.coachNumber || '';
  const passengers = location.state?.passengers || [];
  const journeyDate = location.state?.date || '';
  const lockSessionId = location.state?.lockSessionId || null;

  // Strict 5-minute backend lock timer mapper
  const [timeLeft, setTimeLeft] = useState(300);

  // Form State
  const [formData, setFormData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardName: '',
    upiId: '',
    walletNumber: '',
    promoCode: '',
    email: '',
    phone: ''
  });

  // Strict Validation States
  const [errors, setErrors] = useState({});
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    // If someone bypasses flow without a journey date
    if (!journeyDate) {
      showToast('Journey date missing! Please start your booking from Search.', 'error');
    }
  }, [journeyDate, showToast]);

  useEffect(() => {
    if (success) return; // Freeze timer
    if (timeLeft <= 0) {
      // Fire graceful unlock
      if (lockSessionId) {
         fetch('http://localhost:5000/api/seats/unlock', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ lockSessionId })
         }).catch(e => console.error(e));
      }
      showToast('Payment session expired. Your seat reservation has been released.', 'error');
      navigate(-1); // kick back to booking
      return;
    }
    const timerObj = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);
    return () => clearInterval(timerObj);
  }, [timeLeft, success, navigate, lockSessionId, showToast]);

  // Format Helper
  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Validation Engine
  const validateField = (name, value, currentMethod) => {
    let errorMsg = '';
    switch (name) {
      case 'cardNumber':
        if (currentMethod !== 'card') break;
        const rawCard = value.replace(/\s/g, '');
        if (!/^\d{16}$/.test(rawCard)) errorMsg = 'Exactly 16 digits required';
        break;
      case 'expiryDate':
        if (currentMethod !== 'card') break;
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(value)) {
          errorMsg = 'Format MM/YY required';
        } else {
          const [month, year] = value.split('/');
          const currentYear = new Date().getFullYear() % 100;
          const currentMonth = new Date().getMonth() + 1;
          const userYear = parseInt(year, 10);
          const userMonth = parseInt(month, 10);
          if (userYear < currentYear || (userYear === currentYear && userMonth < currentMonth)) {
            errorMsg = 'Card has expired';
          }
        }
        break;
      case 'cvv':
        if (currentMethod !== 'card') break;
        if (!/^\d{3}$/.test(value)) errorMsg = 'Exactly 3 digits required';
        break;
      case 'cardName':
        if (currentMethod !== 'card') break;
        if (!/^[a-zA-Z\s]{3,}$/.test(value)) errorMsg = 'Letters only, min 3 chars';
        break;
      case 'upiId':
        if (currentMethod === 'upi') {
          if (!/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{3,}$/.test(value)) errorMsg = 'Format: username@bank';
        }
        break;
      case 'walletNumber':
        if (currentMethod === 'wallet') {
          if (!/^\d{10}$/.test(value)) errorMsg = 'Valid 10 digit mobile required';
        }
        break;
      case 'email':
        if (!/^\S+@\S+\.\S+$/.test(value)) errorMsg = 'Valid email required';
        break;
      case 'phone':
        if (!/^\d{10}$/.test(value)) errorMsg = '10-digit mobile number required';
        break;
      default:
        break;
    }
    return errorMsg;
  };

  const handleInputChange = (e) => {
    const { id, value } = e.target;
    let formattedValue = value;

    // Card Specific Auto-Formatting
    if (id === 'cardNumber') {
      formattedValue = value.replace(/\D/g, '').substring(0, 16);
      formattedValue = formattedValue.replace(/(\d{4})/g, '$1 ').trim();
    } else if (id === 'expiryDate') {
      formattedValue = value.replace(/\D/g, '').substring(0, 4);
      if (formattedValue.length >= 3) {
        formattedValue = `${formattedValue.substring(0, 2)}/${formattedValue.substring(2, 4)}`;
      }
    } else if (id === 'cvv') {
      formattedValue = value.replace(/\D/g, '').substring(0, 3);
    } else if (id === 'cardName') {
      formattedValue = value.replace(/[^a-zA-Z\s]/g, '');
    } else if (id === 'upiId') {
      formattedValue = value.replace(/\s/g, ''); // Block spaces natively
    } else if (id === 'phone') {
      formattedValue = value.replace(/\D/g, '').substring(0, 10);
    }

    setFormData(prev => ({ ...prev, [id]: formattedValue }));
    
    // Live Error State Hook
    const error = validateField(id, formattedValue, method);
    setErrors(prev => ({ ...prev, [id]: error }));
  };

  // Re-run massive form check when method, data, or email changes
  useEffect(() => {
    const isEmailValid = /^\S+@\S+\.\S+$/.test(formData.email);
    const isPhoneValid = /^\d{10}$/.test(formData.phone);
    let isMethodValid = false;
    
    if (method === 'card') {
      const cValid = /^\d{16}$/.test(formData.cardNumber.replace(/\s/g, ''));
      const expValid = !validateField('expiryDate', formData.expiryDate, method);
      const cvvValid = /^\d{3}$/.test(formData.cvv);
      const nameValid = /^[a-zA-Z\s]{3,}$/.test(formData.cardName);
      isMethodValid = cValid && expValid && cvvValid && nameValid;
    } else if (method === 'upi') {
      isMethodValid = /^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{3,}$/.test(formData.upiId);
    } else if (method === 'wallet') {
      isMethodValid = /^\d{10}$/.test(formData.walletNumber);
    }

    setIsValid(isEmailValid && isPhoneValid && isMethodValid && !!journeyDate);
  }, [formData, method, journeyDate]);

  const handlePay = async (e) => {
    e.preventDefault();

    if (!isValid) {
      showToast('Please fix all errors before submitting', 'warning');
      return;
    }

    setSuccess(true);
    showToast('Payment Processing...', 'info');

    const payload = {
      pnr: `PNR-${Math.floor(100000 + Math.random() * 900000)}`,
      bookingId: `BK${Math.floor(100000 + Math.random() * 900000)}`,
      trainName,
      trainNumber,
      fromStation,
      toStation,
      journeyDate,
      departureTime,
      arrivalTime,
      seatNumber,
      coachNumber,
      amount: checkoutAmount,
      email: formData.email, 
      phone: formData.phone,
      passengers,
      userId: user?.id || null,
      lockSessionId
    };

    // Fallback Local Storage Save
    const existing = JSON.parse(localStorage.getItem('railswiftBookings') || '[]');
    localStorage.setItem('railswiftBookings', JSON.stringify([...existing, payload]));

    try {
      const endpoint = method === 'wallet' 
          ? 'http://localhost:5000/api/bookings/pay-with-wallet' 
          : 'http://localhost:5000/api/book-ticket';

      const dbResponse = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      const dbResult = await dbResponse.json();
      if (!dbResponse.ok || !dbResult.success) {
        showToast(dbResult.error || 'Failed to process booking transaction.', 'error');
        setSuccess(false);
        return;
      }

      // Check Notification Status
      const { emailSent, smsSent } = dbResult.results || {};
      if (emailSent && smsSent) {
        showToast('Ticket booked successfully. Confirmation email and SMS sent.', 'success');
      } else if (emailSent || smsSent) {
        showToast(`Booking confirmed. ${emailSent ? 'Email' : 'SMS'} sent, but ${emailSent ? 'SMS' : 'Email'} failed.`, 'warning');
      } else {
        showToast('Booking confirmed, but notification delivery failed.', 'warning');
      }
    } catch (err) {
      console.log("No backend API available, continuing with local storage fallback only.");
      showToast('Booking confirmed locally. Backend unavailable.', 'info');
    }
    
    setTimeout(() => {
      showPushNotification('Ticket Confirmed', `Payment received. Check ${formData.email}.`, 'email');
      navigate(`/ticket?pnr=${payload.pnr}`);
    }, 1000);
  };

  if (success) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }} className="animate-fade-in">
        <div style={{ fontSize: '4rem', color: 'var(--success)', marginBottom: '1rem' }}>✓</div>
        <h2>Payment Successful!</h2>
        <p className="text-light">Redirecting to your secured e-ticket...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', display: 'flex', gap: '2rem' }} className="animate-fade-in">
      
      {/* Central Payment Controller */}
      <div style={{ flex: 1 }}>
        <h2 style={{ marginBottom: '2rem' }}>Payment Gateway</h2>
        <Card>
          <form onSubmit={handlePay}>
            
            {/* Method Switches */}
            <div style={{ display: 'flex', gap: '0.8rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
              {['card', 'upi', 'wallet'].map((m) => (
                <Button
                  key={m}
                  variant={method === m ? 'primary' : 'outline'}
                  onClick={() => {
                    setMethod(m);
                    setErrors({}); // Reset error states switching methods
                  }}
                  style={{ flex: 1, textTransform: 'capitalize' }}
                  type="button"
                >
                  {m}
                </Button>
              ))}
            </div>

            {/* Credit Card Engine */}
            {method === 'card' && (
              <div className="animate-fade-in">
                <FormInput 
                  id="cardNumber" 
                  label="Card Number" 
                  placeholder="0000 0000 0000 0000" 
                  value={formData.cardNumber} 
                  onChange={handleInputChange}
                  error={errors.cardNumber}
                  isValid={formData.cardNumber.length >= 19 && !errors.cardNumber} // 16 digits + 3 spaces
                  required 
                />
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <FormInput 
                    id="expiryDate" 
                    label="Expiry Date" 
                    placeholder="MM/YY" 
                    value={formData.expiryDate} 
                    onChange={handleInputChange}
                    error={errors.expiryDate}
                    isValid={formData.expiryDate.length === 5 && !errors.expiryDate}
                    required 
                  />
                  <FormInput 
                    id="cvv" 
                    label="CVV" 
                    placeholder="123" 
                    type="password" 
                    value={formData.cvv} 
                    onChange={handleInputChange}
                    error={errors.cvv}
                    isValid={formData.cvv.length === 3 && !errors.cvv}
                    required 
                  />
                </div>
                <FormInput 
                  id="cardName" 
                  label="Name on Card" 
                  placeholder="John Doe" 
                  value={formData.cardName} 
                  onChange={handleInputChange}
                  error={errors.cardName}
                  isValid={formData.cardName.length >= 3 && !errors.cardName}
                  required 
                />
              </div>
            )}

            {/* UPI Engine */}
            {method === 'upi' && (
              <div className="animate-fade-in">
                <FormInput 
                  id="upiId" 
                  label="UPI ID" 
                  placeholder="name@okbank" 
                  value={formData.upiId} 
                  onChange={handleInputChange}
                  error={errors.upiId}
                  isValid={formData.upiId.includes('@') && !errors.upiId}
                  required 
                />
              </div>
            )}

            {/* Wallet Engine */}
            {method === 'wallet' && (
              <div className="animate-fade-in">
                <FormInput 
                  id="walletNumber" 
                  label="Wallet Mobile Number" 
                  placeholder="9876543210" 
                  value={formData.walletNumber} 
                  onChange={handleInputChange}
                  error={errors.walletNumber}
                  isValid={formData.walletNumber.length === 10 && !errors.walletNumber}
                  required 
                />
              </div>
            )}

            {/* Shared Email Field */}
            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
              <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>Receipt Delivery</h3>
              <FormInput 
                id="email"
                label="Email Address" 
                placeholder="your@email.com" 
                value={formData.email}
                onChange={handleInputChange}
                error={errors.email}
                isValid={formData.email.includes('@') && !errors.email}
                required 
              />
              <FormInput 
                id="phone"
                label="Mobile Number (for SMS)" 
                placeholder="9876543210" 
                value={formData.phone}
                onChange={handleInputChange}
                error={errors.phone}
                isValid={formData.phone.length === 10 && !errors.phone}
                required 
              />
            </div>

            <Button 
              fullWidth 
              style={{ marginTop: '2rem', transition: 'all 0.3s', opacity: isValid ? 1 : 0.6 }} 
              type="submit"
              disabled={!isValid}
            >
              Securely Pay ₹{checkoutAmount}
            </Button>
          </form>
        </Card>
      </div>

      {/* Persistent Order Summary sidebar fixing Journey Date UI */}
      <div style={{ width: '280px', flexShrink: 0 }} className="animate-fade-in">
        <Card style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
          <h3 style={{ color: 'var(--primary-blue)', marginBottom: '1rem' }}>Order Summary</h3>
          <p style={{ fontWeight: 'bold', fontSize: '1.1rem', marginBottom: '0.5rem' }}>{trainName}</p>
          {journeyDate ? (
            <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', margin: '0.5rem 0' }}>
              Journey Date:<br/>
              <strong style={{ color: 'var(--text-dark)' }}>{new Date(journeyDate).toLocaleDateString()}</strong>
            </p>
          ) : (
             <p style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '1rem' }}>⚠️ Missing Journey Date</p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', background: timeLeft <= 60 ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)', padding: '1rem', borderRadius: 'var(--radius-md)', margin: '1.5rem 0' }}>
             <span style={{ fontSize: '0.8rem', color: 'var(--text-light)', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 'bold' }}>Time Remaining</span>
             <span style={{ fontSize: '2rem', fontWeight: 'bold', fontFamily: 'monospace', color: timeLeft <= 60 ? 'var(--danger)' : 'var(--success)' }}>
               {formatTime(timeLeft)}
             </span>
             {timeLeft <= 60 && <span style={{ fontSize: '0.75rem', color: 'var(--danger)', marginTop: '0.2rem' }}>Reserving locks expiring soon!</span>}
          </div>
          
          <div style={{ borderTop: '1px dashed var(--border-color)', margin: '1rem 0' }}></div>
          
          <p style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
             <span style={{ color: 'var(--text-light)' }}>Passengers</span>
             <strong>{passengers.length || 1}</strong>
          </p>
          <p style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
             <span style={{ color: 'var(--text-light)' }}>Total Fare</span>
             <strong>₹{checkoutAmount}</strong>
          </p>
          <div style={{ padding: '0.8rem', background: '#e0f2fe', borderRadius: '4px', textAlign: 'center', color: '#0369a1', fontSize: '0.85rem' }}>
            Fully refundable under company policy
          </div>
        </Card>
      </div>

    </div>
  );
};

export default Payment;
