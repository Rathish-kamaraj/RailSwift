import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search as SearchIcon, Calendar, MapPin } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useTranslation } from '../context/LanguageContext';
import { useNotification } from '../context/NotificationContext';
import './Home.css';

const METRO_STATIONS = ['Wimco Nagar', 'Washermanpet', 'Central', 'Alandur', 'Airport', 'Koyambedu', 'St. Thomas Mount'];
const LOCAL_STATIONS = ['Chennai Beach', 'Chennai Fort', 'Chennai Park', 'Egmore', 'Tambaram', 'Chengalpattu', 'Velachery', 'Avadi'];
const EXPRESS_STATIONS = ['Chennai (MAS)', 'Madurai (MDU)', 'Coimbatore (CBE)', 'Tiruchirappalli (TPJ)', 'Salem (SA)', 'Tirunelveli (TEN)', 'Kanyakumari (CAPE)', 'Tuticorin (TN)'];

const Home = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { showToast } = useNotification();
  const [trainMode, setTrainMode] = useState('express'); // 'express', 'metro', 'local'
  const [source, setSource] = useState('');
  const [dest, setDest] = useState('');
  const [date, setDate] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    
    if (!source || !dest) {
      showToast('Please enter valid journey details', 'error');
      return;
    }
    if (source === dest) {
      showToast('Source and destination cannot be the same', 'error');
      return;
    }
    if (trainMode === 'express' && !date) {
      showToast('Please enter a valid journey date', 'error');
      return;
    }

    if (trainMode === 'express') {
      navigate('/search', { state: { date: date } });
    } else {
      navigate('/local-booking');
    }
  };

  const currentOptions = trainMode === 'metro' ? METRO_STATIONS : trainMode === 'local' ? LOCAL_STATIONS : EXPRESS_STATIONS;

  return (
    <div className="home-page animate-fade-in">
      <div className="hero-section">
        <h1 className="hero-title">{t('hero_title')}</h1>
        <p className="hero-subtitle">{t('hero_subtitle')}</p>
        
        <Card className="search-widget" noPadding>
          <div className="transit-tabs">
            <button className={`tab-btn ${trainMode === 'express' ? 'active' : ''}`} onClick={() => setTrainMode('express')}>
              {t('tab_express')}
            </button>
            <button className={`tab-btn ${trainMode === 'metro' ? 'active' : ''}`} onClick={() => setTrainMode('metro')}>
              {t('tab_metro')}
            </button>
            <button className={`tab-btn ${trainMode === 'local' ? 'active' : ''}`} onClick={() => setTrainMode('local')}>
              {t('tab_local')}
            </button>
          </div>
          <form className="search-form" onSubmit={handleSearch}>
            <div className="form-row">
              <div className="input-with-icon">
                <MapPin size={20} className="input-icon" />
                <FormInput 
                  id="source" 
                  placeholder={t('search_source')} 
                  options={currentOptions}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  required 
                />
              </div>
              <div className="divider"></div>
              <div className="input-with-icon">
                <MapPin size={20} className="input-icon" />
                <FormInput 
                  id="dest" 
                  placeholder={t('search_dest')} 
                  options={currentOptions}
                  value={dest}
                  onChange={(e) => setDest(e.target.value)}
                  required 
                />
              </div>
              
              {trainMode === 'express' && (
                <>
                  <div className="divider"></div>
                  <div className="input-with-icon">
                    <Calendar size={20} className="input-icon" />
                    <FormInput 
                      type="date" 
                      id="date" 
                      value={date} 
                      min={new Date().toISOString().split('T')[0]} 
                      onChange={(e) => setDate(e.target.value)} 
                      required 
                    />
                  </div>
                </>
              )}

              <Button type="submit" variant="primary" className="search-btn">
                <SearchIcon size={20} />
                {trainMode === 'express' ? t('search_button') : t('book_tickets')}
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <div className="popular-routes">
        <h2>{t('popular_routes')}</h2>
        <div className="routes-grid">
          {[
            { from: 'Chennai', to: 'Madurai', price: '₹650' },
            { from: 'Coimbatore', to: 'Chennai', price: '₹750' },
            { from: 'Trichy', to: 'Tirunelveli', price: '₹450' },
            { from: 'Kanyakumari', to: 'Chennai', price: '₹950' }
          ].map((route, idx) => (
            <Card key={idx} className="route-card">
              <div className="route-header">
                <span className="font-bold">{route.from}</span>
                <span className="text-light">to</span>
                <span className="font-bold">{route.to}</span>
              </div>
              <div className="route-footer">
                <span className="price">Starting from {route.price}</span>
                <Button variant="outline" onClick={() => navigate('/search', { state: { date: new Date().toISOString().split('T')[0] } })}>Book</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Home;
