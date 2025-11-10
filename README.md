# Task 3: Restaurant Management System

A comprehensive restaurant management system built with Express.js and SQLite.

## Features

- ✅ Menu management (CRUD operations)
- ✅ Order processing and tracking
- ✅ Table management and status tracking
- ✅ Reservation system
- ✅ Inventory management with low stock alerts
- ✅ Reporting features (daily sales, sales by category)
- ✅ Automatic inventory updates on order placement
- ✅ Table availability checking

## Installation

1. Navigate to the project directory:
```bash
cd task3-restaurant-management
```

2. Install dependencies:
```bash
npm install
```

## Usage

1. Start the server:
```bash
npm start
```

   For development with auto-reload:
```bash
npm run dev
```

2. Start the server and automatically open Chrome (Windows):
```bash
npm run start:chrome
```

3. If you start the server without the Chrome script, open your browser and navigate to:
```
http://localhost:3002
```

## API Endpoints

### Menu Items
- `GET /api/menu` - Get all menu items
- `GET /api/menu/:id` - Get menu item by ID
- `POST /api/menu` - Create menu item
- `PUT /api/menu/:id` - Update menu item

### Tables
- `GET /api/tables` - Get all tables
- `GET /api/tables/available` - Get available tables
- `PUT /api/tables/:id/status` - Update table status

### Reservations
- `POST /api/reservations` - Create reservation
- `GET /api/reservations` - Get all reservations
- `DELETE /api/reservations/:id` - Cancel reservation

### Orders
- `POST /api/orders` - Create order
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get order by ID
- `PUT /api/orders/:id/status` - Update order status

### Inventory
- `GET /api/inventory` - Get all inventory items
- `GET /api/inventory/low-stock` - Get low stock items
- `POST /api/inventory` - Add inventory item
- `PUT /api/inventory/:id` - Update inventory

### Reports
- `GET /api/reports/daily-sales` - Get daily sales report
- `GET /api/reports/sales-by-category` - Get sales by category

## Database Schema

### menu_items
- id, name, description, price, category, available, created_at

### tables
- id, table_number, capacity, status, created_at

### reservations
- id, table_id, customer_name, customer_phone, reservation_date, party_size, status, created_at

### orders
- id, table_id, order_number, customer_name, total_amount, status, created_at

### order_items
- id, order_id, menu_item_id, quantity, price, subtotal

### inventory
- id, item_name, quantity, unit, min_threshold, last_updated

## Sample Data

The system automatically initializes with sample data on first run:
- 8 sample menu items
- 10 tables (tables 1-5: capacity 4, tables 6-10: capacity 6)
- 7 inventory items

## Technologies Used

- Express.js
- SQLite3
- CORS
- Body-parser

## License

ISC

