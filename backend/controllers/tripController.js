const Trip = require("../models/Trip");
const Bus = require("../models/Bus");
const TripSeatStatus = require("../models/TripSeatStatus");
const RouteStop = require("../models/RouteStop");

// Lấy tất cả chuyến xe (đã populate bus + route)
exports.getAllTrips = async (req, res) => {
  try {
    const trips = await Trip.find()
      .populate("route")
      .populate("bus");
 
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Tạo chuyến xe mới
exports.createTrip = async (req, res) => {
  try {
    const { bus, start_time } = req.body;

    // Không cho tạo chuyến ở quá khứ
    if (new Date(start_time) < new Date()) {
      return res.status(400).json({ message: "Không thể tạo chuyến ở quá khứ!" });
    }

    const newTrip = await Trip.create(req.body);

    // Tạo ghế cho chuyến
    const busInfo = await Bus.findById(bus);
    const seatDocs = [];
    for (let i = 1; i <= busInfo.seat_count; i++) {
      seatDocs.push({
        trip: newTrip._id,
        seat_number: String(i),
        status: "available",
      });
    }

    await TripSeatStatus.insertMany(seatDocs);

    res.status(201).json(newTrip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Cập nhật chuyến xe
exports.updateTrip = async (req, res) => {
  try {
    const updatedTrip = await Trip.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    ).populate("bus").populate("route");

    if (!updatedTrip)
      return res.status(404).json({ message: "Trip not found" });

    res.json(updatedTrip);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Xóa chuyến xe
exports.deleteTrip = async (req, res) => {
  try {
    await Trip.findByIdAndDelete(req.params.id);
    await TripSeatStatus.deleteMany({ trip: req.params.id });

    res.json({ message: "Trip deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Lấy chuyến theo route + ngày
exports.getTripsByRoute = async (req, res) => {
  try {
    const { routeId } = req.params;
    const { date } = req.query;

    const filter = { route: routeId };

    if (date) {
      const start = new Date(date);
      const end = new Date(date);
      end.setDate(start.getDate() + 1);

      filter.start_time = {
        $gte: start,
        $lt: end,
      };
    }

    const trips = await Trip.find(filter)
      .populate("route")
      .populate("bus")
      .sort({ start_time: 1 });

    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Lấy danh sách ghế của chuyến
exports.getSeatsByTrip = async (req, res) => {
  try {
    const seats = await TripSeatStatus.find({ trip: req.params.tripId })
      .sort({ seat_number: 1 });

    res.json(seats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Lấy chi tiết chuyến + ghế + điểm dừng
exports.getTripDetail = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate("route")
      .populate("bus");

    if (!trip)
      return res.status(404).json({ error: "Trip not found" });

    let seats = await TripSeatStatus.find({ trip: trip._id })
      .sort({ seat_number: 1 });

    // Nếu chưa có ghế → tạo
    if (seats.length === 0 && trip.bus?.seat_count) {
      const seatDocs = [];
      for (let i = 1; i <= trip.bus.seat_count; i++) {
        seatDocs.push({
          trip: trip._id,
          seat_number: String(i),
          status: "available",
        });
      }
      await TripSeatStatus.insertMany(seatDocs);
      seats = await TripSeatStatus.find({ trip: trip._id })
        .sort({ seat_number: 1 });
    }

    const stops = await RouteStop.find({ route: trip.route._id })
      .sort({ order: 1 });

    res.json({ trip, seats, stops });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
