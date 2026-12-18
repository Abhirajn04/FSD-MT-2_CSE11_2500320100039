# Hotel Room Booking Management System

A simple hotel management project with separate `backend` and `frontend` folders. The backend uses Node.js, Express and MongoDB. The frontend uses plain HTML, CSS and JavaScript.

## Requirements

- Node.js and npm
- MongoDB running on your computer, or a MongoDB connection string

## Start the backend

Open a terminal in the `backend` folder and install its packages:

```bash
npm install
```

Copy `.env.example` to `.env`. The example connects to MongoDB on your computer at `mongodb://127.0.0.1:27017/hotel_booking`. If MongoDB Atlas is being used, replace `MONGO_URI` in `.env` with your own connection string. Do not share or commit `.env`.

Start the API:

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

## Start the frontend

Open a second terminal in the `frontend` folder and run:

```bash
python3 -m http.server 5501
```

Open `http://localhost:5501` in a browser. Keep both terminals running while using the app.

## API routes

Rooms:

- `POST /api/rooms` – add a room
- `GET /api/rooms` – get all rooms
- `GET /api/rooms/:id` – get one room
- `PUT /api/rooms/:id` – update a room
- `DELETE /api/rooms/:id` – delete a room

Customers use the same five methods under `/api/customers`. Customer records contain `customerName`, `email`, `phone`, `address`, `idProofType` (`Aadhaar`, `Passport`, or `Driving Licence`) and an automatically recorded `createdAt` registration date.

Booking routes:

- `POST /api/bookings` – create a booking
- `GET /api/bookings` – get all bookings
- `GET /api/bookings/:id` – get one booking
- `GET /api/bookings/customer/:customerId` – get bookings for one customer
- `PUT /api/bookings/:id/cancel` – cancel a booking

Bookings store `customerId` and `roomId` as MongoDB ObjectId references, along with `checkInDate`, `checkOutDate`, `numberOfGuests`, `totalAmount`, `bookingStatus`, and an automatically recorded `bookingDate`. The server calculates the total from the room rate and number of nights. It checks that the check-out is after check-in, the room is available, the guest count fits, and the room has no overlapping confirmed booking.

Booking creation checks that the check-out is after check-in, the room is available, the guest count fits, and the room has no overlapping confirmed booking. Bookings refer to their room and customer using MongoDB document IDs.
