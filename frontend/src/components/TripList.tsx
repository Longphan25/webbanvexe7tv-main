// src/components/TripListAdmin.tsx
import React, { useEffect, useState } from 'react';
import { Bus, Calendar, Clock, Users } from 'lucide-react';

type Trip = {
  _id: string;
  route: { from_city: string; to_city: string };
  bus: { license_plate: string; bus_type: string; seat_count: number };
  start_time: string;
  end_time?: string | null;
  status: 'scheduled' | 'departed' | 'completed' | 'cancelled';
};

type Booking = {
  _id: string;
  seat_number: string;
  passenger_name: string;
  status: 'booked' | 'checked_in';
};

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5173';

const TripList: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Record<string, Booking[]>>({});

  useEffect(() => {
    fetch(`${API_BASE}/api/trips`)
      .then(res => res.json())
      .then((data: Trip[]) => {
        setTrips(data);
        return data;
      })
      .then(trips => {
        // load bookings for each trip
        trips.forEach(trip => {
          fetch(`${API_BASE}/api/bookings?tripId=${trip._id}`)
            .then(res => res.json())
            .then((bks: Booking[]) => {
              setBookings(prev => ({ ...prev, [trip._id]: bks }));
            });
        });
      })
      .catch(err => setError(err.message || 'Lỗi tải dữ liệu chuyến'))
      .finally(() => setLoading(false));
  }, []);

  const fmtTime = (iso?: string | null) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' } as any);
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Danh sách chuyến</h1>
      {loading ? (
        <p>Đang tải chuyến…</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : trips.length === 0 ? (
        <p>Chưa có chuyến nào</p>
      ) : (
        <div className="space-y-6">
          {trips.map(trip => (
            <div key={trip._id} className="bg-white p-6 rounded-xl shadow-md">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                  <Bus className="w-5 h-5 text-blue-600" />
                  <span className="font-bold">{trip.bus.license_plate || '-'}</span>
                  <span className="text-gray-500">({trip.bus.bus_type || '-'})</span>
                </div>
                <span className={`px-2 py-1 rounded-lg text-white ${trip.status === 'scheduled' ? 'bg-blue-600' : trip.status === 'departed' ? 'bg-yellow-500' : trip.status === 'completed' ? 'bg-green-600' : 'bg-red-600'}`}>
                  {trip.status}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-gray-700 mb-4">
                <div>
                  <Calendar className="inline w-4 h-4 mr-1" />
                  <span>Ngày khởi hành: {fmtTime(trip.start_time)}</span>
                </div>
                <div>
                  <Clock className="inline w-4 h-4 mr-1" />
                  <span>Giờ kết thúc: {fmtTime(trip.end_time)}</span>
                </div>
                <div>
                  <Users className="inline w-4 h-4 mr-1" />
                  <span>Số ghế: {trip.bus.seat_count}</span>
                </div>
                <div>
                  <span>Tuyến: {trip.route.from_city} → {trip.route.to_city}</span>
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Danh sách khách</h3>
                {bookings[trip._id]?.length ? (
                  <ul className="list-disc list-inside text-gray-700">
                    {bookings[trip._id].map(b => (
                      <li key={b._id}>{b.passenger_name} - Ghế {b.seat_number} ({b.status})</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500">Chưa có khách đặt</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TripList;
