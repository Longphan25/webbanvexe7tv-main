// src/components/AssistantCheckin.tsx
import React, { useEffect, useState } from 'react';
import { Users, Bus, Calendar, Clock } from 'lucide-react';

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
  seat_number: string;
  phone?: string;
  status: 'pending' | 'paid' | 'checked_in';
};

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000';

const AssistantCheckin: React.FC = () => {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'paid' | 'checked_in'>('all');

  // Lấy chuyến trong ngày
  useEffect(() => {
    const fetchTrips = async () => {
      try {
        setLoading(true);
        const today = new Date().toISOString().split('T')[0];
        const res = await fetch(`${API_BASE}/api/trips?date=${today}`);
        const data: Trip[] = await res.json();
        setTrips(data);
        if (data.length > 0) setSelectedTripId(data[0]._id);
      } catch (e: any) {
        setError(e?.message || 'Lỗi tải chuyến');
      } finally {
        setLoading(false);
      }
    };
    fetchTrips();
  }, []);

  // Poll danh sách khách theo trip
  useEffect(() => {
    if (!selectedTripId) return;
    let mounted = true;
    let timeoutId: ReturnType<typeof setTimeout>;

    const fetchBookings = async () => {
      try {
        const res = await fetch(`${API_BASE}/api/bookings?tripId=${selectedTripId}`);
        const data: Booking[] = await res.json();
        if (!mounted) return;
        setBookings(data);
      } catch (e) {
        console.error(e);
      } finally {
        timeoutId = setTimeout(fetchBookings, 5000); // polling 5s
      }
    };

    fetchBookings();

    return () => {
      mounted = false;
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [selectedTripId]);

  const handleCheckin = async (bookingId: string) => {
    try {
      await fetch(`${API_BASE}/api/bookings/${bookingId}/checkin`, { method: 'PATCH' });
      setBookings(prev =>
        prev.map(b => (b._id === bookingId ? { ...b, status: 'checked_in' } : b))
      );
    } catch (e) {
      console.error('Check-in thất bại', e);
    }
  };

  const fmtTime = (iso?: string) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const filteredBookings = bookings.filter(b => filterStatus === 'all' || b.status === filterStatus);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Check-in khách</h1>
      {loading ? (
        <p>Đang tải dữ liệu…</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : trips.length === 0 ? (
        <p>Không có chuyến nào hôm nay</p>
      ) : (
        <div className="space-y-6">
          <div className="mb-4">
            <label className="block font-medium mb-2">Chọn chuyến:</label>
            <select
              className="border rounded-lg px-3 py-2"
              value={selectedTripId || ''}
              onChange={e => setSelectedTripId(e.target.value)}
            >
              {trips.map(t => (
                <option key={t._id} value={t._id}>
                  {t.route.from_city} → {t.route.to_city} | {fmtTime(t.start_time)} | {t.bus.license_plate}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-4 mb-4">
            <label className="font-medium">Lọc trạng thái:</label>
            <select
              className="border rounded-lg px-2 py-1"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value as any)}
            >
              <option value="all">Tất cả</option>
              <option value="pending">Chưa thanh toán</option>
              <option value="paid">Đã thanh toán</option>
              <option value="checked_in">Đã lên xe</option>
            </select>
          </div>

          <div className="bg-white rounded-xl shadow-md p-4">
            <h2 className="text-xl font-bold mb-4">Danh sách khách</h2>
            {filteredBookings.length === 0 ? (
              <p>Không có khách phù hợp.</p>
            ) : (
              <table className="w-full table-auto border-collapse">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border px-2 py-1">Số ghế</th>
                    <th className="border px-2 py-1">Tên khách</th>
                    <th className="border px-2 py-1">SĐT</th>
                    <th className="border px-2 py-1">Trạng thái</th>
                    <th className="border px-2 py-1">Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map(b => (
                    <tr
                      key={b._id}
                      className={b.status === 'checked_in' ? 'bg-green-50' : ''}
                    >
                      <td className="border px-2 py-1 text-center">{b.seat_number}</td>
                      <td className="border px-2 py-1">{b.passenger_name}</td>
                      <td className="border px-2 py-1">{b.phone || '-'}</td>
                      <td className="border px-2 py-1 text-center">
                        {b.status === 'pending' ? 'Chưa thanh toán' : b.status === 'paid' ? 'Đã thanh toán' : 'Đã lên xe'}
                      </td>
                      <td className="border px-2 py-1 text-center">
                        {b.status !== 'checked_in' && (
                          <button
                            className="bg-blue-600 text-white px-2 py-1 rounded hover:bg-blue-700"
                            onClick={() => handleCheckin(b._id)}
                          >
                            Check-in
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AssistantCheckin;
