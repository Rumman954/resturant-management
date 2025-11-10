let menuItems = [];
let orders = [];
let tables = [];
let reservations = [];
let inventory = [];
let selectedOrderItems = [];

// Load data on page load
window.onload = () => {
    loadMenu();
    loadOrders();
    loadTables();
    loadReservations();
    loadInventory();
    loadReports();
};

function showTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab').forEach(btn => {
        btn.classList.remove('active');
    });

    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
    document.getElementById(modalId.replace('-modal', '-form')).reset();
    selectedOrderItems = [];
}

// ============ MENU ============

async function loadMenu() {
    try {
        const response = await fetch('/api/menu');
        menuItems = await response.json();
        displayMenu();
    } catch (error) {
        console.error('Error loading menu:', error);
    }
}

function displayMenu() {
    const container = document.getElementById('menu-container');
    container.innerHTML = '';

    menuItems.forEach(item => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <h3>${item.name}</h3>
            <p>${item.description || 'No description'}</p>
            <p><strong>$${item.price.toFixed(2)}</strong></p>
            <p>Category: ${item.category}</p>
            <p>Status: ${item.available ? 'Available' : 'Unavailable'}</p>
        `;
        container.appendChild(card);
    });
}

function openMenuModal() {
    document.getElementById('menu-modal').classList.add('show');
}

document.getElementById('menu-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        name: document.getElementById('menu-name').value,
        description: document.getElementById('menu-description').value,
        price: parseFloat(document.getElementById('menu-price').value),
        category: document.getElementById('menu-category').value,
        available: 1
    };

    try {
        const response = await fetch('/api/menu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            alert('Menu item added successfully');
            closeModal('menu-modal');
            loadMenu();
        } else {
            const error = await response.json();
            alert(error.error);
        }
    } catch (error) {
        alert('Error adding menu item');
    }
});

// ============ ORDERS ============

async function loadOrders() {
    try {
        const response = await fetch('/api/orders');
        orders = await response.json();
        displayOrders();
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function displayOrders() {
    const container = document.getElementById('orders-container');
    container.innerHTML = '<table><thead><tr><th>Order #</th><th>Table</th><th>Customer</th><th>Total</th><th>Status</th><th>Actions</th></tr></thead><tbody>';

    orders.forEach(order => {
        container.innerHTML += `
            <tr>
                <td>${order.order_number}</td>
                <td>${order.table_number || 'N/A'}</td>
                <td>${order.customer_name || 'N/A'}</td>
                <td>$${order.total_amount.toFixed(2)}</td>
                <td>${order.status}</td>
                <td>
                    <button class="btn btn-small" onclick="updateOrderStatus(${order.id}, 'preparing')">Preparing</button>
                    <button class="btn btn-small" onclick="updateOrderStatus(${order.id}, 'ready')">Ready</button>
                    <button class="btn btn-small btn-success" onclick="updateOrderStatus(${order.id}, 'completed')">Complete</button>
                </td>
            </tr>
        `;
    });

    container.innerHTML += '</tbody></table>';
}

async function updateOrderStatus(orderId, status) {
    try {
        const response = await fetch(`/api/orders/${orderId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        if (response.ok) {
            loadOrders();
            loadTables();
        } else {
            alert('Failed to update order status');
        }
    } catch (error) {
        alert('Error updating order status');
    }
}

function openOrderModal() {
    loadTablesForSelect('order-table');
    loadMenuForOrder();
    document.getElementById('order-modal').classList.add('show');
}

function loadMenuForOrder() {
    const container = document.getElementById('order-items-list');
    container.innerHTML = '';

    menuItems.filter(item => item.available).forEach(item => {
        const div = document.createElement('div');
        div.className = 'order-item';
        div.innerHTML = `
            <span>${item.name} - $${item.price.toFixed(2)}</span>
            <div>
                <input type="number" class="quantity-input" id="item-${item.id}" value="0" min="0">
                <button class="btn btn-small" onclick="addToOrder(${item.id}, ${item.price})">Add</button>
            </div>
        `;
        container.appendChild(div);
    });
}

function addToOrder(itemId, price) {
    const quantity = parseInt(document.getElementById(`item-${itemId}`).value);
    if (quantity <= 0) return;

    const existingItem = selectedOrderItems.find(item => item.menu_item_id === itemId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        selectedOrderItems.push({ menu_item_id: itemId, quantity, price });
    }

    updateSelectedItems();
    document.getElementById(`item-${itemId}`).value = 0;
}

function updateSelectedItems() {
    const container = document.getElementById('selected-items');
    container.innerHTML = '<h3>Selected Items:</h3>';

    selectedOrderItems.forEach((item, index) => {
        const menuItem = menuItems.find(m => m.id === item.menu_item_id);
        container.innerHTML += `
            <div class="order-item">
                <span>${menuItem.name} x ${item.quantity} = $${(item.price * item.quantity).toFixed(2)}</span>
                <button class="btn btn-small btn-danger" onclick="removeFromOrder(${index})">Remove</button>
            </div>
        `;
    });

    const total = selectedOrderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    container.innerHTML += `<h3>Total: $${total.toFixed(2)}</h3>`;
}

function removeFromOrder(index) {
    selectedOrderItems.splice(index, 1);
    updateSelectedItems();
}

document.getElementById('order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (selectedOrderItems.length === 0) {
        alert('Please select at least one item');
        return;
    }

    const data = {
        table_id: document.getElementById('order-table').value || null,
        customer_name: document.getElementById('order-customer').value || null,
        items: selectedOrderItems
    };

    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            alert('Order created successfully');
            closeModal('order-modal');
            loadOrders();
            loadTables();
        } else {
            const error = await response.json();
            alert(error.error);
        }
    } catch (error) {
        alert('Error creating order');
    }
});

