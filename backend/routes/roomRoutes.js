const express = require('express');
const Room = require('../models/Room');
const Booking = require('../models/Booking');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const room = await Room.create(req.body);
    res.status(201).json(room);
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try { res.json(await Room.find().sort({ roomNumber: 1 })); }
  catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found.' });
    res.json(room);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!room) return res.status(404).json({ message: 'Room not found.' });
    res.json(room);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const hasBookings = await Booking.exists({ roomId: req.params.id, bookingStatus: 'Confirmed' });
    if (hasBookings) return res.status(400).json({ message: 'Cancel this room’s confirmed bookings before deleting it.' });
    const room = await Room.findByIdAndDelete(req.params.id);
    if (!room) return res.status(404).json({ message: 'Room not found.' });
    res.json({ message: 'Room deleted.' });
  } catch (error) { next(error); }
});

module.exports = router;
