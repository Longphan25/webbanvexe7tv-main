import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bus, MapPin, Clock, X } from 'lucide-react';

const API_BASE = 'http://localhost:3000';

type PaymentState = {
  tripId: string;
  seats: (number | string)[];
  seatLabels?: string[];
  passenger: { name: string; phone: string; email?: string; note?: string };
  stops?: { pickupId?: string; dropoffId?: string; pickupName?: string; dropoffName?: string };
  route?: { from?: string; to?: string; durationMin?: number | null };
  bus?: { busType?: string; licensePlate?: string; seatCount?: number };
  driver?: { name?: string; phone?: string };
  times?: { departureTime?: string; arrivalTime?: string | null };
  pricePerSeat?: number;
};

const banks = [
  { id: 'vietcombank', name: 'Vietcombank', logo: 'https://www.inlogo.vn/vnt_upload/File/Image/logo_VCB_828891.jpg' },
  { id: 'techcombank', name: 'Techcombank', logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQkBO5EfuyJTB10_NIw8UMt_Wtuyiiq5bf_hw&s' },
  { id: 'acb', name: 'ACB', logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT2Urx4sixhjcyqumnBWf94nnfwFMzi409zPw&s' },
  { id: 'bidv', name: 'BIDV', logo: 'https://thietkelogo.mondial.vn/wp-content/uploads/2024/02/bidv-logo-brandlogos.net_.png' },
  { id: 'vietinbank', name: 'VietinBank', logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSEJImYc4gGne8w6O6wR9Hz4MOhq-m6CgL_BA&s' },
  { id: 'mbbank', name: 'MBBank', logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSN6bJrVKBRbyKdK5i4EKyttKMxLW0WhPKf4g&s' },
  { id: 'VIB', name: 'VIB', logo: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnz2MVruBx9W8KWakJX3O9Cgaaes4e0usNiA&s' },
  { id: 'SHB', name: 'SHB', logo: 'https://upload.wikimedia.org/wikipedia/commons/2/22/Logo_SHB.jpeg' }
];

// Component chọn phương thức thanh toán
const PaymentMethodSelector: React.FC<{
  method: string;
  setMethod: (m: any) => void;
  selectedBank: string | null;
  setSelectedBank: (id: string) => void;
}> = ({ method, setMethod, selectedBank, setSelectedBank }) => (
  <div className="space-y-3">
    {['momo', 'banking', 'cod'].map(pm => {
      const isActive = method === pm;
      return (
        <div
          key={pm}
          className={`border-2 rounded-xl p-4 cursor-pointer flex flex-col md:flex-row md:items-center justify-between transition-all hover:shadow-md
            ${isActive ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}
          onClick={() => setMethod(pm as any)}
        >
          <span className="font-semibold text-lg mb-2 md:mb-0">
            {pm === 'momo' ? 'Ví MoMo' : pm === 'banking' ? 'Chuyển khoản' : 'Thanh toán tại xe'}
          </span>

          {pm === 'banking' && isActive && (
            <div className="flex space-x-3 flex-wrap mt-2">
              {banks.map(b => (
                <div
                  key={b.id}
                  className="flex flex-col items-center cursor-pointer"
                  onClick={() => setSelectedBank(b.id)}
                >
                  <img
                    src={b.logo}
                    alt={b.name}
                    title={b.name}
                    className={`h-12 w-12 rounded-lg border p-1 transition-transform hover:scale-105
                      ${selectedBank === b.id ? 'border-blue-500' : 'border-gray-200'}`}
                  />
                  <span className="text-xs mt-1">{b.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    })}
  </div>
);

const PaymentPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const st = (location.state || {}) as PaymentState;

  const [paymentMethod, setPaymentMethod] = useState<'momo' | 'banking' | 'cod'>('banking');
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [passenger, setPassenger] = useState(st.passenger);
  const [showQR, setShowQR] = useState(false);
  const [qrTimer, setQrTimer] = useState(300);

  const totalAmount = useMemo(() => {
    const price = Number(st.pricePerSeat || 0);
    return price * (st.seats?.length || 0);
  }, [st.pricePerSeat, st.seats]);

  if (!st?.tripId || !Array.isArray(st?.seats)) {
    navigate('/');
    return null;
  }

  const fmtTime = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '-';
  const fmtDate = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString('vi-VN') : '-';

  const handlePayment = async () => {
    setErr(null);
    if (paymentMethod === 'momo') {
      setShowQR(true);
      setQrTimer(300);
      return;
    }
    if (paymentMethod === 'banking' && !selectedBank) {
      setErr('Vui lòng chọn ngân hàng');
      return;
    }

    try {
      setIsProcessing(true);
      const res = await fetch(`${API_BASE}/api/bookings/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          tripId: st.tripId,
          seatNumbers: st.seats,
          passenger,
          paymentMethod,
          bankId: selectedBank,
          amount: totalAmount,
          stops: st.stops
        })
      });
      if (!res.ok) {
        const e = await res.json().catch(() => ({}));
        throw new Error(e?.error || `HTTP ${res.status}`);
      }
      const payload = await res.json();
      navigate('/payment-success', { state: payload });
    } catch (e: any) {
      setErr(e?.message || 'Có lỗi khi thanh toán');
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    if (!showQR) return;
    if (qrTimer <= 0) {
      setErr('QR MoMo hết hạn. Vui lòng thử lại');
      setShowQR(false);
      return;
    }
    const timer = setInterval(() => setQrTimer(prev => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [showQR, qrTimer]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center py-4">
          <button onClick={() => navigate(-1)} className="flex items-center text-gray-600 hover:text-blue-600 mr-4">
            <ArrowLeft className="h-5 w-5 mr-2" /> Quay lại
          </button>
          <div className="flex items-center">
            <Bus className="h-8 w-8 text-blue-600" />
            <h1 className="ml-2 text-2xl font-bold text-gray-900">VeXe7TV</h1>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {err && <div className="text-red-600 mb-4 col-span-full">{err}</div>}

        {/* Left: thông tin chuyến đi + hành khách */}
        <div className="space-y-6">
          {/* Thông tin chuyến đi */}
          <div className="bg-white rounded-xl shadow-md p-6 space-y-2">
            <h3 className="text-xl font-bold mb-2">Thông tin chuyến đi</h3>
            <div className="flex justify-between items-center mb-3">
              <div className="text-center">
                <MapPin className="h-6 w-6 text-blue-600 mx-auto mb-1" />
                <div className="font-semibold">{st.stops?.pickupName || st.route?.from || '-'}</div>
                <div className="text-sm text-gray-600">{fmtDate(st.times?.departureTime)} {fmtTime(st.times?.departureTime)}</div>
              </div>
              <div className="flex-1 mx-4">
                <div className="border-t border-dashed border-gray-300"></div>
                <div className="text-center mt-1">
                  <Clock className="h-4 w-4 inline mr-1" />
                  <span className="text-sm text-gray-600">{st.route?.durationMin ? `${Math.floor(st.route.durationMin/60)}h ${st.route.durationMin%60}m` : '-'}</span>
                </div>
              </div>
              <div className="text-center">
                <MapPin className="h-6 w-6 text-green-600 mx-auto mb-1" />
                <div className="font-semibold">{st.stops?.dropoffName || st.route?.to || '-'}</div>
                <div className="text-sm text-gray-600">{fmtTime(st.times?.arrivalTime)}</div>
              </div>
            </div>
            <div className="text-sm text-gray-600 space-y-1">
              <div>Loại xe: {st.bus?.busType || '-'}</div>
              <div>Biển số: {st.bus?.licensePlate || '-'}</div>
              <div>Tài xế: {st.driver?.name || '-'}</div>
              <div>SĐT tài xế: {st.driver?.phone || '-'}</div>
              <div>Số ghế: {(st.seatLabels || st.seats).join(', ')}</div>
            </div>
          </div>

          {/* Thông tin hành khách */}
          <div className="bg-white rounded-xl shadow-md p-6 space-y-2">
            <h3 className="text-xl font-bold mb-2">Thông tin hành khách</h3>
            <div className="space-y-3 text-sm">
              {['name', 'phone', 'email', 'note'].map(f => (
                <div key={f} className="flex flex-col sm:flex-row justify-between items-center">
                  <span className="mb-1 sm:mb-0">{f === 'name' ? 'Họ và tên' : f === 'phone' ? 'Số điện thoại' : f === 'email' ? 'Email' : 'Ghi chú'}:</span>
                  <input
                    className="border rounded px-2 py-1 w-full sm:w-2/3"
                    value={(passenger as any)[f] || ''}
                    onChange={e => setPassenger({ ...passenger, [f]: e.target.value })}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Thanh toán */}
        <div className="space-y-6">
          {!showQR ? (
            <div className="bg-white rounded-xl shadow-md p-6 space-y-4">
              <h3 className="text-xl font-bold mb-2">Thanh toán</h3>
              <PaymentMethodSelector
                method={paymentMethod}
                setMethod={setPaymentMethod}
                selectedBank={selectedBank}
                setSelectedBank={setSelectedBank}
              />
              <div className="mt-6 border-t pt-3 flex justify-between text-lg font-bold">
                <span>Tổng thanh toán:</span>
                <span className="text-blue-600">{totalAmount.toLocaleString()}₫</span>
              </div>
              <button
                onClick={handlePayment}
                disabled={isProcessing}
                className={`w-full py-3 px-4 mt-4 rounded-xl font-medium text-lg flex items-center justify-center transition-colors
                  ${isProcessing ? 'bg-gray-400 text-gray-200 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
              >
                {isProcessing ? 'Đang xử lý...' : 'Thanh toán'}
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-md p-6 text-center relative">
              <button onClick={() => setShowQR(false)} className="absolute top-4 right-4"><X className="h-6 w-6" /></button>
              <div className="w-48 h-48 bg-pink-100 flex items-center justify-center text-pink-600 font-bold text-3xl rounded-xl mx-auto shadow-md">
                QR
              </div>
              <p className="text-sm text-gray-600 mt-2">Quét QR để thanh toán MoMo</p>
              <p className="text-red-500 font-semibold mt-1 text-lg">
                Hết hạn trong: {Math.floor(qrTimer/60)}:{('0' + (qrTimer % 60)).slice(-2)}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default PaymentPage;
