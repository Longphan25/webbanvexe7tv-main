// BankTransferPage.tsx
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bus, MapPin, Clock, CreditCard, Lock } from 'lucide-react';

const API_BASE = 'http://localhost:5173';

type BookingPending = {
  bookingId: string;
  tripId: string;
  seats: (number|string)[];
  passenger: { name: string; phone: string; email?: string; note?: string };
  route: { from: string; to: string; durationMin: number | null };
  times: { departureTime: string; arrivalTime: string | null };
  bus: { busType: string; seatCount: number };
  totalAmount: number;
  paymentMethod: 'banking';
  bankInfo: {
    accountNumber: string;
    accountName: string;
    bankName: string;
    content: string;
  };
};

const BankTransferPage: React.FC = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const booking = (state || null) as BookingPending | null;

  const [isProcessing, setIsProcessing] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!booking) {
    navigate('/');
    return null;
  }

  const handleConfirmPayment = async () => {
    setErr(null);
    try {
      setIsProcessing(true);
      const res = await fetch(`${API_BASE}/api/bookings/confirm-banking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ bookingId: booking.bookingId })
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e?.error || 'Xác nhận thanh toán thất bại');
      }
      const data = await res.json();
      navigate('/payment-success', { state: data });
    } catch (e: any) {
      setErr(e?.message || 'Xác nhận thanh toán thất bại');
    } finally {
      setIsProcessing(false);
    }
  };

  const fmtTime = (iso?: string | null) => {
    if (!iso) return '-';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center py-4">
            <Bus className="h-8 w-8 text-blue-600" />
            <h1 className="ml-2 text-2xl font-bold text-gray-900">VeXe7TV</h1>
          </div>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">Thông tin chuyển khoản</h2>
          <div className="space-y-2 text-sm">
            <p><span className="font-semibold">Ngân hàng:</span> {booking.bankInfo.bankName}</p>
            <p><span className="font-semibold">Chủ tài khoản:</span> {booking.bankInfo.accountName}</p>
            <p><span className="font-semibold">Số tài khoản:</span> {booking.bankInfo.accountNumber}</p>
            <p><span className="font-semibold">Số tiền:</span> {booking.totalAmount.toLocaleString()}₫</p>
            <p><span className="font-semibold">Nội dung chuyển khoản:</span> {booking.bankInfo.content}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4">Thông tin chuyến đi</h2>
          <div className="space-y-2 text-sm">
            <p><span className="font-semibold">Điểm đi:</span> {booking.route.from}</p>
            <p><span className="font-semibold">Điểm đến:</span> {booking.route.to}</p>
            <p><span className="font-semibold">Loại xe:</span> {booking.bus.busType}</p>
            <p><span className="font-semibold">Ghế:</span> {booking.seats.join(', ')}</p>
            <p><span className="font-semibold">Hành khách:</span> {booking.passenger.name}</p>
            <p><span className="font-semibold">SĐT:</span> {booking.passenger.phone}</p>
          </div>
        </div>

        {err && <div className="text-red-600">{err}</div>}

        <button
          onClick={handleConfirmPayment}
          disabled={isProcessing}
          className={`w-full py-3 px-4 rounded-lg font-medium text-lg transition-colors flex items-center justify-center ${isProcessing ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
        >
          {isProcessing ? 'Đang xác nhận...' : 'Tôi đã chuyển tiền'}
        </button>
      </div>
    </div>
  );
};

export default BankTransferPage;
