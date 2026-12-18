const API = 'http://localhost:5000/api';
let rooms = [];
let customers = [];
let bookings = [];
let toastTimer;

const money = (value) => `₹${Number(value).toLocaleString('en-IN')}`;
const dateText = (value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'The request could not be completed.');
  return data;
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
}

async function loadData() {
  try {
    [rooms, customers, bookings] = await Promise.all([
      request('/rooms'), request('/customers'), request('/bookings')
    ]);
    renderAll();
  } catch (error) {
    showToast(`Could not load hotel data: ${error.message}`);
  }
}

function renderAll() {
  document.getElementById('room-count').textContent = rooms.length;
  document.getElementById('customer-count').textContent = customers.length;
  document.getElementById('booking-count').textContent = bookings.length;
  document.getElementById('room-tab-count').textContent = rooms.length;
  renderRooms();
  renderCustomers();
  renderBookings();
  fillBookingOptions();
}

function renderRooms() {
  const query = document.getElementById('room-search').value.trim().toLowerCase();
  const filtered = rooms.filter((room) => `${room.roomNumber} ${room.roomType} ${room.status}`.toLowerCase().includes(query));
  document.getElementById('room-result-count').textContent = `${filtered.length} rooms`;
  document.getElementById('rooms-list').innerHTML = filtered.map((room) => `
    <tr><td><span class="room-number">${safe(room.roomNumber)}</span>Room ${safe(room.roomNumber)}</td>
    <td>${safe(room.roomType)}</td><td>${money(room.pricePerNight)}</td><td>${room.capacity} guests</td>
    <td>${(room.amenities || []).slice(0, 3).map((item) => `<span class="amenity">${safe(item)}</span>`).join('') || '<span class="muted">—</span>'}</td>
    <td><span class="pill ${room.status === 'Maintenance' ? 'maintenance' : ''}">${safe(room.status)}</span></td>
    <td><div class="actions"><button class="icon-button" data-edit-room="${room._id}">Edit</button><button class="icon-button delete" data-delete-room="${room._id}">Delete</button></div></td></tr>`).join('');
  document.getElementById('rooms-empty').classList.toggle('hidden', filtered.length > 0);
}

function renderCustomers() {
  const query = document.getElementById('customer-search').value.trim().toLowerCase();
  const filtered = customers.filter((customer) => `${customer.customerName} ${customer.email} ${customer.phone} ${customer.address} ${customer.idProofType}`.toLowerCase().includes(query));
  document.getElementById('customer-result-count').textContent = `${filtered.length} customers`;
  document.getElementById('customers-list').innerHTML = filtered.map((customer) => `
    <tr><td>${safe(customer.customerName)}</td><td>${safe(customer.email)}</td><td>${safe(customer.phone)}</td><td>${safe(customer.address)}</td><td>${safe(customer.idProofType)}</td><td>${dateText(customer.createdAt)}</td>
    <td><div class="actions"><button class="icon-button" data-edit-customer="${customer._id}">Edit</button><button class="icon-button delete" data-delete-customer="${customer._id}">Delete</button></div></td></tr>`).join('');
  document.getElementById('customers-empty').classList.toggle('hidden', filtered.length > 0);
}

function renderBookings() {
  const query = document.getElementById('booking-search').value.trim().toLowerCase();
  const filtered = bookings.filter((booking) => `${booking.customerId?.customerName || ''} ${booking.roomId?.roomNumber || ''} ${booking.bookingStatus}`.toLowerCase().includes(query));
  document.getElementById('booking-result-count').textContent = `${filtered.length} bookings`;
  document.getElementById('bookings-list').innerHTML = filtered.map((booking) => `
    <tr><td>${safe(booking.customerId?.customerName || 'Customer removed')}</td><td>Room ${safe(booking.roomId?.roomNumber || '—')}</td>
    <td>${dateText(booking.checkInDate)} – ${dateText(booking.checkOutDate)}</td><td>${booking.numberOfGuests}</td>
    <td>${money(booking.totalAmount)}</td><td><span class="pill ${booking.bookingStatus.toLowerCase()}">${safe(booking.bookingStatus)}</span></td>
    <td><div class="actions">${booking.bookingStatus === 'Confirmed' ? `<button class="icon-button" data-cancel-booking="${booking._id}">Cancel</button>` : ''}<button class="icon-button delete" data-delete-booking="${booking._id}">Delete</button></div></td></tr>`).join('');
  document.getElementById('bookings-empty').classList.toggle('hidden', filtered.length > 0);
}

function fillBookingOptions() {
  const roomSelect = document.querySelector('#booking-form [name="roomId"]');
  const customerSelect = document.querySelector('#booking-form [name="customerId"]');
  const currentRoom = roomSelect.value;
  const currentCustomer = customerSelect.value;
  roomSelect.innerHTML = '<option value="">Select a room</option>' + rooms.filter((room) => room.status === 'Available').map((room) => `<option value="${room._id}">Room ${safe(room.roomNumber)} · ${safe(room.roomType)} · ${money(room.pricePerNight)}</option>`).join('');
  customerSelect.innerHTML = '<option value="">Select a customer</option>' + customers.map((customer) => `<option value="${customer._id}">${safe(customer.customerName)} · ${safe(customer.email)}</option>`).join('');
  roomSelect.value = currentRoom;
  customerSelect.value = currentCustomer;
}

