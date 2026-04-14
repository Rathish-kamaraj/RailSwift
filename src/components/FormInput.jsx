import React from 'react';
import './FormInput.css';

const FormInput = ({ label, type = "text", id, error, isValid, options, ...props }) => {
  const listId = options ? `${id}-list` : undefined;

  return (
    <div className="input-group">
      {label && <label htmlFor={id} className="input-label">{label}</label>}
      <input
        type={type}
        id={id}
        list={listId}
        className={`modern-input ${error ? 'input-error' : isValid ? 'input-success' : ''}`}
        {...props}
      />
      {options && (
        <datalist id={listId}>
          {options.map((opt, index) => (
            <option key={index} value={opt} />
          ))}
        </datalist>
      )}
      {error && <span className="error-text">{error}</span>}
    </div>
  );
};

export default FormInput;
