require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('./models/User');
const Bus = require('./models/Bus');
const Route = require('./models/Route');
const RouteStop = require('./models/RouteStop');
const Trip = require('./models/Trip');
const Booking = require('./models/Booking');
const Ticket = require('./models/Ticket');
const Review = require('./models/Review');
const Checkin = require('./models/Checkin');
const Assistant = require('./models/Assistant');

(async () => {
  try {
    await connectDB();

    console.log('🗑️ Xóa dữ liệu cũ...');
    await User.deleteMany();
    await Bus.deleteMany();
    await Route.deleteMany();
    await RouteStop.deleteMany();
    await Trip.deleteMany();
    await Booking.deleteMany();
    await Ticket.deleteMany();
    await Review.deleteMany();
    await Checkin.deleteMany();
    await Assistant.deleteMany();

    console.log('👥 Tạo Users...');
    const admin = await User.create({
      name: 'Admin Hệ Thống',
      phone: '0901111111',
      email: 'admin@basevex.com',
      password: bcrypt.hashSync('admin123', 10),
      role: 'admin'
    });

    const passengers = await User.insertMany([
      { name: 'Nguyễn Văn An', phone: '0901234567', email: 'an@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'passenger' },
      { name: 'Trần Thị Bình', phone: '0912345678', email: 'binh@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'passenger' },
      { name: 'Lê Văn Cường', phone: '0923456789', email: 'cuong@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'passenger' }
    ]);

    const drivers = await User.insertMany([
      { name: 'Phạm Văn Đức', phone: '0934567890', email: 'duc.tx@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'driver' },
      { name: 'Hoàng Văn Hùng', phone: '0945678901', email: 'hung.tx@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'driver' }
    ]);

    const assistants = await User.insertMany([
      { name: 'Nguyễn Thị Lan', phone: '0956789012', email: 'lan.phuxe@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'assistant' },
      { name: 'Trần Thị Mai', phone: '0967890123', email: 'mai.phuxe@gmail.com', password: bcrypt.hashSync('123456', 10), role: 'assistant' }
    ]);

    console.log('🚌 Tạo xe buýt...');
    const buses = await Bus.insertMany([
      { license_plate: '29B-12345', bus_type: 'Ghế ngồi 29 chỗ có điều hòa', seat_count: 29, active: true },
      { license_plate: '29B-67890', bus_type: 'Giường nằm 40 chỗ có điều hòa', seat_count: 40, active: true },
      { license_plate: '29B-11111', bus_type: 'Ghế ngồi 45 chỗ cao cấp', seat_count: 45, active: true },
      { license_plate: '30B-22222', bus_type: 'Giường nằm 32 chỗ VIP', seat_count: 32, active: true }
    ]);

    console.log('📍 Tạo tuyến đường...');
    const route1 = await Route.create({ name: 'Thái Nguyên - Hà Nội', from_city: 'Thái Nguyên', to_city: 'Hà Nội', total_distance_km: 80, estimated_duration_min: 120, active: true });
    const route2 = await Route.create({ name: 'Hà Nội - TP. Hồ Chí Minh', from_city: 'Hà Nội', to_city: 'TP. Hồ Chí Minh', total_distance_km: 1700, estimated_duration_min: 1440, active: true });
    const route3 = await Route.create({ name: 'Hà Nội - Đà Nẵng', from_city: 'Hà Nội', to_city: 'Đà Nẵng', total_distance_km: 760, estimated_duration_min: 840, active: true });
    const route4 = await Route.create({ name: 'Hà Nội - Hải Phòng', from_city: 'Hà Nội', to_city: 'Hải Phòng', total_distance_km: 120, estimated_duration_min: 150, active: true });
    const route5 = await Route.create({ name: 'Hà Nội - Ninh Bình', from_city: 'Hà Nội', to_city: 'Ninh Bình', total_distance_km: 95, estimated_duration_min: 120, active: true });

    await RouteStop.insertMany([
      { route: route1._id, stop_name: 'Bến xe Thái Nguyên', order: 1, type: 'pickup' },
      { route: route1._id, stop_name: 'Cầu Nhật Tân', order: 2, type: 'both' },
      { route: route1._id, stop_name: 'Bến xe Mỹ Đình', order: 3, type: 'dropoff' },
      { route: route2._id, stop_name: 'Bến xe Mỹ Đình', order: 1, type: 'pickup' },
      { route: route2._id, stop_name: 'Bến xe Vinh', order: 2, type: 'both' },
      { route: route2._id, stop_name: 'Bến xe Nước Ngầm', order: 3, type: 'dropoff' },
      { route: route3._id, stop_name: 'Bến xe Mỹ Đình', order: 1, type: 'pickup' },
      { route: route3._id, stop_name: 'Bến xe Huế', order: 2, type: 'both' },
      { route: route3._id, stop_name: 'Bến xe Đà Nẵng', order: 3, type: 'dropoff' },
      { route: route4._id, stop_name: 'Bến xe Mỹ Đình', order: 1, type: 'pickup' },
      { route: route4._id, stop_name: 'Bến xe Hải Phòng', order: 2, type: 'dropoff' },
      { route: route5._id, stop_name: 'Bến xe Mỹ Đình', order: 1, type: 'pickup' },
      { route: route5._id, stop_name: 'Bến xe Ninh Bình', order: 2, type: 'dropoff' },
    ]);

    console.log('🕐 Tạo chuyến xe...');
    const trips = [];
    const today = new Date();
    today.setDate(today.getDate() + 5); // start từ 5 ngày sau

    const routesArr = [route1, route2, route3, route4, route5];
    const busesArr = [buses[0], buses[1], buses[2], buses[3]];
    const driversArr = [drivers[0], drivers[1]];
    const assistantsArr = [assistants[0], assistants[1]];

    for (let r = 0; r < routesArr.length; r++) {
      for (let d = 0; d < 5; d++) { // 5 ngày cho mỗi tuyến
        const start = new Date(today);
        start.setDate(today.getDate() + d);
        start.setHours(8 + d, 0, 0, 0);
        const end = new Date(start);
        end.setHours(end.getHours() + 2 + r);

        const trip = await Trip.create({
          route: routesArr[r]._id,
          bus: busesArr[r % busesArr.length]._id,
          driver: driversArr[r % driversArr.length]._id,
          assistants: [assistantsArr[r % assistantsArr.length]._id],
          start_time: start,
          end_time: end,
          base_price: 100000 + r * 50000,
          direction: 'go',
          status: 'scheduled'
        });
        trips.push(trip);

        // Chiều về
        const returnStart = new Date(start);
        returnStart.setHours(returnStart.getHours() + 6);
        const returnEnd = new Date(returnStart);
        returnEnd.setHours(returnEnd.getHours() + 2 + r);

        const returnTrip = await Trip.create({
          route: routesArr[r]._id,
          bus: busesArr[r % busesArr.length]._id,
          driver: driversArr[r % driversArr.length]._id,
          assistants: [assistantsArr[r % assistantsArr.length]._id],
          start_time: returnStart,
          end_time: returnEnd,
          base_price: 100000 + r * 50000,
          direction: 'return',
          status: 'scheduled'
        });
        trips.push(returnTrip);
      }
    }

    console.log('🎫 Tạo đặt chỗ...');
    const bookings = await Booking.insertMany([
      { user: passengers[0]._id, trip: trips[0]._id, seat_numbers: ['A1','A2'], total_price: 200000, status: 'paid' },
      { user: passengers[1]._id, trip: trips[0]._id, seat_numbers: ['B3'], total_price: 100000, status: 'paid' },
      { user: passengers[2]._id, trip: trips[2]._id, seat_numbers: ['C5','C6'], total_price: 200000, status: 'completed' },
      { user: passengers[0]._id, trip: trips[3]._id, seat_numbers: ['A1','A2','A3'], total_price: 1500000, status: 'pending' },
      { user: passengers[1]._id, trip: trips[4]._id, seat_numbers: ['D1','D2'], total_price: 900000, status: 'paid' }
    ]);

    console.log('🎟️ Tạo vé (Ticket)...');
    await Ticket.insertMany([
      {userId: passengers[0]._id,tripId: trips[0]._id,seatNumber: 'A1',price: 100000,status: 'booked',payment_status: 'paid',customerName: passengers[0].name,customerPhone: passengers[0].phone},
      {userId: passengers[0]._id,tripId: trips[0]._id,seatNumber: 'A2',price: 100000,status: 'booked',payment_status: 'paid',customerName: passengers[0].name,customerPhone: passengers[0].phone},
      {userId: passengers[1]._id,tripId: trips[0]._id,seatNumber: 'B3',price: 100000,status: 'booked',payment_status: 'paid',customerName: passengers[1].name,customerPhone: passengers[1].phone}
    ]);

    console.log('⭐ Tạo Review...');
    await Review.insertMany([
      { user: passengers[0]._id, trip: trips[0]._id, rating: 5, comment: 'Chuyến đi rất tiện lợi, xe sạch sẽ.' },
      { user: passengers[1]._id, trip: trips[2]._id, rating: 4, comment: 'Tài xế lái an toàn, thời gian đúng giờ.' }
    ]);

    console.log('🛎️ Tạo Checkin...');
    await Checkin.insertMany([
      { booking: bookings[0]._id, assistant: assistants[0]._id, checkin_time: new Date(), status: 'checked_in'},
      { booking: bookings[1]._id, assistant: assistants[0]._id, checkin_time: new Date(), status: 'checked_in'}
    ]);

    console.log('🧑‍✈️ Tạo trợ lý...');
    await Assistant.insertMany([
      { userId: assistants[0]._id, busId: buses[0]._id, currentTrip: trips[0]._id, status: 'available' },
      { userId: assistants[1]._id, busId: buses[1]._id, currentTrip: trips[1]._id, status: 'available' }
    ]);

    console.log('✅ Seed DB hoàn tất.');
    process.exit(0);

  } catch (err) {
    console.error('❌ Lỗi seed:', err);
    process.exit(1);
  }
})();
