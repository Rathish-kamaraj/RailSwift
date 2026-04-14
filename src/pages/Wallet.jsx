import React, { useState, useEffect } from 'react';
import Card from '../components/Card';
import Button from '../components/Button';
import FormInput from '../components/FormInput';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { useNavigate } from 'react-router-dom';

const Wallet = () => {
  const { user } = useAuth();
  const { showToast } = useNotification();
  const navigate = useNavigate();

  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [addAmount, setAddAmount] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchWalletData();
  }, [user, navigate]);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const [balRes, txRes] = await Promise.all([
        fetch(`http://localhost:5000/api/wallet?userId=${user.id}`),
        fetch(`http://localhost:5000/api/wallet/transactions?userId=${user.id}`)
      ]);
      const balData = await balRes.json();
      const txData = await txRes.json();

      if (balRes.ok) setBalance(balData.walletBalance || 0);
      if (txRes.ok) setTransactions(txData || []);
    } catch (err) {
      console.error("Wallet fetch error:", err);
      showToast('Failed to load wallet data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddMoney = async (e) => {
    e.preventDefault();
    const amount = parseFloat(addAmount);
    if (!amount || amount <= 0) return showToast('Enter a valid amount', 'error');

    try {
      const res = await fetch('http://localhost:5000/api/wallet/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, amount })
      });
      const data = await res.json();
      
      if (res.ok) {
        showToast('Money added successfully!', 'success');
        setAddAmount('');
        fetchWalletData();
      } else {
        showToast(data.error || 'Failed to add money', 'error');
      }
    } catch (err) {
      showToast('Backend error', 'error');
    }
  };

  if (!user || loading) return <div style={{ textAlign: 'center', padding: '3rem' }}>Loading Wallet...</div>;

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '3rem' }} className="animate-fade-in">
      <h2 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>My RailSwift Wallet</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(250px, 1fr) minmax(300px, 1fr)', gap: '2rem', marginBottom: '2rem', alignItems: 'start' }}>
        <Card style={{ textAlign: 'center', padding: '2rem' }}>
          <p style={{ color: 'var(--text-light)', fontSize: '1.1rem', marginBottom: '0.5rem' }}>Current Balance</p>
          <h1 style={{ color: 'var(--primary-blue)', fontSize: '3rem', margin: 0 }}>₹{balance.toLocaleString()}</h1>
        </Card>

        <Card>
          <h3 style={{ marginBottom: '1rem', color: 'var(--text-dark)' }}>Add Money</h3>
          <form onSubmit={handleAddMoney} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <FormInput 
              type="number" 
              placeholder="e.g. 1000" 
              value={addAmount} 
              onChange={e => setAddAmount(e.target.value)} 
              required
            />
            <Button type="submit">Add to Wallet</Button>
          </form>
        </Card>
      </div>

      <Card>
        <h3 style={{ marginBottom: '1.5rem', color: 'var(--text-dark)' }}>Transaction History</h3>
        {transactions.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-light)' }}>
                  <th style={{ padding: '1rem' }}>Date</th>
                  <th style={{ padding: '1rem' }}>Description</th>
                  <th style={{ padding: '1rem' }}>Type</th>
                  <th style={{ padding: '1rem', textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map(tx => {
                  const isCredit = tx.type === 'CREDIT';
                  return (
                    <tr key={tx.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                      <td style={{ padding: '1rem' }}>{new Date(tx.createdAt).toLocaleString()}</td>
                      <td style={{ padding: '1rem' }}>{tx.description}</td>
                      <td style={{ padding: '1rem', fontWeight: 600, color: isCredit ? '#28a745' : '#dc3545' }}>{tx.type}</td>
                      <td style={{ padding: '1rem', textAlign: 'right', fontWeight: 'bold' }}>
                        {isCredit ? '+' : '-'} ₹{tx.amount.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--text-light)', textAlign: 'center', padding: '1rem' }}>No transactions found.</p>
        )}
      </Card>
    </div>
  );
};

export default Wallet;
