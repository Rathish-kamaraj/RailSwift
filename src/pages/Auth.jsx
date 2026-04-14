import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Card from '../components/Card';
import FormInput from '../components/FormInput';
import Button from '../components/Button';
import { useAuth } from '../context/AuthContext';

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorStatus, setErrorStatus] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorStatus('');
    
    // Admin Override
    if (isLogin && email === 'admin@gmail.com' && password === 'admin123') {
      localStorage.setItem('isAdmin', 'true');
      navigate('/admin-dashboard');
      return;
    }
    
    const endpoint = isLogin ? 'http://localhost:5000/api/auth/login' : 'http://localhost:5000/api/auth/register';
    const payload = isLogin ? { email, password } : { name, email, password };

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (response.ok) {
        login(data); // data contains { token, user: { name, email } }
        navigate('/');
      } else {
        setErrorStatus(data.error || 'Authentication Failed');
      }
    } catch (error) {
      setErrorStatus('Backend server is unreachable');
    }
  };

  return (
    <div style={{ maxWidth: '400px', margin: '2rem auto' }} className="animate-fade-in">
      <Card>
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', color: 'var(--text-dark)' }}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>

        {errorStatus && (
          <div style={{ background: '#ffebee', color: '#c62828', padding: '0.8rem', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.9rem', textAlign: 'center' }}>
            {errorStatus}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <FormInput label="Full Name" placeholder="John Doe" value={name} onChange={e => setName(e.target.value)} required />
          )}
          <FormInput label="Email Address" type="email" placeholder="john@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
          <FormInput label="Password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required />
          
          <Button fullWidth style={{ marginTop: '1rem' }} type="submit">
            {isLogin ? 'Login' : 'Sign Up'}
          </Button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.5rem', color: 'var(--text-light)' }}>
          {isLogin ? "Don't have an account? " : "Already have an account? "}
          <span 
            style={{ color: 'var(--primary-blue)', cursor: 'pointer', fontWeight: 500 }}
            onClick={() => setIsLogin(!isLogin)}
          >
            {isLogin ? 'Sign up' : 'Login'}
          </span>
        </p>
      </Card>
    </div>
  );
};

export default Auth;
