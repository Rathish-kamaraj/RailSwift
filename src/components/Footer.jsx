import React from 'react';

const Footer = () => {
  return (
    <footer style={{
      textAlign: 'center',
      padding: '2rem',
      backgroundColor: 'var(--bg-card)',
      borderTop: '1px solid var(--border-color)',
      color: 'var(--text-light)',
      marginTop: 'auto'
    }}>
      <p>&copy; {new Date().getFullYear()} RailSwift - Railway Booking System.</p>
    </footer>
  );
};

export default Footer;