function setTab(name) {
  document.querySelectorAll('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === name));
  document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('hidden', panel.id !== `${name}-panel`));
}

document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => setTab(tab.dataset.tab)));
document.getElementById('today').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
document.getElementById('room-search').addEventListener('input', renderRooms);
document.getElementById('customer-search').addEventListener('input', renderCustomers);
document.getElementById('booking-search').addEventListener('input', renderBookings);

function openEditor(id) {
  const form = document.getElementById(id);
  form.classList.remove('hidden');
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
document.getElementById('add-room').addEventListener('click', () => {
  const form = document.getElementById('room-form'); form.reset(); form.elements.id.value = ''; form.elements.status.value = 'Available';
  document.getElementById('room-form-title').textContent = 'Add a room'; openEditor('room-form');
});
document.getElementById('add-customer').addEventListener('click', () => {
  const form = document.getElementById('customer-form'); form.reset(); form.elements.id.value = '';
  document.getElementById('customer-form-title').textContent = 'Add a customer'; openEditor('customer-form');
});
document.getElementById('add-booking').addEventListener('click', () => {
  const form = document.getElementById('booking-form'); form.reset();
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  form.elements.checkInDate.min = today.toISOString().slice(0, 10);
  form.elements.checkOutDate.min = today.toISOString().slice(0, 10);
  openEditor('booking-form');
});
document.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => document.getElementById(button.dataset.close).classList.add('hidden')));

document.getElementById('room-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const id = values.id;
  const body = { roomNumber: values.roomNumber, roomType: values.roomType, pricePerNight: Number(values.pricePerNight), capacity: Number(values.capacity), amenities: values.amenities.split(',').map((item) => item.trim()).filter(Boolean), status: values.status };
  try {
    await request(`/rooms${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
    form.classList.add('hidden'); await loadData(); showToast(id ? 'Room updated.' : 'Room added.');
  } catch (error) { showToast(error.message); }
});

document.getElementById('customer-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const id = values.id;
  const body = { customerName: values.customerName, email: values.email, phone: values.phone, address: values.address, idProofType: values.idProofType };
  try {
    await request(`/customers${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body: JSON.stringify(body) });
    form.classList.add('hidden'); await loadData(); showToast(id ? 'Customer updated.' : 'Customer added.');
  } catch (error) { showToast(error.message); }
});

document.getElementById('booking-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const body = { roomId: values.roomId, customerId: values.customerId, checkInDate: values.checkInDate, checkOutDate: values.checkOutDate, numberOfGuests: Number(values.numberOfGuests) };
  try {
    await request('/bookings', { method: 'POST', body: JSON.stringify(body) });
    form.classList.add('hidden'); await loadData(); showToast('Booking created.');
  } catch (error) { showToast(error.message); }
});

document.addEventListener('click', async (event) => {
  const editRoom = event.target.closest('[data-edit-room]');
  const deleteRoom = event.target.closest('[data-delete-room]');
  const editCustomer = event.target.closest('[data-edit-customer]');
  const deleteCustomer = event.target.closest('[data-delete-customer]');
  const cancelBooking = event.target.closest('[data-cancel-booking]');
  const deleteBooking = event.target.closest('[data-delete-booking]');
  try {
    if (editRoom) {
      const room = rooms.find((item) => item._id === editRoom.dataset.editRoom);
      const form = document.getElementById('room-form');
      form.elements.id.value = room._id;
      Object.entries({ ...room, amenities: (room.amenities || []).join(', ') }).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
      document.getElementById('room-form-title').textContent = `Edit room ${room.roomNumber}`; openEditor('room-form');
    } else if (deleteRoom) {
      if (!confirm('Delete this room?')) return;
      await request(`/rooms/${deleteRoom.dataset.deleteRoom}`, { method: 'DELETE' }); await loadData(); showToast('Room deleted.');
    } else if (editCustomer) {
      const customer = customers.find((item) => item._id === editCustomer.dataset.editCustomer);
      const form = document.getElementById('customer-form');
      form.elements.id.value = customer._id;
      Object.entries(customer).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
      document.getElementById('customer-form-title').textContent = `Edit ${customer.customerName}`; openEditor('customer-form');
    } else if (deleteCustomer) {
      if (!confirm('Delete this customer?')) return;
      await request(`/customers/${deleteCustomer.dataset.deleteCustomer}`, { method: 'DELETE' }); await loadData(); showToast('Customer deleted.');
    } else if (cancelBooking) {
      await request(`/bookings/${cancelBooking.dataset.cancelBooking}/cancel`, { method: 'PUT' }); await loadData(); showToast('Booking cancelled.');
    } else if (deleteBooking) {
      if (!confirm('Delete this booking record?')) return;
      await request(`/bookings/${deleteBooking.dataset.deleteBooking}`, { method: 'DELETE' }); await loadData(); showToast('Booking deleted.');
    }
  } catch (error) { showToast(error.message); }
});

loadData();
