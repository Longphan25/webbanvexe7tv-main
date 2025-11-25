// models/Ticket.js
const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema({
  tripId: { type: mongoose.Schema.Types.ObjectId, ref: "Trip", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
  seatNumber: { type: String, required: true },
  customerName: { type: String },
  customerPhone: { type: String },
  // trạng thái vé: booked (đặt), cancelled (hủy), used (đã lên xe)
  status: { type: String, enum: ["booked", "cancelled", "used"], default: "booked" },
  // thanh toán: pending / paid / refunded
  payment_status: { type: String, enum: ["pending", "paid", "refunded"], default: "pending" },
  price: { type: Number, default: 0 }
}, { timestamps: true });

// đảm bảo 1 ghế trên 1 chuyến chỉ có 1 ticket
ticketSchema.index({ tripId: 1, seatNumber: 1 }, { unique: true });

module.exports = mongoose.model("Ticket", ticketSchema);
