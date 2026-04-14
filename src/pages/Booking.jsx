import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Card from '../components/Card';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import { MOCK_TRAINS } from '../data/trains';
import { useNotification } from '../context/NotificationContext';
import './Booking.css';

const Booking = () => {
  const { trainId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useNotification();
  
  const journeyDate = location.state?.date || new Date().toISOString().split('T')[0];
  const train = MOCK_TRAINS.find((t) => t.id === parseInt(trainId)) || MOCK_TRAINS[0];

  const [passengers, setPassengers] = useState([{ name: '', age: '', gender: '', berth: '' }]);
  const [seatMap, setSeatMap] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(true);

  const baseFare = train.price;
  const taxes = 120;
  const totalFare = (baseFare + taxes) * passengers.length;

  useEffect(() => {
    fetchSeats();
  }, [train.no, journeyDate]);

  const fetchSeats = async () => {
    setLoadingSeats(true);
    try {
      const res = await fetch(`http://localhost:5000/api/seats/${train.no}/${journeyDate}`);
      if (res.ok) {
        const data = await res.json();
        setSeatMap(data);
      } else {
        showToast('Failed to fetch live seating data.', 'error');
      }
    } catch (e) {
      console.warn("Backend down, failed to fetch seats", e);
    } finally {
      setLoadingSeats(false);
    }
  };

  const handleAddPassenger = () => setPassengers([...passengers, { name: '', age: '', gender: '', berth: '' }]);

  const handlePassengerChange = (index, field, value) => {
    const updated = [...passengers];
    updated[index][field] = value;
    setPassengers(updated);
  };

  const handleSeatClick = (seat) => {
    if (seat.status !== 'AVAILABLE') return;

    if (selectedSeats.includes(seat.seatId)) {
      setSelectedSeats(selectedSeats.filter(id => id !== seat.seatId));
      return;
    }

    // Smart Suggestion Logic: Select array of adjacents contiguous if picking first
    if (selectedSeats.length === 0 && passengers.length > 1) {
      const seatIndex = seatMap.findIndex(s => s.seatId === seat.seatId);
      const suggested = [];
      let i = seatIndex;
      
      while (i < seatMap.length && suggested.length < passengers.length) {
        const currentSeat = seatMap[i];
        if (currentSeat.coachNumber === seat.coachNumber && currentSeat.status === 'AVAILABLE') {
          suggested.push(currentSeat.seatId);
        } else {
          break; // Stop adjacent mapping hitting a locked barrier
        }
        i++;
      }
      
      if (suggested.length <= passengers.length) {
         setSelectedSeats(suggested);
         if (suggested.length > 1) showToast(`Smart Selected ${suggested.length} adjacent seats!`, 'info');
         return;
      }
    }

    if (selectedSeats.length >= passengers.length) {
      showToast(`You cannot select more seats than passengers (${passengers.length}).`, 'warning');
      return;
    }

    setSelectedSeats([...selectedSeats, seat.seatId]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    for (let i = 0; i < passengers.length; i++) {
      const p = passengers[i];
      if (!p.name.trim() || !p.age || !p.gender || !p.berth) return showToast(`Passenger ${i+1}: All fields required`, 'error');
    }

    if (selectedSeats.length !== passengers.length) {
      showToast(`Please explicitly select exactly ${passengers.length} seat(s) on the layout map.`, 'error');
      return;
    }

    const lockSessionId = crypto.randomUUID();
    
    try {
      showToast('Contacting server to secure Seat Constraints...', 'info');
      const res = await fetch(`http://localhost:5000/api/seats/lock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainNumber: train.no,
          journeyDate,
          seatIds: selectedSeats,
          lockSessionId
        })
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Failed to lock seats.', 'error');
        fetchSeats(); // Force refresh grid if someone stole it
        setSelectedSeats([]); // clear failed bounds
        return;
      }

      // Granted, proceed
      navigate('/payment', { state: { 
        amount: totalFare, 
        trainName: train.name, 
        trainNumber: train.no,
        fromStation: train.from,
        toStation: train.to,
        departureTime: train.dur.split(' ')[0] || '06:00',
        arrivalTime: '11:00 AM',
        seatNumber: selectedSeats.map(id => seatMap.find(s=>s.seatId===id).seatNumber).join(', '),
        coachNumber: Array.from(new Set(selectedSeats.map(id => seatMap.find(s=>s.seatId===id).coachNumber))).join(', '),
        passengers: passengers, 
        date: journeyDate,
        lockSessionId
      } });

    } catch (e) {
      showToast('Server error while locking seats natively.', 'error');
    }
  };

  // Group seats visually by coach
  const coaches = {};
  seatMap.forEach(seat => {
    if (!coaches[seat.coachNumber]) coaches[seat.coachNumber] = [];
    coaches[seat.coachNumber].push(seat);
  });

  return (
    <div className="booking-page animate-fade-in">
      <h2>Complete Booking: {train.name} ({train.no})</h2>
      {journeyDate && <p style={{ fontSize: '1.2rem', color: 'var(--primary-blue)', marginBottom: '1rem', fontWeight: 'bold' }}>Journey Date: {new Date(journeyDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric'})}</p>}
      
      <form className="booking-grid" onSubmit={handleSubmit}>
        <div className="booking-form">
          <Card>
            <h3>Passenger Details</h3>
            {passengers.map((p, idx) => (
              <div key={idx} className="passenger-row" style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
                <FormInput 
                  id={`pass-name-${idx}`} 
                  placeholder="Full Name" 
                  value={p.name}
                  onChange={(e) => handlePassengerChange(idx, 'name', e.target.value)}
                  style={{ flex: 1, minWidth: '150px' }}
                  required
                />
                <FormInput 
                  placeholder="Age" 
                  type="number" 
                  value={p.age}
                  onChange={(e) => handlePassengerChange(idx, 'age', parseInt(e.target.value, 10))}
                  style={{width: '80px'}} 
                  required min="1" max="120" 
                />
                <select 
                  className="modern-input" 
                  style={{width: '90px'}} 
                  value={p.gender}
                  onChange={(e) => handlePassengerChange(idx, 'gender', e.target.value)}
                  required
                >
                  <option value="" disabled>Sex</option>
                  <option value="M">M</option>
                  <option value="F">F</option>
                  <option value="O">O</option>
                </select>
                <select 
                  className="modern-input" 
                  style={{width: '120px'}} 
                  value={p.berth}
                  onChange={(e) => handlePassengerChange(idx, 'berth', e.target.value)}
                  required
                >
                  <option value="" disabled>Berth</option>
                  <option value="Lower">Lower</option>
                  <option value="Middle">Middle</option>
                  <option value="Upper">Upper</option>
                  <option value="Side Lower">Side Lower</option>
                  <option value="Side Upper">Side Upper</option>
                </select>
              </div>
            ))}
            <Button variant="secondary" onClick={handleAddPassenger} type="button" style={{ marginTop: '0.5rem' }}>+ Add Passenger</Button>
          </Card>

          <Card className="seat-selection">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Select Seat Layout</h3>
              <Button variant="outline" type="button" onClick={fetchSeats}>Refresh Map</Button>
            </div>
            
            {loadingSeats ? (
              <p style={{ textAlign: 'center', padding: '2rem' }}>Loading physical constraints...</p>
            ) : (
              <div className="seat-map">
                {Object.keys(coaches).map(coachKey => (
                  <div key={coachKey}>
                    <div className="coach-header">Coach: {coachKey}</div>
                    <div className="coach-grid">
                      {coaches[coachKey].map((seat, index) => {
                        // Insert standard aisle visual spacer natively strictly after index 2 (seat 3 column)
                        const isAisleSpacer = (index % 6) === 3;
                        return (
                          <React.Fragment key={seat.seatId}>
                            {isAisleSpacer && <div className="aisle-spacer"></div>}
                            <div 
                              className={`seat ${seat.status === 'BOOKED' ? 'booked' : ''} ${seat.status === 'LOCKED' ? 'locked' : ''} ${selectedSeats.includes(seat.seatId) ? 'selected' : ''}`}
                              onClick={() => handleSeatClick(seat)}
                              title={`${seat.seatNumber} - ${seat.seatType}`}
                            >
                              <span>{seat.seatNumber}</span>
                              <span className="seat-type">{seat.seatType[0]}</span>
                            </div>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <p className="seat-legend">
              <span className="legend-item"><div className="seat legend-seat" style={{width: 20, height: 20, backgroundColor: 'rgba(16, 185, 129, 0.05)', borderColor: 'var(--success)'}}></div> Available</span>
              <span className="legend-item"><div className="seat legend-seat" style={{width: 20, height: 20, backgroundColor: 'var(--text-light)', borderColor: 'var(--text-light)'}}></div> Locked</span>
              <span className="legend-item"><div className="seat booked legend-seat" style={{width: 20, height: 20}}></div> Booked</span>
              <span className="legend-item"><div className="seat selected legend-seat" style={{width: 20, height: 20, backgroundColor: '#eab308'}}></div> Selected</span>
            </p>
          </Card>
        </div>

        <div className="booking-summary-col">
          <Card>
            <h3>Fare Summary</h3>
            <div className="summary-row">
              <span>Selected Seats</span>
              <span>{selectedSeats.length} / {passengers.length}</span>
            </div>
            <div className="summary-row">
              <span>Base Fare x {passengers.length}</span>
              <span>₹{baseFare * passengers.length}</span>
            </div>
            <div className="summary-row">
              <span>Taxes & Fees</span>
              <span>₹{taxes * passengers.length}</span>
            </div>
            <div className="divider" style={{height: '1px', width: '100%', margin: '1rem 0'}}></div>
            <div className="summary-row font-bold" style={{fontSize: '1.2rem'}}>
              <span>Total Fare</span>
              <span>₹{totalFare}</span>
            </div>
            <Button type="submit" className="w-full mt-4" disabled={selectedSeats.length !== passengers.length}>
              Proceed to Payment
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
};

export default Booking;
