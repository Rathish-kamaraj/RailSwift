import React, { useState } from 'react';
import Card from '../components/Card';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import { useTranslation } from '../context/LanguageContext';
import './Timetable.css';

const MOCK_SCHEDULE = [
  { station: 'Chennai Egmore (MS)', arrival: 'Source', dep: '13:50', dist: '0 km', day: 1 },
  { station: 'Tambaram (TBM)', arrival: '14:18', dep: '14:20', dist: '25 km', day: 1 },
  { station: 'Chengalpattu (CGL)', arrival: '14:48', dep: '14:50', dist: '56 km', day: 1 },
  { station: 'Villupuram Jn (VM)', arrival: '16:00', dep: '16:05', dist: '159 km', day: 1 },
  { station: 'Vridhachalam Jn (VRI)', arrival: '16:45', dep: '16:47', dist: '213 km', day: 1 },
  { station: 'Ariyalur (ALU)', arrival: '17:24', dep: '17:25', dist: '267 km', day: 1 },
  { station: 'Tiruchchirapali (TPJ)', arrival: '18:40', dep: '18:45', dist: '336 km', day: 1 },
  { station: 'Dindigul Jn (DG)', arrival: '19:57', dep: '20:00', dist: '431 km', day: 1 },
  { station: 'Madurai Jn (MDU)', arrival: '21:15', dep: 'Destination', dist: '493 km', day: 1 }
];

const Timetable = () => {
  const { t } = useTranslation();
  const [trainQuery, setTrainQuery] = useState('');
  const [schedule, setSchedule] = useState(null);

  const handleSearch = (e) => {
    e.preventDefault();
    if (trainQuery) {
      setSchedule({
        trainName: 'Vaigai Express',
        trainNo: '12635',
        days: 'Daily',
        stops: MOCK_SCHEDULE
      });
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }} className="animate-fade-in timetable-page">
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>{t('nav_timetable')}</h2>
      
      <Card style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <FormInput 
              label="Search Train Number or Name" 
              placeholder="e.g. 12635 or Vaigai" 
              value={trainQuery}
              onChange={(e) => setTrainQuery(e.target.value)}
              required
            />
          </div>
          <Button type="submit" style={{ marginBottom: '1rem' }}>Get Schedule</Button>
        </form>
      </Card>

      {schedule && (
        <Card className="animate-fade-in">
          <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
            <h3 style={{ color: 'var(--primary-blue)', marginBottom: '0.5rem' }}>
              {schedule.trainName} ({schedule.trainNo})
            </h3>
            <span style={{ fontSize: '0.9rem', color: 'var(--text-light)', background: 'var(--bg-main)', padding: '0.2rem 0.6rem', borderRadius: '4px' }}>
              Runs: {schedule.days}
            </span>
          </div>

          <div className="timeline">
            {schedule.stops.map((stop, index) => (
              <div key={index} className="timeline-item">
                <div className="timeline-marker"></div>
                <div className="timeline-content">
                  <div className="station-info">
                    <h4 style={{ color: 'var(--text-dark)' }}>{stop.station}</h4>
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>Day {stop.day} • {stop.dist}</span>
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
        </Card>
      )}
    </div>
  );
};

export default Timetable;
