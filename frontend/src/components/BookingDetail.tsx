import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bus } from 'lucide-react';

/** Types matching backend responses (extended/fail-safe) */
type TripDoc = {
  _id: string;
  route: {
    _id: string;
    name?: string;
    from_city?: string;
    to_city?: string;
    estimated_duration_min?: number;
  };
  bus: {
    _id: string;
    license_plate?: string;
    bus_type?: string;
    seat_count?: number;
    // optional: number of columns per row (backend preferred)
    seat_columns?: number;
    driver?: { name?: string; phone?: string } | null;
  } | null;
  start_time: string;
  end_time?: string | null;
  base_price?: number;
  status?: 'scheduled' | 'running' | 'finished';
};

type SeatDoc = {
  _id: string;
  trip: string;
  seat_number: string; // may contain chars (e.g. "1A")
  status: 'available' | 'reserved' | 'booked' | 'checked_in';
  booking_id?: string | null;
  passenger_name?: string | null;
};

type RouteStopDoc = {
  _id: string;
  route: string;
  stop_name: string;
  order: number;
  type: 'pickup' | 'dropoff' | 'both';
};

type TripDetailResponse = {
  trip: TripDoc;
  seats: SeatDoc[];
  stops?: RouteStopDoc[];
};

const API_BASE = (import.meta.env.VITE_BACKEND_URL as string) || 'http://localhost:5173';

