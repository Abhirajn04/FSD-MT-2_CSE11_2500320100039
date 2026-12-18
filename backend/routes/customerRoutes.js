const express = require('express');
const Customer = require('../models/Customer');
const Booking = require('../models/Booking');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try { res.status(201).json(await Customer.create(req.body)); }
  catch (error) { next(error); }
});

router.get('/', async (req, res, next) => {
  try { res.json(await Customer.find().sort({ customerName: 1 })); }
  catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    res.json(customer);
  } catch (error) { next(error); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    res.json(customer);
  } catch (error) { next(error); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    if (await Booking.exists({ customerId: req.params.id, bookingStatus: 'Confirmed' })) {
      return res.status(400).json({ message: 'Cancel this customer’s confirmed bookings before deleting.' });
    }
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    res.json({ message: 'Customer deleted.' });
  } catch (error) { next(error); }
});

module.exports = router;
