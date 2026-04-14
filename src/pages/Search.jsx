import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useTranslation } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import './Search.css';
import './TrackTrain.css';
import { MOCK_TRAINS } from '../data/trains';

const MOCK_LIVE_ROUTE = [
  { station: 'Chennai Egmore (MS)', arrival: 'Source', dep: '13:50', dist: '0 km', status: 'passed' },
  { station: 'Tambaram (TBM)', arrival: '14:18', dep: '14:20', dist: '25 km', status: 'passed' },
  { station: 'Chengalpattu (CGL)', arrival: '14:48', dep: '14:50', dist: '56 km', status: 'passed' },
  { station: 'Villupuram Jn (VM)', arrival: '16:00', dep: '16:05', dist: '159 km', status: 'passed' },
  { station: 'Vridhachalam Jn (VRI)', arrival: '16:45', dep: '16:47', dist: '213 km', status: 'current' },
  { station: 'Ariyalur (ALU)', arrival: '17:24', dep: '17:25', dist: '267 km', status: 'upcoming' },
  { station: 'Tiruchchirapali (TPJ)', arrival: '18:40', dep: '18:45', dist: '336 km', status: 'upcoming' },
  { station: 'Dindigul Jn (DG)', arrival: '19:57', dep: '20:00', dist: '431 km', status: 'upcoming' },
  { station: 'Madurai Jn (MDU)', arrival: '21:15', dep: 'Destination', dist: '493 km', status: 'upcoming' }
];

const Search = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { showToast } = useNotification();
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedTrainId, setExpandedTrainId] = useState(null);
  const [journeyDate, setJourneyDate] = useState(location.state?.date || '');

  const filteredTrains = MOCK_TRAINS.filter(t => {
    const matchesFilter = filter === 'All' || t.type === filter;
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.no.includes(searchQuery);
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="search-page animate-fade-in">
      <aside className="filter-sidebar">
        <Card style={{ marginBottom: '1rem' }}>
          <h3>Search</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <FormInput 
              placeholder="Train Name or Number..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <FormInput 
              type="date"
              label="Journey Date"
              value={journeyDate}
              min={new Date().toISOString().split('T')[0]} 
              onChange={(e) => setJourneyDate(e.target.value)}
              required
            />
          </div>
        </Card>
        <Card>
          <h3>Filters</h3>
          <div className="filter-options">
            {['All', 'Fastest', 'Cheapest'].map(f => (
              <label key={f} className="filter-label">
                <input 
                  type="radio" 
                  name="filter" 
                  checked={filter === f} 
                  onChange={() => setFilter(f)} 
                />
                {f}
              </label>
            ))}
          </div>
        </Card>
      </aside>

      <div className="results-container">
        <h2 className="results-header">Available Trains</h2>
        <div className="train-list">
          {filteredTrains.map(train => (
            <Card key={train.id} className="train-card-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.5rem' }}>
              <div className="train-card" style={{ display: 'flex', width: '100%', justifyContent: 'space-between', padding: 0, border: 'none', boxShadow: 'none' }}>
                <div className="train-info">
                  <h3>{train.name} <span className="text-light">({train.no})</span></h3>
                  <div className="train-schedule">
                    <div>
                      <span className="time">{train.from}</span>
                    </div>
                    <div className="duration">
                      <span>{train.dur}</span>
                      <div className="duration-line"></div>
                    </div>
                    <div>
                      <span className="time">{train.to}</span>
                    </div>
                  </div>
                </div>
                <div className="train-action">
                  <span className="seats-avail">{train.seats} seats left</span>
                  <span className="train-price">₹{train.price}</span>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                    <Button variant="outline" onClick={() => setExpandedTrainId(expandedTrainId === train.id ? null : train.id)}>
                      {expandedTrainId === train.id ? 'Close' : t('nav_track')}
                    </Button>
                    <Button onClick={() => {
                      if (!journeyDate) {
                        showToast('Please select your journey date in the left sidebar before booking.', 'error');
                        return;
                      }
                      navigate(`/book/${train.id}`, { state: { date: journeyDate } });
                    }}>Book Now</Button>
                  </div>
                </div>
              </div>

              {expandedTrainId === train.id && (
                <div className="track-page animate-fade-in" style={{ width: '100%', marginTop: '1rem', borderTop: '1px solid var(--border-color)', paddingTop: '1.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                    <h4 style={{ margin: 0 }}>Live Train Status</h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                      Last Updated: {new Date().toLocaleTimeString()}
                    </span>
                  </div>
                  <div className="track-timeline">
                    {MOCK_LIVE_ROUTE.map((stop, index) => (
                      <div key={index} className={`track-item status-${stop.status}`}>
                        <div className="track-marker">
                          {stop.status === 'current' && <div className="pulse-ring"></div>}
                        </div>
                        <div className="track-content">
                          <div className="station-info">
                            <h4>{stop.station}</h4>
                            <span className="dist-info">{stop.dist}</span>
                          </div>
                          <div className="time-info">
                            <div className="time-block">
                              <span className="time-label">Arr</span>
                              <span className="time-value">{stop.arrival}</span>
                            </div>
                            <div className="time-block">
                              <span className="time-label">Dep</span>
                              <span className="time-value">{stop.dep}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Search;
