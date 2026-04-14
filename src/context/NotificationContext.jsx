import React, { createContext, useState, useContext, useCallback } from 'react';
import { Mail, MessageSquare, CheckCircle, Info } from 'lucide-react';
import './Toast.css';

const NotificationContext = createContext();

export const useNotification = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [pushNotifications, setPushNotifications] = useState([]);

  // App-level Toast (Top Right)
  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  // System-level Simulated Push Notification (Top Center Dropdown)
  const showPushNotification = useCallback((title, message, service = 'sms') => {
    const id = Date.now();
    setPushNotifications((prev) => [...prev, { id, title, message, service }]);
    setTimeout(() => {
      setPushNotifications((prev) => prev.filter((push) => push.id !== id));
    }, 6000);
  }, []);

  const clearToast = (id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  };
  const clearPush = (id) => {
    setPushNotifications((prev) => prev.filter((push) => push.id !== id));
  };

  return (
    <NotificationContext.Provider value={{ showToast, showPushNotification }}>
      {children}
      
      {/* Toast Container */}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast-card toast-${toast.type}`} onClick={() => clearToast(toast.id)}>
            {toast.type === 'success' ? <CheckCircle size={20} /> : <Info size={20} />}
            <p>{toast.message}</p>
          </div>
        ))}
      </div>

      {/* Push Notification Simulator Container */}
      <div className="push-container">
        {pushNotifications.map((push) => (
          <div key={push.id} className="push-card" onClick={() => clearPush(push.id)}>
            <div className="push-icon-wrapper">
              {push.service === 'email' ? <Mail size={22} className="email-icon" /> : <MessageSquare size={22} className="sms-icon" />}
            </div>
            <div className="push-content">
              <h4>{push.title} <span className="push-now">now</span></h4>
              <p>{push.message}</p>
            </div>
          </div>
        ))}
      </div>
    </NotificationContext.Provider>
  );
};