// ============ TABLES ============

async function loadTables() {
    try {
        const response = await fetch('/api/tables');
        tables = await response.json();
        displayTables();
    } catch (error) {
        console.error('Error loading tables:', error);
    }
}

function displayTables() {
    const container = document.getElementById('tables-container');
    container.innerHTML = '';

    tables.forEach(table => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <h3>Table ${table.table_number}</h3>
            <p>Capacity: ${table.capacity}</p>
            <p class="status ${table.status}">${table.status}</p>
            <button class="btn btn-small" onclick="updateTableStatus(${table.id}, 'available')">Available</button>
            <button class="btn btn-small" onclick="updateTableStatus(${table.id}, 'occupied')">Occupied</button>
            <button class="btn btn-small" onclick="updateTableStatus(${table.id}, 'maintenance')">Maintenance</button>
        `;
        container.appendChild(card);
    });
}

async function updateTableStatus(tableId, status) {
    try {
        const response = await fetch(`/api/tables/${tableId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });

        if (response.ok) {
            loadTables();
        } else {
            alert('Failed to update table status');
        }
    } catch (error) {
        alert('Error updating table status');
    }
}

function loadTablesForSelect(selectId) {
    const select = document.getElementById(selectId);
    select.innerHTML = '<option value="">Select Table</option>';
    tables.filter(t => t.status === 'available').forEach(table => {
        select.innerHTML += `<option value="${table.id}">Table ${table.table_number} (Capacity: ${table.capacity})</option>`;
    });
}

// ============ RESERVATIONS ============

async function loadReservations() {
    try {
        const response = await fetch('/api/reservations');
        reservations = await response.json();
        displayReservations();
    } catch (error) {
        console.error('Error loading reservations:', error);
    }
}

function displayReservations() {
    const container = document.getElementById('reservations-container');
    container.innerHTML = '<table><thead><tr><th>Table</th><th>Customer</th><th>Phone</th><th>Date</th><th>Party Size</th><th>Status</th><th>Actions</th></tr></thead><tbody>';

    reservations.forEach(reservation => {
        container.innerHTML += `
            <tr>
                <td>Table ${reservation.table_number}</td>
                <td>${reservation.customer_name}</td>
                <td>${reservation.customer_phone}</td>
                <td>${new Date(reservation.reservation_date).toLocaleString()}</td>
                <td>${reservation.party_size}</td>
                <td>${reservation.status}</td>
                <td>
                    ${reservation.status === 'confirmed' ? `<button class="btn btn-small btn-danger" onclick="cancelReservation(${reservation.id})">Cancel</button>` : ''}
                </td>
            </tr>
        `;
    });

    container.innerHTML += '</tbody></table>';
}

function openReservationModal() {
    loadTablesForSelect('reservation-table');
    document.getElementById('reservation-modal').classList.add('show');
}

document.getElementById('reservation-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        table_id: parseInt(document.getElementById('reservation-table').value),
        customer_name: document.getElementById('reservation-name').value,
        customer_phone: document.getElementById('reservation-phone').value,
        reservation_date: document.getElementById('reservation-date').value,
        party_size: parseInt(document.getElementById('reservation-party').value)
    };

    try {
        const response = await fetch('/api/reservations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            alert('Reservation created successfully');
            closeModal('reservation-modal');
            loadReservations();
            loadTables();
        } else {
            const error = await response.json();
            alert(error.error);
        }
    } catch (error) {
        alert('Error creating reservation');
    }
});

