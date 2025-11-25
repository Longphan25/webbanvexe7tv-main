// controllers/ticketController.js 
const Ticket = require("../models/Ticket");
const Trip = require("../models/Trip");
const TripSeatStatus = require("../models/TripSeatStatus");
const mongoose = require("mongoose");

// ===============================
// LẤY TẤT CẢ VÉ (ADMIN)
// ===============================
exports.getAllTickets = async (req, res) => {
  try {
    const tickets = await Ticket.find().populate({
      path: "tripId",
      populate: { path: "bus route" }
    });

    res.json(tickets);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===============================
// TẠO VÉ (ĐẶT GHẾ)
// ===============================
exports.createTicket = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const { tripId, seatNumber, customerName, customerPhone, price, userId } = req.body;

    if (!tripId || !seatNumber) {
      return res.status(400).json({ message: "tripId và seatNumber là bắt buộc" });
    }

    const trip = await Trip.findById(tripId).populate("bus");
    if (!trip) return res.status(404).json({ message: "Trip không tồn tại" });

    const now = new Date();
    if (trip.start_time <= now) {
      return res.status(400).json({ message: "Không thể đặt vé cho chuyến đã khởi hành hoặc quá khứ" });
    }

    session.startTransaction();

    // kiểm tra ghế
    const seat = await TripSeatStatus.findOne({
      trip: tripId,
      seat_number: String(seatNumber)
    }).session(session);

    if (seat) {
      if (seat.status !== "available") {
        await session.abortTransaction();
        return res.status(400).json({ message: `Ghế ${seatNumber} đã có người đặt.` });
      }
      seat.status = "booked";
      await seat.save({ session });
    } else {
      await TripSeatStatus.create(
        [{ trip: tripId, seat_number: seatNumber, status: "booked" }],
        { session }
      );
    }

    // tạo vé
    const newTicket = new Ticket({
      tripId,
      seatNumber: String(seatNumber),
      customerName,
      customerPhone,
      price: price || trip.base_price || 0,
      userId: userId || null,
      payment_status: "pending",
      status: "booked"
    });

    const savedTicket = await newTicket.save({ session });

    await session.commitTransaction();
    session.endSession();

    const result = await Ticket.findById(savedTicket._id).populate({
      path: "tripId",
      populate: { path: "bus route" }
    });

    res.status(201).json(result);
  } catch (err) {
    try { await session.abortTransaction(); session.endSession(); } catch (_) {}

    if (err.code === 11000) {
      return res.status(400).json({ message: "Ghế đã được đặt (conflict)." });
    }
    res.status(400).json({ error: err.message });
  }
};

// ===============================
// HỦY VÉ
// ===============================
exports.cancelTicket = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const ticket = await Ticket.findById(ticketId);

    if (!ticket) return res.status(404).json({ message: "Vé không tồn tại" });

    // không cho hủy vé đã thanh toán
    if (ticket.payment_status === "paid") {
      return res.status(400).json({ message: "Vé đã thanh toán — không thể hủy!" });
    }

    ticket.status = "cancelled";
    await ticket.save();

    // mở lại ghế
    await TripSeatStatus.findOneAndUpdate(
      { trip: ticket.tripId, seat_number: ticket.seatNumber },
      { status: "available", booking_id: null }
    );

    res.json({ message: "Hủy vé thành công", ticket });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// ===============================
// LẤY CHI TIẾT VÉ (DOWNLOAD/PRINT)
// ===============================
exports.getTicket = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id).populate({
      path: "tripId",
      populate: { path: "bus route" }
    });

    if (!ticket) return res.status(404).json({ message: "Ticket not found" });

    res.json(ticket);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
