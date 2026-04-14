import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const { showToast } = useNotification();

  useEffect(() => {
    if (!loading && !user) {
      showToast('Please login before accessing this page', 'warning');
    }
  }, [user, loading, showToast]);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '4rem' }}>Loading authentication context...</div>;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  return children;
};

export default ProtectedRoute;