async function cancelReservation(reservationId) {
    if (!confirm('Are you sure you want to cancel this reservation?')) return;

    try {
        const response = await fetch(`/api/reservations/${reservationId}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadReservations();
            loadTables();
        } else {
            alert('Failed to cancel reservation');
        }
    } catch (error) {
        alert('Error cancelling reservation');
    }
}

// ============ INVENTORY ============

async function loadInventory() {
    try {
        const response = await fetch('/api/inventory');
        inventory = await response.json();
        displayInventory();

        // Check for low stock
        const lowStockResponse = await fetch('/api/inventory/low-stock');
        const lowStock = await lowStockResponse.json();
        displayLowStockAlerts(lowStock);
    } catch (error) {
        console.error('Error loading inventory:', error);
    }
}

function displayLowStockAlerts(lowStock) {
    const container = document.getElementById('inventory-alerts');
    container.innerHTML = '';

    if (lowStock.length > 0) {
        lowStock.forEach(item => {
            const alert = document.createElement('div');
            alert.className = 'alert alert-warning';
            alert.textContent = `⚠️ Low stock: ${item.item_name} - ${item.quantity} ${item.unit} remaining (min: ${item.min_threshold})`;
            container.appendChild(alert);
        });
    }
}

function displayInventory() {
    const container = document.getElementById('inventory-container');
    container.innerHTML = '<table><thead><tr><th>Item Name</th><th>Quantity</th><th>Unit</th><th>Min Threshold</th><th>Last Updated</th><th>Actions</th></tr></thead><tbody>';

    inventory.forEach(item => {
        const isLowStock = item.quantity <= item.min_threshold;
        container.innerHTML += `
            <tr style="${isLowStock ? 'background: #fff3cd;' : ''}">
                <td>${item.item_name}</td>
                <td>${item.quantity}</td>
                <td>${item.unit}</td>
                <td>${item.min_threshold}</td>
                <td>${new Date(item.last_updated).toLocaleString()}</td>
                <td>
                    <button class="btn btn-small" onclick="updateInventoryItem(${item.id})">Update</button>
                </td>
            </tr>
        `;
    });

    container.innerHTML += '</tbody></table>';
}

function updateInventoryItem(itemId) {
    const item = inventory.find(i => i.id === itemId);
    const newQuantity = prompt(`Enter new quantity for ${item.item_name}:`, item.quantity);
    if (newQuantity === null) return;

    fetch(`/api/inventory/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: parseInt(newQuantity), min_threshold: item.min_threshold })
    })
    .then(response => response.json())
    .then(data => {
        if (data.error) {
            alert(data.error);
        } else {
            loadInventory();
        }
    })
    .catch(error => {
        alert('Error updating inventory');
    });
}

function openInventoryModal() {
    document.getElementById('inventory-modal').classList.add('show');
}

document.getElementById('inventory-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {
        item_name: document.getElementById('inventory-name').value,
        quantity: parseInt(document.getElementById('inventory-quantity').value),
        unit: document.getElementById('inventory-unit').value,
        min_threshold: parseInt(document.getElementById('inventory-threshold').value)
    };

    try {
        const response = await fetch('/api/inventory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            alert('Inventory item added successfully');
            closeModal('inventory-modal');
            loadInventory();
        } else {
            const error = await response.json();
            alert(error.error);
        }
    } catch (error) {
        alert('Error adding inventory item');
    }
});

// ============ REPORTS ============

async function loadReports() {
    try {
        const dailySalesResponse = await fetch('/api/reports/daily-sales');
        const dailySales = await dailySalesResponse.json();

        const salesByCategoryResponse = await fetch('/api/reports/sales-by-category');
        const salesByCategory = await salesByCategoryResponse.json();

        displayReports(dailySales, salesByCategory);
    } catch (error) {
        console.error('Error loading reports:', error);
    }
}

function displayReports(dailySales, salesByCategory) {
    const container = document.getElementById('reports-container');
    container.innerHTML = `
        <div class="card" style="margin-bottom: 20px;">
            <h3>Daily Sales Report</h3>
            <p>Date: ${dailySales.date || 'N/A'}</p>
            <p>Total Orders: ${dailySales.total_orders || 0}</p>
            <p>Total Revenue: $${(dailySales.total_revenue || 0).toFixed(2)}</p>
            <p>Average Order Value: $${(dailySales.average_order_value || 0).toFixed(2)}</p>
        </div>
        <div class="card">
            <h3>Sales by Category</h3>
            <table>
                <thead>
                    <tr>
                        <th>Category</th>
                        <th>Quantity Sold</th>
                        <th>Revenue</th>
                    </tr>
                </thead>
                <tbody>
                    ${salesByCategory.map(cat => `
                        <tr>
                            <td>${cat.category}</td>
                            <td>${cat.total_quantity}</td>
                            <td>$${cat.total_revenue.toFixed(2)}</td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

