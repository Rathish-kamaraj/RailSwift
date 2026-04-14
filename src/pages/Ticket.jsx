import React, { useRef, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import Card from '../components/Card';
import Button from '../components/Button';
import { Download, Printer, Share2, Mail } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import Barcode from 'react-barcode';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { useNotification } from '../context/NotificationContext';
import './Ticket.css';

const Ticket = () => {
  const ticketRef = useRef(null);
  const [searchParams] = useSearchParams();
  const { showToast } = useNotification();
  const [ticketData, setTicketData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);

  const pnr = searchParams.get('pnr');

  useEffect(() => {
    if (!pnr) {
      setIsLoading(false);
      return;
    }

    console.log("PNR:", pnr);
    
    const fetchTicket = async () => {
      try {
        const response = await fetch(`http://localhost:5000/api/bookings/${pnr}`);
        if (!response.ok) throw new Error('Ticket not found');
        const data = await response.json();
        
        // Transform backend data to match frontend expectations
        const formattedData = {
          ...data,
          fare: data.amount,
          coach: data.coachNumber,
          transactionId: data.bookingId,
          bookingTime: new Date(data.createdAt).toLocaleString(),
          passengers: typeof data.passengers === 'string' ? JSON.parse(data.passengers) : data.passengers,
          sourceCode: data.fromStation.substring(0, 3).toUpperCase(),
          sourceName: data.fromStation,
          destCode: data.toStation.substring(0, 3).toUpperCase(),
          destName: data.toStation
        };
        
        setTicketData(formattedData);
      } catch (error) {
        console.error("Error fetching ticket:", error);
        showToast("Error loading ticket details.", "error");
      } finally {
        setIsLoading(false);
      }
    };

    fetchTicket();
  }, [pnr, showToast]);

  const handleDownloadPDF = async () => {
    if (!ticketRef.current) return;
    showToast('Generating PDF Ticket...', 'info');
    
    try {
      const canvas = await html2canvas(ticketRef.current, { scale: 2, useCORS: true });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Ticket_${ticketData.pnr}.pdf`);
      showToast('PDF Downloaded successfully!', 'success');
    } catch (error) {
      console.error(error);
      showToast('Failed to generate PDF.', 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleEmail = () => {
    showToast('Ticket emailed to your registered address!', 'success');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: `Train Ticket - ${ticketData.pnr}`,
        text: `My train booking on ${ticketData.trainName} is Confirmed. PNR: ${ticketData.pnr}`,
      }).catch(console.error);
    } else {
      showToast('Sharing not supported on this browser.', 'error');
    }
  };

  const getStatusClass = (status) => {
    if (status === 'Confirmed') return 'confirmed';
    if (status === 'Waiting List') return 'waiting';
    return 'cancelled';
  };

  if (isLoading) {
    return <div style={{ textAlign: 'center', padding: '100px' }}><div className="train-loader"></div><h3>Retrieving E-Ticket...</h3></div>;
  }

  if (!ticketData) {
    return (
      <div style={{ textAlign: 'center', padding: '100px' }}>
        <h2>Ticket Not Found</h2>
        <p>The requested PNR might be invalid or the server is updating. Please check "My Bookings".</p>
        <Button onClick={() => window.location.href = '/bookings'} style={{ marginTop: '1rem' }}>My Bookings</Button>
      </div>
    );
  }

  // QR string payload
  const qrPayload = JSON.stringify({
    pnr: ticketData.pnr,
    train: ticketData.trainNumber,
    date: ticketData.journeyDate,
    passengers: ticketData.passengers.map(p => p.name).join(', ')
  });

  const confirmCancel = async () => {
    setShowCancelModal(false);
    try {
      showToast('Processing cancellation...', 'info');
      const res = await fetch(`http://localhost:5000/api/bookings/cancel/${ticketData.pnr}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      
      if (data.success) {
        showToast(`Ticket cancelled. Refund of ₹${data.refundAmount} initiated.`, 'success');
        setTicketData(prev => ({ ...prev, status: 'CANCELLED', refundAmount: data.refundAmount }));
      } else {
        showToast(data.error || 'Cancellation failed.', 'error');
      }
    } catch (e) {
      showToast('Server error during cancellation.', 'error');
    }
  };

  return (
    <div className="ticket-wrapper animate-fade-in" style={{ padding: '2rem 1rem' }}>
      
      {showCancelModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <Card style={{ maxWidth: '400px', width: '90%', textAlign: 'center', padding: '2rem' }}>
            <h3 style={{ color: 'var(--danger)', marginBottom: '1rem' }}>Cancel Ticket?</h3>
            <p style={{ color: 'var(--text-dark)', marginBottom: '2rem' }}>Are you sure you want to cancel PNR: <strong>{ticketData.pnr}</strong>? Refund will be added to your wallet.</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
              <Button variant="outline" onClick={() => setShowCancelModal(false)}>No, Keep Ticket</Button>
              <Button variant="primary" style={{ background: 'var(--danger)', borderColor: 'var(--danger)', color: 'white' }} onClick={confirmCancel}>Yes, Cancel Now</Button>
            </div>
          </Card>
        </div>
      )}

      <div className="ticket-header-row no-print">
        <h2 style={{ color: 'var(--text-dark)' }}>Your E-Ticket</h2>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {ticketData.status === 'CONFIRMED' && (
            <Button variant="outline" onClick={() => setShowCancelModal(true)} style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
              Cancel Ticket
            </Button>
          )}
          <Button variant="outline" onClick={handleShare} title="Share Ticket"><Share2 size={18} /></Button>
          <Button variant="outline" onClick={handleEmail} title="Email Ticket"><Mail size={18} /></Button>
          <Button variant="outline" onClick={handlePrint}><Printer size={18} /> Print</Button>
          <Button onClick={handleDownloadPDF}><Download size={18} /> Download</Button>
        </div>
      </div>

      <div className="ticket-container" ref={ticketRef}>
        {isLoading && (
          <div className="loading-overlay">
            <div className="train-loader"></div>
          </div>
        )}

        <div className="ticket-top">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>PNR No.</p>
              <h3 style={{ fontSize: '1.5rem', letterSpacing: '1px' }}>{ticketData.pnr}</h3>
              <span className={`badge ${getStatusClass(ticketData.status)}`}>{ticketData.status}</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem' }}>Train</p>
              <h3>{ticketData.trainName} ({ticketData.trainNumber})</h3>
              <p style={{ fontWeight: 600, color: 'var(--primary-blue)', marginTop: '0.2rem' }}>Coach: {ticketData.coach}</p>
            </div>
          </div>
          
          <div className="station-info">
            <div className="station-text">
              <h2 style={{ color: 'var(--primary-blue)' }}>{ticketData.sourceCode}</h2>
              <div className="tooltip">{ticketData.sourceName}</div>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginTop: '0.5rem' }}>{ticketData.departureTime}</p>
            </div>
            
            <div className="journey-line"></div>
            
            <div className="station-text">
              <h2 style={{ color: 'var(--primary-blue)' }}>{ticketData.destCode}</h2>
              <div className="tooltip">{ticketData.destName}</div>
              <p style={{ color: 'var(--text-light)', fontSize: '0.9rem', marginTop: '0.5rem' }}>{ticketData.arrivalTime}</p>
            </div>
          </div>
        </div>

        <div className="ticket-body">
          <div className="ticket-details">
            <h4 style={{ color: 'var(--text-dark)', marginBottom: '0.5rem' }}>Passenger Details</h4>
            <div style={{ overflowX: 'auto' }}>
              <table className="passenger-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Age/Sex</th>
                    <th>Seat</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ticketData.passengers.map((p, idx) => (
                    <tr key={idx}>
                      <td>{p.name}</td>
                      <td>{p.age}/{p.gender}</td>
                      <td>{p.seat}</td>
                      <td style={{ color: p.status === 'CNF' ? 'var(--success)' : 'inherit', fontWeight: 'bold' }}>{p.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Total Fare</p>
                <p style={{ fontWeight: 'bold', fontSize: '1.2rem', color: 'var(--primary-blue)' }}>₹{ticketData.fare}</p>
              </div>
              <div>
                <p style={{ color: 'var(--text-light)', fontSize: '0.85rem' }}>Journey Date</p>
                <p style={{ fontWeight: 600 }}>{ticketData.journeyDate}</p>
              </div>
            </div>
          </div>

          <div className="ticket-sidebar">
            <div className="qr-container">
              <QRCodeCanvas value={qrPayload} size={130} level="M" />
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-light)', textAlign: 'center', margin: '0.5rem 0' }}>Scan for authentic details</p>
            
            <div className="barcode-container">
              <Barcode value={ticketData.pnr} width={1.5} height={40} fontSize={12} displayValue={false} background="transparent" />
            </div>
          </div>
        </div>

        <div className="ticket-footer-dark">
          <div>
            Booking Time: <b style={{ fontWeight: 500, letterSpacing: '0.5px' }}>{ticketData.bookingTime}</b>
          </div>
          <div>
            Transaction ID: <b style={{ fontWeight: 500, letterSpacing: '0.5px' }}>{ticketData.transactionId}</b>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Ticket;
