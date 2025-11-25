import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const API_BASE = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5173';

interface User { name: string; phone: string; }
interface Bus { license_plate: string; bus_type: string; seat_count: number; }
interface Driver { name: string; }
interface Assistant { name: string; }
interface Trip {
  _id: string;
  start_time: string;
  end_time: string;
  base_price: number;
  bus: Bus;
  driver: Driver;
  assistants: Assistant[];
  bookings: { seat_numbers: string[]; user: User }[];
}

const TripDetail: React.FC = () => {
  const { tripId } = useParams();
  const navigate = useNavigate();
  const [trip, setTrip] = useState<Trip | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);

  useEffect(() => {
    fetch(`${API_BASE}/api/trips/${tripId}`)
      .then(res => res.json())
      .then(data => setTrip(data.trip))
      .catch(err => console.error(err));
  }, [tripId]);

  const bookedSeats = trip?.bookings.flatMap(b => b.seat_numbers) || [];

  const toggleSeat = (seat: string) => {
    if (bookedSeats.includes(seat)) return;
    setSelectedSeats(prev =>
      prev.includes(seat) ? prev.filter(s => s !== seat) : [...prev, seat]
    );
  };

  const handleBook = async () => {
    if (selectedSeats.length === 0) return alert('Vui lòng chọn ghế');
    const res = await fetch(`${API_BASE}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tripId, seat_numbers: selectedSeats }),
      credentials: 'include'
    });
    const data = await res.json();
    if (!res.ok) return alert(data.message || 'Đặt vé thất bại');
    navigate(`/payment/${data.booking._id}`);
  };

  if (!trip) return <div>Đang tải...</div>;

  return (
    <div>
      <h2>Thông tin chuyến đi</h2>
      <p>Ngày khởi hành: {new Date(trip.start_time).toLocaleString()}</p>
      <p>Xe: {trip.bus.license_plate} - {trip.bus.bus_type}</p>
      <p>Tài xế: {trip.driver.name}</p>
      <p>Phụ xe: {trip.assistants.map(a => a.name).join(', ')}</p>

      <h3>Sơ đồ ghế</h3>
      <div className="grid grid-cols-8 gap-2">
        {Array.from({ length: trip.bus.seat_count }, (_, i) => {
          const seatNum = `A${i + 1}`;
          const isBooked = bookedSeats.includes(seatNum);
          const isSelected = selectedSeats.includes(seatNum);
          return (
            <div
              key={seatNum}
              onClick={() => toggleSeat(seatNum)}
              className={`p-2 text-center border rounded cursor-pointer 
                ${isBooked ? 'bg-red-400 cursor-not-allowed' : isSelected ? 'bg-yellow-300' : 'bg-green-300'}`}
            >
              {seatNum}
            </div>
          );
        })}
      </div>
      <button onClick={handleBook} className="mt-4 p-2 bg-blue-600 text-white rounded">Đặt vé</button>
    </div>
  );
};

export default TripDetail;
