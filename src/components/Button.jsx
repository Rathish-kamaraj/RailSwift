import React from 'react';
import './Button.css';

const Button = ({ children, variant = 'primary', fullWidth, className = '', ...props }) => {
  return (
    <button 
      className={`modern-btn btn-${variant} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
