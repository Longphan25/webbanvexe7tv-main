const express = require('express');
const router = express.Router();
const tripController = require('../controllers/tripController');

// Trip CRUD
router.get('/', tripController.getAllTrips);
router.post('/', tripController.createTrip);
router.put('/:id', tripController.updateTrip);
router.delete('/:id', tripController.deleteTrip);

// Trips by route + date
router.get('/route/:routeId', tripController.getTripsByRoute);

// Seat list
router.get('/:tripId/seats', tripController.getSeatsByTrip);

// Trip detail (bus + route + stops + seats)
router.get('/:id', tripController.getTripDetail);

module.exports = router;
