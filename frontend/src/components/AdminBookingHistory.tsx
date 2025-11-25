// src/components/AdminBookingHistory.tsx
import React, { useEffect, useState } from 'react';
import { Calendar, Clock, Bus, Users } from 'lucide-react';

type Trip = {
  _id: string;
  route: { from_city: string; to_city: string };
  bus: { license_plate: string; bus_type: string };
  start_time: string;
  status: 'scheduled' | 'departed' | 'completed' | 'cancelled';
};

type Booking = {
  _id: string;
  tripId: string;
  passenger_name: string;
  phone?: string;
  seat_number: string;
  status: 'pending' | 'paid' | 'checked_in';
};

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

const AdminBookingHistory: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [trips, setTrips] = useState<Record<string, Trip>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const tripsRes = await fetch(`${API_BASE}/api/trips`);
        const tripsData: Trip[] = await tripsRes.json();
        const tripsMap: Record<string, Trip> = {};
        tripsData.forEach(t => tripsMap[t._id] = t);
        setTrips(tripsMap);

        const bookingsRes = await fetch(`${API_BASE}/api/bookings`);
        const bookingsData: Booking[] = await bookingsRes.json();
        setBookings(bookingsData);
      } catch (e: any) {
        setError(e?.message || 'Lỗi tải dữ liệu');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const fmtTime = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' } as any);
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Lịch sử đặt vé</h1>
      {loading ? (
        <p>Đang tải dữ liệu…</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : bookings.length === 0 ? (
        <p>Chưa có đặt vé nào</p>
      ) : (
        <div className="space-y-4">
          {bookings.map(b => {
            const trip = trips[b.tripId];
            return (
              <div key={b._id} className="bg-white p-4 rounded-xl shadow-md">
                <div className="flex justify-between items-center mb-2">
                  <div className="flex items-center gap-2">
                    <Bus className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold">{trip?.bus.license_plate || '-'}</span>
                    <span className="text-gray-500">{trip?.bus.bus_type || '-'}</span>
                  </div>
                  <span className={`px-2 py-1 rounded-lg text-white ${
                    trip?.status === 'scheduled' ? 'bg-blue-600' :
                    trip?.status === 'departed' ? 'bg-yellow-500' :
                    trip?.status === 'completed' ? 'bg-green-600' :
                    'bg-red-600'
                  }`}>
                    {trip?.status || '-'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-gray-700 mb-2">
                  <div>
                    <Calendar className="inline w-4 h-4 mr-1" />
                    Ngày khởi hành: {fmtTime(trip?.start_time)}
                  </div>
                  <div>
                    <span>Tuyến: {trip?.route.from_city} → {trip?.route.to_city}</span>
                  </div>
                </div>

                <div className="border-t pt-2">
                  <p className="font-semibold">Thông tin khách:</p>
                  <ul className="list-disc list-inside text-gray-700">
                    <li>Tên: {b.passenger_name}</li>
                    <li>Số điện thoại: {b.phone || '-'}</li>
                    <li>Số ghế: {b.seat_number}</li>
                    <li>Trạng thái vé: {b.status}</li>
                  </ul>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminBookingHistory;
