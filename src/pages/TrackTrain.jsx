import React, { useState, useEffect } from 'react';
import Card from '../components/Card';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import { useTranslation } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import './TrackTrain.css';

const TrackTrain = () => {
  const { t } = useTranslation();
  const { showToast } = useNotification();
  const [trainQuery, setTrainQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchLiveData = async (query, isPolling = false) => {
    if (!isPolling) setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/train/status/${query}`);
      const data = await res.json();
      if (res.ok) {
        setLiveData(data);
      } else {
        if (!isPolling) showToast(data.error || 'Tracking unavailable', 'error');
        setLiveData(null);
        setActiveQuery('');
      }
    } catch (err) {
      if (!isPolling) showToast('Backend error', 'error');
    } finally {
      if (!isPolling) setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (trainQuery) {
      setActiveQuery(trainQuery);
      fetchLiveData(trainQuery);
    }
  };

  useEffect(() => {
    let intervalId;
    if (activeQuery) {
      intervalId = setInterval(() => {
        fetchLiveData(activeQuery, true);
      }, 4000); // Using 4000ms for demo purposes, representing real time updates
    }
    return () => clearInterval(intervalId);
  }, [activeQuery]);

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '3rem' }} className="animate-fade-in track-page">
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>{t('nav_track')}</h2>
      
      <Card style={{ marginBottom: '2rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <FormInput 
              label="Train Number or 10-digit PNR" 
              placeholder="e.g. 12635 or 1234567890" 
              value={trainQuery}
              onChange={(e) => setTrainQuery(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={loading} style={{ marginBottom: '1rem' }}>
            {loading ? 'Searching...' : 'Track Train'}
          </Button>
        </form>
      </Card>

      {liveData && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <Card style={{ padding: '1.2rem' }}>
              <p style={{ color: 'var(--text-light)', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 500 }}>Current Station</p>
              <h3 style={{ color: 'var(--primary-blue)', margin: 0 }}>{liveData.currentStation}</h3>
            </Card>
            <Card style={{ padding: '1.2rem' }}>
              <p style={{ color: 'var(--text-light)', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 500 }}>Next Station</p>
              <h3 style={{ color: 'var(--text-dark)', margin: 0 }}>{liveData.nextStation}</h3>
            </Card>
            <Card style={{ padding: '1.2rem' }}>
              <p style={{ color: 'var(--text-light)', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 500 }}>Status</p>
              <h3 style={{ color: liveData.status === 'On Time' ? 'var(--success)' : '#dc3545', margin: 0 }}>
                {liveData.status}
              </h3>
            </Card>
            <Card style={{ padding: '1.2rem' }}>
              <p style={{ color: 'var(--text-light)', marginBottom: '0.4rem', fontSize: '0.9rem', fontWeight: 500 }}>Estimated Arrival</p>
              <h3 style={{ color: 'var(--text-dark)', margin: 0 }}>{liveData.eta}</h3>
            </Card>
          </div>

          <Card className="animate-fade-in">
            <div style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ color: 'var(--primary-blue)', margin: 0 }}>
                {liveData.trainName} ({liveData.trainNumber})
              </h3>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-light)' }}>
                Live Updated: {liveData.lastUpdated}
              </span>
            </div>

            <div className="track-timeline">
              {liveData.route.map((stop, index) => (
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
          </Card>
        </>
      )}
    </div>
  );
};

export default TrackTrain;
