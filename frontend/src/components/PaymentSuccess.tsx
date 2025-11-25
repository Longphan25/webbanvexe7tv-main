import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle, Bus, MapPin, Clock } from 'lucide-react';
import QRCode from 'react-qr-code';

type SuccessPayload = {
  bookingId: string;
  paymentId: string;
  route: { from: string; to: string; durationMin: number | null };
  times: { departureTime: string; arrivalTime: string | null };
  bus: { busType: string; licensePlate?: string; seatCount: number };
  seats: (number|string)[];
  seatLabels?: string[]; // thêm seat label
  passenger?: { name?: string; phone?: string; email?: string; note?: string } | null;
  pricePerSeat: number;
  totalAmount: number;
  paymentMethod: 'momo'|'banking'|'cod';
  status?: 'confirmed'|'pending';
};

const PaymentSuccess: React.FC = () => {
  const { state } = useLocation();
  const navigate = useNavigate();
  const s = (state || null) as SuccessPayload | null;

  useEffect(() => {
    if (!s) navigate('/');
  }, [s, navigate]);

  if (!s) return null;

  const fmtTime = (iso?: string | null) => iso ? new Date(iso).toLocaleTimeString('vi-VN', {hour:'2-digit',minute:'2-digit'}) : '-';
  const fmtDate = (iso?: string | null) => iso ? new Date(iso).toLocaleDateString('vi-VN') : '-';

  const passenger = s.passenger || { name:'-', phone:'-', email:'-', note:'' };
  const seatList = s.seatLabels?.length ? s.seatLabels.join(', ') : s.seats.join(', ');

  const qrValue = s.paymentMethod === 'momo'
    ? `MOMO|Amount:${s.totalAmount}|Booking:${s.bookingId}`
    : s.paymentMethod === 'banking'
      ? `BANK|Amount:${s.totalAmount}|Booking:${s.bookingId}`
      : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center py-4">
          <div className="flex items-center">
            <Bus className="h-8 w-8 text-blue-600" />
            <h1 className="ml-2 text-2xl font-bold text-gray-900">VeXe7TV</h1>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
            <CheckCircle className="h-12 w-12 text-green-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Đặt vé thành công!</h2>
          <p className="text-gray-600">Mã đặt vé: {s.bookingId}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Vé điện tử */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-2 border-green-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">Vé điện tử</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${s.status==='confirmed'?'bg-green-100 text-green-800':'bg-yellow-100 text-yellow-800'}`}>
                  {s.status==='confirmed'?'Đã thanh toán':'Chưa thanh toán'}
                </span>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4">
                {/* Thông tin chuyến đi */}
                <div className="flex items-center justify-between mb-4">
                  <div className="text-center">
                    <MapPin className="h-6 w-6 text-blue-600 mx-auto mb-1"/>
                    <div className="font-semibold">{s.route.from}</div>
                    <div className="text-sm text-gray-600">{fmtDate(s.times.departureTime)} {fmtTime(s.times.departureTime)}</div>
                  </div>
                  <div className="flex-1 mx-4">
                    <div className="border-t border-dashed border-gray-300"></div>
                    <div className="text-center mt-1">
                      <Clock className="h-4 w-4 inline mr-1"/>
                      <span className="text-sm text-gray-600">
                        {s.route.durationMin ? `${Math.floor(s.route.durationMin/60)}h ${s.route.durationMin%60}m` : '-'}
                      </span>
                    </div>
                  </div>
                  <div className="text-center">
                    <MapPin className="h-6 w-6 text-green-600 mx-auto mb-1"/>
                    <div className="font-semibold">{s.route.to}</div>
                    <div className="text-sm text-gray-600">{fmtTime(s.times.arrivalTime)}</div>
                  </div>
                </div>

                {/* Thông tin xe + ghế + hành khách */}
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><span className="text-gray-600">Ghế:</span> <span className="ml-2 font-medium">{seatList}</span></div>
                  <div><span className="text-gray-600">Loại xe:</span> <span className="ml-2 font-medium">{s.bus.busType}</span></div>
                  <div><span className="text-gray-600">Biển số:</span> <span className="ml-2 font-medium">{s.bus.licensePlate || '-'}</span></div>
                  <div><span className="text-gray-600">Hành khách:</span> <span className="ml-2 font-medium">{passenger.name}</span></div>
                  <div><span className="text-gray-600">SĐT:</span> <span className="ml-2 font-medium">{passenger.phone}</span></div>
                </div>

                {/* QR Code */}
                {qrValue && (
                  <div className="mt-4 text-center">
                    <p className="text-sm text-gray-700 mb-2">Quét QR để thanh toán {s.paymentMethod==='momo'?'MoMo':'Ngân hàng'}:</p>
                    <div className="inline-block bg-white p-2 rounded-lg shadow">
                      <QRCode value={qrValue} size={150}/>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">Số tiền: {s.totalAmount.toLocaleString()}₫</p>
                  </div>
                )}
              </div>

              <button onClick={()=>window.print()} className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors">
                In / Tải vé điện tử
              </button>
            </div>
          </div>

          {/* Chi tiết thanh toán */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-4">Chi tiết thanh toán</h3>
              <div className="space-y-3 mb-4">
                <div className="flex justify-between"><span className="text-gray-600">Mã đặt vé:</span><span className="font-medium">{s.bookingId}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Mã thanh toán:</span><span className="font-medium">{s.paymentId}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Phương thức:</span><span className="font-medium">{s.paymentMethod==='momo'?'Ví MoMo':s.paymentMethod==='cod'?'Thanh toán tại xe':'Chuyển khoản'}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Số ghế:</span><span className="font-medium">{seatList}</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Giá vé/ghế:</span><span className="ml-2 font-medium">{(s.pricePerSeat||0).toLocaleString()}₫</span></div>
                <div className="flex justify-between"><span className="text-gray-600">Tổng thanh toán:</span><span className="text-green-600 font-bold">{(s.totalAmount||0).toLocaleString()}₫</span></div>
              </div>
              <button onClick={()=>navigate('/')} className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors font-medium">Về trang chủ</button>
            </div>
          </div>
        </div>

        <div className="mt-12 text-center text-sm text-gray-500">
          Cần hỗ trợ? Hotline 1900 1234 • support@vexe7tv.com
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccess;