const BookingDetail: React.FC = () => {
  const { routeId } = useParams<{ routeId: string }>();
  const navigate = useNavigate();

  const [allTrips, setAllTrips] = useState<TripDoc[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDoc | null>(null);
  const [tripDetail, setTripDetail] = useState<TripDetailResponse | null>(null);
  const [loadingTrips, setLoadingTrips] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(true);
  const [errTrips, setErrTrips] = useState<string | null>(null);
  const [errDetail, setErrDetail] = useState<string | null>(null);

  const [selectedSeats, setSelectedSeats] = useState<string[]>([]); // use string to support "1A"
  const [selectedPickupId, setSelectedPickupId] = useState<string | null>(null);
  const [selectedDropoffId, setSelectedDropoffId] = useState<string | null>(null);
  const [passengerInfo, setPassengerInfo] = useState({ name: '', phone: '', email: '', note: '' });

  /** Helpers */
  const fmtTime = (iso?: string | null) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  };

  const fmtDateTime = (iso?: string | null) => {
    if (!iso) return '-';
    const d = new Date(iso);
    return isNaN(d.getTime()) ? '-' : d.toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
  };

  const fmtDuration = (mins?: number) => {
    if (!mins && mins !== 0) return '-';
    const h = Math.floor((mins || 0) / 60);
    const m = (mins || 0) % 60;
    return `${h ? h + 'h ' : ''}${m ? m + 'm' : ''}`.trim() || '-';
  };

  const availableSeatsCount = useMemo(() => {
    return (tripDetail?.seats || []).filter(s => s.status === 'available').length;
  }, [tripDetail?.seats]);

  // Price per seat calculation based on stops (safe fallback)
  const computedPricePerSeat = useMemo(() => {
    const base = tripDetail?.trip?.base_price || selectedTrip?.base_price || 0;
    if (!tripDetail?.stops || !selectedPickupId || !selectedDropoffId) return base;
    const stops = [...tripDetail.stops].sort((a, b) => (a.order || 0) - (b.order || 0));
    const pickupIdx = stops.findIndex(s => s._id === selectedPickupId);
    const dropIdx = stops.findIndex(s => s._id === selectedDropoffId);
    if (pickupIdx === -1 || dropIdx === -1 || pickupIdx >= dropIdx) return base;
    const totalSegments = Math.max(1, stops.length - 1);
    const segmentsBetween = dropIdx - pickupIdx;
    const fraction = Math.min(1, segmentsBetween / totalSegments);
    let price = Math.round(base * fraction);
    if (price <= 0) price = Math.max(1, Math.floor(base * 0.2));
    return price;
  }, [tripDetail?.stops, selectedPickupId, selectedDropoffId, tripDetail?.trip?.base_price, selectedTrip?.base_price]);

  const computedTotalAmount = useMemo(() => {
    return computedPricePerSeat * selectedSeats.length;
  }, [computedPricePerSeat, selectedSeats.length]);

  /** Sorted seats (do not mutate original) */
  const seatsSorted = useMemo(() => {
    if (!tripDetail?.seats) return [] as SeatDoc[];
    return [...tripDetail.seats].sort((a, b) => {
      const aNum = parseInt(String(a.seat_number).replace(/\D/g, ''), 10) || 0;
      const bNum = parseInt(String(b.seat_number).replace(/\D/g, ''), 10) || 0;
      if (aNum !== bNum) return aNum - bNum;
      // fallback to string compare when numbers equal
      return String(a.seat_number).localeCompare(String(b.seat_number));
    });
  }, [tripDetail?.seats]);

  /** Compute columns for seat grid (prefer backend-provided seat_columns) */
  const seatColumns = useMemo(() => {
    const cols = tripDetail?.trip?.bus?.seat_columns;
    if (cols && Number.isInteger(cols) && cols > 0) return cols;
    const seatCount = tripDetail?.trip?.bus?.seat_count || 0;
    // heuristic defaults: small vans 2, minibuses 4, large 5-6
    if (seatCount <= 12) return 2;
    if (seatCount <= 24) return 4;
    if (seatCount <= 40) return 4;
    return 4;
  }, [tripDetail?.trip?.bus?.seat_columns, tripDetail?.trip?.bus?.seat_count]);

  /** Fetch trips */
  useEffect(() => {
    let mounted = true;
    setLoadingTrips(true);
    fetch(`${API_BASE}/api/trips`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: TripDoc[]) => {
        if (!mounted) return;
        const filtered = data.filter(t => t.route?._id === routeId);
        setAllTrips(filtered);
        setSelectedTrip(prev => prev && filtered.find(f => f._id === prev._id) ? prev : (filtered[0] || null));
      })
      .catch(e => mounted && setErrTrips(e.message || 'Lỗi tải danh sách chuyến'))
      .finally(() => mounted && setLoadingTrips(false));
    return () => { mounted = false; };
  }, [routeId]);

  /** Fetch trip detail */
  useEffect(() => {
    if (!selectedTrip?._id) {
      setTripDetail(null);
      return;
    }
    let mounted = true;
    setLoadingDetail(true);
    fetch(`${API_BASE}/api/trips/${selectedTrip._id}`)
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: TripDetailResponse) => mounted && setTripDetail(data))
      .catch(e => mounted && setErrDetail(e.message || 'Lỗi tải chi tiết chuyến'))
      .finally(() => mounted && setLoadingDetail(false));
    return () => { mounted = false; };
  }, [selectedTrip?._id]);

  // Reset selections when changing trip
  useEffect(() => {
    setSelectedSeats([]);
    setSelectedPickupId(null);
    setSelectedDropoffId(null);
    setPassengerInfo({ name: '', phone: '', email: '', note: '' });
  }, [selectedTrip?._id]);

  const handleSeatSelect = (seatNumber: string) => {
    const seat = tripDetail?.seats?.find(s => s.seat_number === String(seatNumber));
    if (!seat || seat.status !== 'available') return;
    setSelectedSeats(prev => prev.includes(seatNumber) ? prev.filter(s => s !== seatNumber) : [...prev, seatNumber]);
  };

  const handleBooking = () => {
    if (!tripDetail?.trip?._id) { alert('Chưa chọn chuyến'); return; }
    if (!selectedPickupId || !selectedDropoffId) { alert('Chọn điểm đón/trả'); return; }
    if (!passengerInfo.name || !passengerInfo.phone) { alert('Điền thông tin hành khách'); return; }
    if (selectedSeats.length === 0) { alert('Chọn ít nhất một ghế'); return; }

    const pickup = tripDetail.stops?.find(s => s._id === selectedPickupId);
    const dropoff = tripDetail.stops?.find(s => s._id === selectedDropoffId);
    if (!pickup || !dropoff || pickup.order >= dropoff.order) {
      alert('Điểm đón/trả không hợp lệ'); return;
    }

    // Prevent booking trips in the past
    if (new Date(tripDetail.trip.start_time).getTime() < Date.now()) {
      alert('Không thể đặt cho chuyến đã khởi hành (quá khứ).');
      return;
    }

    // Prepare payload (seats as strings)
    navigate('/payment', { state: {
      tripId: tripDetail.trip._id,
      seats: selectedSeats,
      passenger: passengerInfo,
      stops: { pickupId: pickup._id, dropoffId: dropoff._id, pickupName: pickup.stop_name, dropoffName: dropoff.stop_name },
      route: { from: tripDetail.trip.route?.from_city || '', to: tripDetail.trip.route?.to_city || '', durationMin: tripDetail.trip.route?.estimated_duration_min || 0 },
      bus: { busType: tripDetail.trip.bus?.bus_type || '', licensePlate: tripDetail.trip.bus?.license_plate || '', seatCount: tripDetail.trip.bus?.seat_count || 0 },
      times: { departureTime: tripDetail.trip.start_time, arrivalTime: tripDetail.trip.end_time || null },
      pricePerSeat: computedPricePerSeat
    }});
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center">
          <button onClick={() => navigate('/')} className="flex items-center text-gray-600 hover:text-blue-600 mr-4">
            <ArrowLeft className="h-5 w-5 mr-2" /> Quay lại
          </button>
          <Bus className="h-8 w-8 text-blue-600" />
          <h1 className="ml-2 text-2xl font-bold text-gray-900">VeXe7TV</h1>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Chọn chuyến */}
        <div className="mb-6">
          {loadingTrips ? <p>Đang tải danh sách chuyến…</p> :
            errTrips ? <p className="text-red-600">Lỗi: {errTrips}</p> :
              allTrips.length === 0 ? <p>Không có chuyến nào</p> : (
                <select
                  value={selectedTrip?._id || ''}
                  onChange={e => setSelectedTrip(allTrips.find(t => t._id === e.target.value) || null)}
                  className="border px-3 py-2 rounded-lg"
                >
                  {allTrips.map(t => (
                    <option key={t._id} value={t._id}>
                      {t.route?.from_city || '-'} → {t.route?.to_city || '-'} | {fmtTime(t.start_time)}
                    </option>
                  ))}
                </select>
              )
          }
        </div>

        {selectedTrip && tripDetail && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Thông tin chuyến */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-md">
                <h2 className="text-xl font-bold mb-4">Thông tin chuyến</h2>
                <p><strong>Biển số xe:</strong> {tripDetail.trip.bus?.license_plate || 'Chưa có'}</p>
                <p><strong>Loại xe:</strong> {tripDetail.trip.bus?.bus_type || '-'}</p>
                <p><strong>Số ghế:</strong> {tripDetail.trip.bus?.seat_count ?? '-'}</p>
                <p><strong>Tài xế:</strong> {tripDetail.trip.bus?.driver?.name || 'Chưa có'} ({tripDetail.trip.bus?.driver?.phone || '-'})</p>
                <p><strong>Khởi hành:</strong> {fmtDateTime(tripDetail.trip.start_time)}</p>
                <p><strong>Giờ đến:</strong> {fmtDateTime(tripDetail.trip.end_time || null)}</p>
                <p><strong>Thời gian di chuyển:</strong> {fmtDuration(tripDetail.trip.route?.estimated_duration_min)}</p>
                <p><strong>Số ghế trống:</strong> {availableSeatsCount}</p>
              </div>

              {/* Chọn ghế + sơ đồ xe trực quan */}
              <div className="bg-white p-6 rounded-xl shadow-md">
                <h3 className="text-lg font-bold mb-4">Chọn ghế & điểm đón/trả</h3>
                <div className="mb-4 grid grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-1">Điểm đón:</label>
                    <select
                      value={selectedPickupId || ''}
                      onChange={e => setSelectedPickupId(e.target.value)}
                      className="border p-2 w-full rounded-lg"
                    >
                      <option value="">Chọn điểm đón</option>
                      {tripDetail.stops?.map(stop => (
                        <option key={stop._id} value={stop._id}>{stop.stop_name} ({stop.type})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block mb-1">Điểm trả:</label>
                    <select
                      value={selectedDropoffId || ''}
                      onChange={e => setSelectedDropoffId(e.target.value)}
                      className="border p-2 w-full rounded-lg"
                    >
                      <option value="">Chọn điểm trả</option>
                      {tripDetail.stops?.map(stop => (
                        <option key={stop._id} value={stop._id}>{stop.stop_name} ({stop.type})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Sơ đồ ghế trực quan */}
                <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${seatColumns}, minmax(0,1fr))` }}>
                  {seatsSorted.map(seat => {
                    const seatNum = String(seat.seat_number);
                    const isSelected = selectedSeats.includes(seatNum);
                    const status = seat.status || 'available';
                    let baseClass = 'w-12 h-12 rounded-lg border flex items-center justify-center';
                    let extra = '';
                    if (status === 'available') extra = 'bg-green-200';
                    if (status === 'reserved') extra = 'bg-yellow-200';
                    if (status === 'booked') extra = 'bg-red-200';
                    if (status === 'checked_in') extra = 'bg-blue-200';
                    if (isSelected) extra = 'bg-yellow-400';

                    return (
                      <div key={seat._id} className="relative group" aria-hidden={seat.booking_id ? false : true}>
                        <button
                          aria-label={`Ghế ${seatNum} - ${status}`}
                          title={`${seatNum} - ${seat.passenger_name ? seat.passenger_name + ' | ' : ''}${status}`}
                          disabled={status !== 'available'}
                          onClick={() => handleSeatSelect(seatNum)}
                          className={`${baseClass} ${extra}`}
                        >
                          {seatNum}
                        </button>

                        {seat.booking_id && (
                          <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 text-xs bg-gray-800 text-white p-1 rounded opacity-0 group-hover:opacity-100 z-10 whitespace-nowrap">
                            {seat.passenger_name || 'Đã đặt'} | {status}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Thông tin hành khách + tóm tắt */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-md space-y-2">
                <h3 className="text-lg font-bold mb-2">Thông tin hành khách</h3>
                <input type="text" placeholder="Họ tên" value={passengerInfo.name}
                  onChange={e => setPassengerInfo({ ...passengerInfo, name: e.target.value })}
                  className="border p-2 w-full rounded-lg" />
                <input type="tel" placeholder="SĐT" value={passengerInfo.phone}
                  onChange={e => setPassengerInfo({ ...passengerInfo, phone: e.target.value })}
                  className="border p-2 w-full rounded-lg" />
                <input type="email" placeholder="Email" value={passengerInfo.email}
                  onChange={e => setPassengerInfo({ ...passengerInfo, email: e.target.value })}
                  className="border p-2 w-full rounded-lg" />
                <textarea placeholder="Ghi chú" value={passengerInfo.note}
                  onChange={e => setPassengerInfo({ ...passengerInfo, note: e.target.value })}
                  className="border p-2 w-full rounded-lg" />
              </div>

              <div className="bg-white p-6 rounded-xl shadow-md space-y-2">
                <h3 className="text-lg font-bold mb-2">Tóm tắt đặt vé</h3>
                <p><strong>Tuyến:</strong> {tripDetail.trip.route?.from_city || '-'} - {tripDetail.trip.route?.to_city || '-'}</p>
                <p><strong>Ghế đã chọn:</strong> {selectedSeats.join(', ') || '-'}</p>
                <p><strong>Điểm đón:</strong> {selectedPickupId ? tripDetail.stops?.find(s => s._id === selectedPickupId)?.stop_name : '-'}</p>
                <p><strong>Điểm trả:</strong> {selectedDropoffId ? tripDetail.stops?.find(s => s._id === selectedDropoffId)?.stop_name : '-'}</p>
                <p><strong>Giá/ghế:</strong> {computedPricePerSeat.toLocaleString()}₫</p>
                <p><strong>Tổng cộng:</strong> {computedTotalAmount.toLocaleString()}₫</p>
                <button onClick={handleBooking} className="mt-2 w-full bg-blue-600 text-white py-2 rounded-lg">Thanh toán</button>
              </div>
            </div>
          </div>
        )}

        {selectedTrip && loadingDetail && <p>Đang tải chi tiết chuyến…</p>}
        {errDetail && <p className="text-red-600">Lỗi: {errDetail}</p>}
      </div>
    </div>
  );
};

export default BookingDetail;
