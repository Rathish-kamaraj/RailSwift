import React, { createContext, useState, useContext } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('railway_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (userData) => {
    setUser(userData.user);
    localStorage.setItem('railway_user', JSON.stringify(userData.user));
    localStorage.setItem('railway_token', userData.token);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('railway_user');
    localStorage.removeItem('railway_token');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
