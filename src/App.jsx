import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import { ThemeProvider } from './context/ThemeContext';
import { LanguageProvider } from './context/LanguageContext';
import { NotificationProvider } from './context/NotificationContext';
import { AuthProvider } from './context/AuthContext';

// Pages
import Home from './pages/Home';
import Search from './pages/Search';
import Booking from './pages/Booking';
import Payment from './pages/Payment';
import Ticket from './pages/Ticket';
import Bookings from './pages/Bookings';
import TrackTrain from './pages/TrackTrain';
import PnrStatus from './pages/PnrStatus';
import LocalBooking from './pages/LocalBooking';
import LocalTicket from './pages/LocalTicket';
import Auth from './pages/Auth';
import Admin from './pages/Admin';
import AdminDashboard from './pages/AdminDashboard';
import Wallet from './pages/Wallet';
import ProtectedRoute from './components/ProtectedRoute';

const App = () => {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/book/:trainId" element={<ProtectedRoute><Booking /></ProtectedRoute>} />
              <Route path="/payment" element={<ProtectedRoute><Payment /></ProtectedRoute>} />
              <Route path="/ticket" element={<ProtectedRoute><Ticket /></ProtectedRoute>} />
              <Route path="/bookings" element={<ProtectedRoute><Bookings /></ProtectedRoute>} />
              <Route path="/track" element={<TrackTrain />} />
              <Route path="/pnr" element={<PnrStatus />} />
              <Route path="/local-booking" element={<ProtectedRoute><LocalBooking /></ProtectedRoute>} />
              <Route path="/local-ticket" element={<ProtectedRoute><LocalTicket /></ProtectedRoute>} />
              <Route path="/wallet" element={<ProtectedRoute><Wallet /></ProtectedRoute>} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin-dashboard" element={<AdminDashboard />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
      </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
    </LanguageProvider>
  );
};

export default App;
