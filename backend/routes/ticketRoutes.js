// routes/ticket.js
const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticketController");
const authMiddleware = require("../middleware/authMiddleware");

// Lấy danh sách vé (admin) — bảo vệ bằng auth + role (nếu có)
router.get("/", authMiddleware, ticketController.getAllTickets);

// Tạo vé (đặt chỗ) — có auth nếu cần
router.post("/", authMiddleware, ticketController.createTicket);

// Lấy chi tiết 1 vé (download)
router.get("/:id", authMiddleware, ticketController.getTicket);

// Hủy vé
router.post("/:id/cancel", authMiddleware, ticketController.cancelTicket);

module.exports = router;
