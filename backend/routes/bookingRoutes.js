const express = require('express');
const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Customer = require('../models/Customer');

const router = express.Router();
const dayInMilliseconds = 24 * 60 * 60 * 1000;

router.post('/', async (req, res, next) => {
  try {
    const { customerId, roomId, checkInDate, checkOutDate, numberOfGuests } = req.body;
    if (!mongoose.isValidObjectId(customerId) || !mongoose.isValidObjectId(roomId)) {
      return res.status(400).json({ message: 'Choose a valid customer and room.' });
    }

    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    if (!checkInDate || !checkOutDate || Number.isNaN(checkIn.getTime()) || Number.isNaN(checkOut.getTime()) || checkOut <= checkIn) {
      return res.status(400).json({ message: 'Check-out date must be after check-in date.' });
    }
    if (!Number.isInteger(Number(numberOfGuests)) || Number(numberOfGuests) < 1) {
      return res.status(400).json({ message: 'Number of guests must be at least one.' });
    }

    const [room, customer] = await Promise.all([Room.findById(roomId), Customer.findById(customerId)]);
    if (!room) return res.status(404).json({ message: 'Room not found.' });
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    if (room.status !== 'Available') return res.status(400).json({ message: 'This room is under maintenance.' });
    if (Number(numberOfGuests) > room.capacity) {
      return res.status(400).json({ message: `This room allows up to ${room.capacity} guests.` });
    }

    const overlappingBooking = await Booking.exists({
      roomId,
      bookingStatus: 'Confirmed',
      checkInDate: { $lt: checkOut },
      checkOutDate: { $gt: checkIn }
    });
    if (overlappingBooking) return res.status(400).json({ message: 'This room is already booked for those dates.' });

    const numberOfNights = Math.ceil((checkOut - checkIn) / dayInMilliseconds);
    const booking = await Booking.create({
      customerId,
      roomId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      numberOfGuests: Number(numberOfGuests),
      totalAmount: room.pricePerNight * numberOfNights,
      bookingStatus: 'Confirmed'
    });
    await booking.populate(['customerId', 'roomId']);
    res.status(201).json(booking);
  } catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try {
    const bookings = await Booking.find().populate('customerId').populate('roomId').sort({ bookingDate: -1 });
    res.json(bookings);
  } catch (error) { next(error); }
});

router.get('/customer/:customerId', async (req, res, next) => {
  try {
    const { customerId } = req.params;
    if (!mongoose.isValidObjectId(customerId)) return res.status(400).json({ message: 'Customer ID is invalid.' });
    if (!await Customer.exists({ _id: customerId })) return res.status(404).json({ message: 'Customer not found.' });
    const bookings = await Booking.find({ customerId }).populate('customerId').populate('roomId').sort({ bookingDate: -1 });
    res.json(bookings);
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('customerId').populate('roomId');
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json(booking);
  } catch (error) { next(error); }
});

router.put('/:id/cancel', async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    if (booking.bookingStatus === 'Cancelled') return res.status(400).json({ message: 'This booking is already cancelled.' });
    booking.bookingStatus = 'Cancelled';
    await booking.save();
    await booking.populate(['customerId', 'roomId']);
    res.json(booking);
  } catch (error) { next(error); }
});

// Keep delete available for the existing dashboard; the assignment's cancel route is above.
router.delete('/:id', async (req, res, next) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found.' });
    res.json({ message: 'Booking deleted.' });
  } catch (error) { next(error); }
});

module.exports = router;
