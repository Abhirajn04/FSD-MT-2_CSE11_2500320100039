const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Customer = require('../models/Customer');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const { room: roomId, customer: customerId, checkIn, checkOut, guests } = req.body;
    if (!mongoose.isValidObjectId(roomId) || !mongoose.isValidObjectId(customerId)) {
      return res.status(400).json({ message: 'Choose a valid room and customer.' });
    }
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    if (!checkIn || !checkOut || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ message: 'Check-out must be after check-in.' });
    }
    if (!Number.isInteger(Number(guests)) || Number(guests) < 1) {
      return res.status(400).json({ message: 'Guests must be at least one.' });
    }

    const [room, customer] = await Promise.all([Room.findById(roomId), Customer.findById(customerId)]);
    if (!room) return res.status(404).json({ message: 'Room not found.' });
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    if (room.status !== 'Available') return res.status(400).json({ message: 'This room is under maintenance.' });
    if (Number(guests) > room.capacity) return res.status(400).json({ message: `This room allows up to ${room.capacity} guests.` });

    const overlap = await Booking.exists({
      room: roomId,
      status: 'Confirmed',
      checkIn: { $lt: end },
      checkOut: { $gt: start }
    });
    if (overlap) return res.status(400).json({ message: 'This room is already booked for those dates.' });

    const booking = await Booking.create({ room: roomId, customer: customerId, checkIn: start, checkOut: end, guests: Number(guests) });
    await booking.populate(['room', 'customer']);
    res.status(201).json(booking);
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try { res.json(await Booking.find().populate('room').populate('customer').sort({ checkIn: 1 })); }
  catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('room').populate('customer');
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json(booking);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (req.body.status && !['Confirmed', 'Cancelled', 'Completed'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Booking status is invalid.' });
    }
    // Date and guest changes must pass the same checks as a new booking.
    const nextRoom = req.body.room || booking.room;
    const nextCustomer = req.body.customer || booking.customer;
    const nextStart = req.body.checkIn ? new Date(req.body.checkIn) : booking.checkIn;
    const nextEnd = req.body.checkOut ? new Date(req.body.checkOut) : booking.checkOut;
    const nextGuests = req.body.guests === undefined ? booking.guests : Number(req.body.guests);
    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime()) || nextEnd <= nextStart) {
      return res.status(400).json({ message: 'Check-out must be after check-in.' });
    }
    if (!Number.isInteger(nextGuests) || nextGuests < 1) return res.status(400).json({ message: 'Guests must be at least one.' });
    const [room, customer] = await Promise.all([Room.findById(nextRoom), Customer.findById(nextCustomer)]);
    if (!room || !customer) return res.status(404).json({ message: 'Room or customer not found.' });
    if (room.status !== 'Available') return res.status(400).json({ message: 'This room is under maintenance.' });
    if (nextGuests > room.capacity) return res.status(400).json({ message: `This room allows up to ${room.capacity} guests.` });
    if ((req.body.status || booking.status) === 'Confirmed') {
      const overlap = await Booking.exists({ _id: { $ne: booking._id }, room: nextRoom, status: 'Confirmed', checkIn: { $lt: nextEnd }, checkOut: { $gt: nextStart } });
      if (overlap) return res.status(400).json({ message: 'This room is already booked for those dates.' });
    }
    booking.room = nextRoom;
    booking.customer = nextCustomer;
    booking.checkIn = nextStart;
    booking.checkOut = nextEnd;
    booking.guests = nextGuests;
    if (req.body.status) booking.status = req.body.status;
    await booking.save();
    await booking.populate(['room', 'customer']);
    res.json(booking);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json({ message: 'Booking deleted.' });
  } catch (error) { next(error); }
});

module.exports = router;
