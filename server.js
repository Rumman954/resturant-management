const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));

// Database setup
const db = new sqlite3.Database('./restaurant.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    
    // Create menu_items table
    db.run(`CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      category TEXT NOT NULL,
      available INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        console.error('Error creating menu_items table:', err.message);
      } else {
        console.log('Menu items table ready');
      }
    });

    // Create tables table (restaurant tables)
    db.run(`CREATE TABLE IF NOT EXISTS tables (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_number INTEGER UNIQUE NOT NULL,
      capacity INTEGER NOT NULL,
      status TEXT DEFAULT 'available',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        console.error('Error creating tables table:', err.message);
      } else {
        console.log('Tables table ready');
      }
    });

    // Create reservations table
    db.run(`CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      reservation_date DATETIME NOT NULL,
      party_size INTEGER NOT NULL,
      status TEXT DEFAULT 'confirmed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (table_id) REFERENCES tables(id)
    )`, (err) => {
      if (err) {
        console.error('Error creating reservations table:', err.message);
      } else {
        console.log('Reservations table ready');
      }
    });

    // Create orders table
    db.run(`CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      table_id INTEGER,
      order_number TEXT UNIQUE NOT NULL,
      customer_name TEXT,
      total_amount REAL DEFAULT 0,
      status TEXT DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (table_id) REFERENCES tables(id)
    )`, (err) => {
      if (err) {
        console.error('Error creating orders table:', err.message);
      } else {
        console.log('Orders table ready');
      }
    });

    // Create order_items table
    db.run(`CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      menu_item_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      subtotal REAL NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
    )`, (err) => {
      if (err) {
        console.error('Error creating order_items table:', err.message);
      } else {
        console.log('Order items table ready');
      }
    });

    // Create inventory table
    db.run(`CREATE TABLE IF NOT EXISTS inventory (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_name TEXT UNIQUE NOT NULL,
      quantity INTEGER NOT NULL,
      unit TEXT NOT NULL,
      min_threshold INTEGER DEFAULT 10,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
      if (err) {
        console.error('Error creating inventory table:', err.message);
      } else {
        console.log('Inventory table ready');
      }
    });

    // Initialize sample data
    initializeSampleData();
  }
});

// Generate unique order number
function generateOrderNumber() {
  return 'ORD-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
}

// Initialize sample data
function initializeSampleData() {
  // Check if data already exists
  db.get('SELECT COUNT(*) as count FROM menu_items', [], (err, row) => {
    if (err) return;
    
    if (row.count === 0) {
      // Insert sample menu items
      const menuItems = [
        ['Burger', 'Delicious beef burger', 12.99, 'Main Course', 1],
        ['Pizza', 'Margherita pizza', 15.99, 'Main Course', 1],
        ['Pasta', 'Spaghetti carbonara', 13.99, 'Main Course', 1],
        ['Salad', 'Fresh garden salad', 8.99, 'Appetizer', 1],
        ['Soup', 'Tomato soup', 6.99, 'Appetizer', 1],
        ['Coke', 'Soft drink', 2.99, 'Beverage', 1],
        ['Coffee', 'Hot coffee', 3.99, 'Beverage', 1],
        ['Cake', 'Chocolate cake', 7.99, 'Dessert', 1]
      ];

      const stmt = db.prepare('INSERT INTO menu_items (name, description, price, category, available) VALUES (?, ?, ?, ?, ?)');
      menuItems.forEach(item => {
        stmt.run(item);
      });
      stmt.finalize();

      // Insert sample tables
      for (let i = 1; i <= 10; i++) {
        db.run('INSERT INTO tables (table_number, capacity, status) VALUES (?, ?, ?)', 
          [i, i <= 5 ? 4 : 6, 'available']);
      }

      // Insert sample inventory
      const inventoryItems = [
        ['Beef', 50, 'kg', 10],
        ['Chicken', 30, 'kg', 10],
        ['Tomatoes', 100, 'kg', 20],
        ['Lettuce', 20, 'kg', 5],
        ['Cheese', 25, 'kg', 10],
        ['Flour', 100, 'kg', 20],
        ['Cooking Oil', 50, 'L', 10]
      ];

      const invStmt = db.prepare('INSERT INTO inventory (item_name, quantity, unit, min_threshold) VALUES (?, ?, ?, ?)');
      inventoryItems.forEach(item => {
        invStmt.run(item);
      });
      invStmt.finalize();

      console.log('Sample data initialized');
    }
  });
}

// ============ MENU ITEMS API ============

// Get all menu items
app.get('/api/menu', (req, res) => {
  const category = req.query.category;
  let query = 'SELECT * FROM menu_items WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  query += ' ORDER BY category, name';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Get menu item by ID
app.get('/api/menu/:id', (req, res) => {
  db.get('SELECT * FROM menu_items WHERE id = ?', [req.params.id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!row) {
      return res.status(404).json({ error: 'Menu item not found' });
    }
    res.json(row);
  });
});

// Create menu item
app.post('/api/menu', (req, res) => {
  const { name, description, price, category, available } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run('INSERT INTO menu_items (name, description, price, category, available) VALUES (?, ?, ?, ?, ?)',
    [name, description || null, price, category, available !== undefined ? available : 1],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to create menu item' });
      }
      db.get('SELECT * FROM menu_items WHERE id = ?', [this.lastID], (err, item) => {
        res.status(201).json(item);
      });
    });
});

// Update menu item
app.put('/api/menu/:id', (req, res) => {
  const { name, description, price, category, available } = req.body;
  const id = req.params.id;

  db.run('UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, available = ? WHERE id = ?',
    [name, description, price, category, available, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update menu item' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Menu item not found' });
      }
      db.get('SELECT * FROM menu_items WHERE id = ?', [id], (err, item) => {
        res.json(item);
      });
    });
});

// ============ TABLES API ============

// Get all tables
app.get('/api/tables', (req, res) => {
  db.all('SELECT * FROM tables ORDER BY table_number', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Get available tables
app.get('/api/tables/available', (req, res) => {
  const capacity = req.query.capacity;
  let query = "SELECT * FROM tables WHERE status = 'available'";
  const params = [];

  if (capacity) {
    query += ' AND capacity >= ?';
    params.push(capacity);
  }

  query += ' ORDER BY table_number';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Update table status
app.put('/api/tables/:id/status', (req, res) => {
  const { status } = req.body;
  const id = req.params.id;

  if (!['available', 'occupied', 'reserved', 'maintenance'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  db.run('UPDATE tables SET status = ? WHERE id = ?', [status, id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update table status' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Table not found' });
    }
    res.json({ message: 'Table status updated' });
  });
});

// ============ RESERVATIONS API ============

// Create reservation
app.post('/api/reservations', (req, res) => {
  const { table_id, customer_name, customer_phone, reservation_date, party_size } = req.body;

  if (!table_id || !customer_name || !customer_phone || !reservation_date || !party_size) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Check if table is available
  db.get('SELECT * FROM tables WHERE id = ? AND status = ?', [table_id, 'available'], (err, table) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!table) {
      return res.status(400).json({ error: 'Table is not available' });
    }
    if (table.capacity < party_size) {
      return res.status(400).json({ error: 'Party size exceeds table capacity' });
    }

    // Check for conflicting reservations
    db.get('SELECT * FROM reservations WHERE table_id = ? AND reservation_date = ? AND status = ?',
      [table_id, reservation_date, 'confirmed'], (err, existing) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (existing) {
        return res.status(400).json({ error: 'Table already reserved for this time' });
      }

      // Create reservation
      db.run('INSERT INTO reservations (table_id, customer_name, customer_phone, reservation_date, party_size) VALUES (?, ?, ?, ?, ?)',
        [table_id, customer_name, customer_phone, reservation_date, party_size],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create reservation' });
          }

          // Update table status
          db.run('UPDATE tables SET status = ? WHERE id = ?', ['reserved', table_id]);

          db.get('SELECT * FROM reservations WHERE id = ?', [this.lastID], (err, reservation) => {
            res.status(201).json(reservation);
          });
        });
    });
  });
});

// Get all reservations
app.get('/api/reservations', (req, res) => {
  db.all(`SELECT r.*, t.table_number, t.capacity 
    FROM reservations r 
    JOIN tables t ON r.table_id = t.id 
    ORDER BY r.reservation_date DESC`, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Cancel reservation
app.delete('/api/reservations/:id', (req, res) => {
  const id = req.params.id;

  db.get('SELECT table_id FROM reservations WHERE id = ?', [id], (err, reservation) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!reservation) {
      return res.status(404).json({ error: 'Reservation not found' });
    }

    db.run('UPDATE reservations SET status = ? WHERE id = ?', ['cancelled', id], function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to cancel reservation' });
      }

      // Update table status to available
      db.run('UPDATE tables SET status = ? WHERE id = ?', ['available', reservation.table_id]);

      res.json({ message: 'Reservation cancelled' });
    });
  });
});

// ============ ORDERS API ============

// Create order
app.post('/api/orders', (req, res) => {
  const { table_id, customer_name, items } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).json({ error: 'Order must have at least one item' });
  }

  const orderNumber = generateOrderNumber();
  let totalAmount = 0;

  // Validate menu items and calculate total
  const validateItems = items.map(item => {
    return new Promise((resolve, reject) => {
      db.get('SELECT * FROM menu_items WHERE id = ? AND available = 1', [item.menu_item_id], (err, menuItem) => {
        if (err) {
          reject(err);
        } else if (!menuItem) {
          reject(new Error(`Menu item ${item.menu_item_id} not found or unavailable`));
        } else {
          const subtotal = menuItem.price * item.quantity;
          totalAmount += subtotal;
          resolve({ ...item, price: menuItem.price, subtotal });
        }
      });
    });
  });

  Promise.all(validateItems)
    .then(validatedItems => {
      // Create order
      db.run('INSERT INTO orders (table_id, order_number, customer_name, total_amount) VALUES (?, ?, ?, ?)',
        [table_id || null, orderNumber, customer_name || null, totalAmount],
        function(err) {
          if (err) {
            return res.status(500).json({ error: 'Failed to create order' });
          }

          const orderId = this.lastID;

          // Create order items
          const stmt = db.prepare('INSERT INTO order_items (order_id, menu_item_id, quantity, price, subtotal) VALUES (?, ?, ?, ?, ?)');
          validatedItems.forEach(item => {
            stmt.run([orderId, item.menu_item_id, item.quantity, item.price, item.subtotal]);
          });
          stmt.finalize();

          // Update table status if table_id is provided
          if (table_id) {
            db.run('UPDATE tables SET status = ? WHERE id = ?', ['occupied', table_id]);
          }

          // Auto-update inventory (simple deduction)
          updateInventory(validatedItems);

          // Get complete order
          db.get(`SELECT o.*, 
            GROUP_CONCAT(mi.name || ' x' || oi.quantity) as items
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN menu_items mi ON oi.menu_item_id = mi.id
            WHERE o.id = ?
            GROUP BY o.id`, [orderId], (err, order) => {
            res.status(201).json(order);
          });
        });
    })
    .catch(error => {
      res.status(400).json({ error: error.message });
    });
});

// Update inventory based on order
function updateInventory(orderItems) {
  // This is a simplified inventory update
  // In a real system, you would have a mapping of menu items to inventory items
  orderItems.forEach(item => {
    // Example: reduce some inventory items (simplified)
    // In reality, you'd have a recipe/ingredient mapping
    db.run('UPDATE inventory SET quantity = quantity - ?, last_updated = CURRENT_TIMESTAMP WHERE item_name IN (SELECT item_name FROM inventory LIMIT 1)',
      [item.quantity * 0.1]); // Simplified: reduce by 10% of quantity
  });
}

// Get all orders
app.get('/api/orders', (req, res) => {
  const status = req.query.status;
  let query = `SELECT o.*, 
    COUNT(oi.id) as item_count,
    t.table_number
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN tables t ON o.table_id = t.id
    WHERE 1=1`;
  const params = [];

  if (status) {
    query += ' AND o.status = ?';
    params.push(status);
  }

  query += ' GROUP BY o.id ORDER BY o.created_at DESC';

  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Get order by ID
app.get('/api/orders/:id', (req, res) => {
  const orderId = req.params.id;

  db.get('SELECT * FROM orders WHERE id = ?', [orderId], (err, order) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    db.all(`SELECT oi.*, mi.name as item_name, mi.description
      FROM order_items oi
      JOIN menu_items mi ON oi.menu_item_id = mi.id
      WHERE oi.order_id = ?`, [orderId], (err, items) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      res.json({ ...order, items });
    });
  });
});

// Update order status
app.put('/api/orders/:id/status', (req, res) => {
  const { status } = req.body;
  const id = req.params.id;

  if (!['pending', 'preparing', 'ready', 'completed', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  db.run('UPDATE orders SET status = ? WHERE id = ?', [status, id], function(err) {
    if (err) {
      return res.status(500).json({ error: 'Failed to update order status' });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // If order is completed, free up the table
    if (status === 'completed') {
      db.get('SELECT table_id FROM orders WHERE id = ?', [id], (err, order) => {
        if (order && order.table_id) {
          db.run('UPDATE tables SET status = ? WHERE id = ?', ['available', order.table_id]);
        }
      });
    }

    res.json({ message: 'Order status updated' });
  });
});

// ============ INVENTORY API ============

// Get all inventory items
app.get('/api/inventory', (req, res) => {
  db.all('SELECT * FROM inventory ORDER BY item_name', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Get low stock items
app.get('/api/inventory/low-stock', (req, res) => {
  db.all('SELECT * FROM inventory WHERE quantity <= min_threshold ORDER BY quantity ASC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Update inventory
app.put('/api/inventory/:id', (req, res) => {
  const { quantity, min_threshold } = req.body;
  const id = req.params.id;

  if (quantity === undefined) {
    return res.status(400).json({ error: 'Quantity is required' });
  }

  db.run('UPDATE inventory SET quantity = ?, min_threshold = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?',
    [quantity, min_threshold || null, id],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update inventory' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Inventory item not found' });
      }
      db.get('SELECT * FROM inventory WHERE id = ?', [id], (err, item) => {
        res.json(item);
      });
    });
});

// Add inventory item
app.post('/api/inventory', (req, res) => {
  const { item_name, quantity, unit, min_threshold } = req.body;

  if (!item_name || quantity === undefined || !unit) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  db.run('INSERT INTO inventory (item_name, quantity, unit, min_threshold) VALUES (?, ?, ?, ?)',
    [item_name, quantity, unit, min_threshold || 10],
    function(err) {
      if (err) {
        if (err.message.includes('UNIQUE constraint failed')) {
          return res.status(400).json({ error: 'Inventory item already exists' });
        }
        return res.status(500).json({ error: 'Failed to create inventory item' });
      }
      db.get('SELECT * FROM inventory WHERE id = ?', [this.lastID], (err, item) => {
        res.status(201).json(item);
      });
    });
});

// ============ REPORTING API ============

// Get daily sales report
app.get('/api/reports/daily-sales', (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];

  db.all(`SELECT 
    DATE(created_at) as date,
    COUNT(*) as total_orders,
    SUM(total_amount) as total_revenue,
    AVG(total_amount) as average_order_value
    FROM orders 
    WHERE DATE(created_at) = ? AND status = 'completed'
    GROUP BY DATE(created_at)`, [date], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows[0] || { date, total_orders: 0, total_revenue: 0, average_order_value: 0 });
  });
});

// Get sales by category
app.get('/api/reports/sales-by-category', (req, res) => {
  db.all(`SELECT 
    mi.category,
    SUM(oi.quantity) as total_quantity,
    SUM(oi.subtotal) as total_revenue
    FROM order_items oi
    JOIN menu_items mi ON oi.menu_item_id = mi.id
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status = 'completed'
    GROUP BY mi.category
    ORDER BY total_revenue DESC`, [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: 'Database error' });
    }
    res.json(rows);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Restaurant Management server running on http://localhost:${PORT}`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  db.close((err) => {
    if (err) {
      console.error(err.message);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});

