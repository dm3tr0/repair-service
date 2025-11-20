let token = localStorage.getItem('token');
let user = JSON.parse(localStorage.getItem('user'));

function showLogin() {
  fetch('/templates/login.html')
    .then(res => res.text())
    .then(html => {
      document.getElementById('content').innerHTML = html;
      document.getElementById('loginForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (res.ok) {
          token = data.token;
          user = data.user;
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));
          updateUI();
        } else {
          alert(data.error);
        }
      });
    });
}

function showRegister() {
  fetch('/templates/register.html')
    .then(res => res.text())
    .then(html => {
      document.getElementById('content').innerHTML = html;
      document.getElementById('registerForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('name').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const role = document.getElementById('role').value;
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, password, role })
        });
        const data = await res.json();
        if (res.ok) {
          alert('Registered successfully. Please login.');
          showLogin();
        } else {
          alert(data.error);
        }
      });
    });
}

function updateUI() {
  if (user) {
    let navButtons = '';
    if (user.role === 'master') {
      navButtons = `
        <button class="btn btn-outline-light me-2" onclick="showMasterDashboard()">Dashboard</button>
      `;
    }
    document.getElementById('nav-links').innerHTML = `
      <span class="navbar-text me-2 text-white">Welcome, ${user.name} (${user.role})</span>
      ${navButtons}
      <button class="btn btn-danger" onclick="logout()">Logout</button>
    `;
    if (user.role === 'client') {
      showClientDashboard();
    } else if (user.role === 'master') {
      showMasterDashboard();
    } else if (user.role === 'admin') {
      showAdminDashboard();
    }
  } else {
    document.getElementById('nav-links').innerHTML = `
      <button class="btn btn-success me-2" onclick="showLogin()"><i class="bi bi-box-arrow-in-right"></i> Login</button>
      <button class="btn btn-primary" onclick="showRegister()"><i class="bi bi-person-plus"></i> Register</button>
    `;
    document.getElementById('content').innerHTML = `
      <div class="container text-center">
        <div class="jumbotron bg-light p-5 rounded">
          <h1 class="display-4"><i class="bi bi-tools"></i> Welcome to Repair Service</h1>
          <p class="lead">Submit your repair requests and track their status with ease.</p>
          <hr class="my-4">
          <p>Join our platform to connect clients with skilled masters for all your repair needs.</p>
          <button class="btn btn-primary btn-lg me-2" onclick="showRegister()"><i class="bi bi-person-plus"></i> Get Started</button>
          <button class="btn btn-outline-primary btn-lg" onclick="showLogin()"><i class="bi bi-box-arrow-in-right"></i> Login</button>
        </div>
      </div>
    `;
  }
}

function logout() {
  token = null;
  user = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateUI();
}

function showClientDashboard() {
  document.getElementById('content').innerHTML = `
    <div class="container-fluid">
      <h2 class="section-header"><i class="bi bi-person-circle"></i> Client Dashboard</h2>
      <button class="btn btn-primary mb-4" onclick="showCreateOrder()"><i class="bi bi-plus-circle"></i> Create New Order</button>
      <h3 class="section-header"><i class="bi bi-list-check"></i> Your Orders</h3>
      <div id="orders" class="row"></div>
    </div>
  `;
  loadOrders();
}

function showCreateOrder() {
  fetch('/templates/create-order.html')
    .then(res => res.text())
    .then(html => {
      document.getElementById('content').innerHTML = html;
      document.getElementById('orderForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const equipment_type = document.getElementById('equipment').value;
        const problem_description = document.getElementById('problem').value;
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ equipment_type, problem_description })
        });
        const data = await res.json();
        if (res.ok) {
          alert('Order created successfully!');
          showClientDashboard();
        } else {
          alert(data.error);
        }
      });
    });
}

function loadOrders() {
  fetch('/api/orders', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(res => res.json())
  .then(orders => {
    const ordersDiv = document.getElementById('orders');
    ordersDiv.innerHTML = orders.map(order => {
      let statusBadge = '';
      if (order.status === 'pending') statusBadge = 'bg-secondary';
      else if (order.status === 'in work') statusBadge = 'bg-info';
      else if (order.status === 'done') statusBadge = 'bg-success';
      else if (order.status === 'To Review') statusBadge = 'bg-warning';
      return `
        <div class="col-md-6 col-lg-4 mb-3">
          <div class="card order-card h-100">
            <div class="card-body">
              <h5 class="card-title"><i class="bi bi-tools"></i> ${order.equipment_type}</h5>
              <p class="card-text">${order.problem_description}</p>
              <span class="badge ${statusBadge} status-badge"><i class="bi bi-info-circle"></i> ${order.status}</span>
              <br><br>
              ${user.role === 'client' && order.status === 'done' ? `<button class="btn btn-secondary" onclick="leaveReview(${order.id})"><i class="bi bi-chat-dots"></i> Leave Review</button>` : ''}
              ${user.role === 'master' && order.status === 'in work' ? `<button class="btn btn-success" onclick="updateStatus(${order.id}, 'done')"><i class="bi bi-check-circle"></i> Mark as Done</button>` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');
  });
}

function loadAvailableOrders() {
  fetch('/api/orders/available', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(res => res.json())
  .then(orders => {
    const ordersDiv = document.getElementById('available-orders');
    ordersDiv.innerHTML = orders.map(order => `
      <div class="card order-card mb-3">
        <div class="card-body">
          <h5 class="card-title"><i class="bi bi-tools"></i> ${order.equipment_type}</h5>
          <p class="card-text">${order.problem_description}</p>
          <span class="badge bg-warning status-badge"><i class="bi bi-clock"></i> Pending</span>
          <br><br>
          <button class="btn btn-primary" onclick="takeOrder(${order.id})"><i class="bi bi-hand-thumbs-up"></i> Take Order</button>
        </div>
      </div>
    `).join('');
  });
}

function loadMyOrders() {
  fetch('/api/orders', {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(res => res.json())
  .then(orders => {
    const ordersDiv = document.getElementById('my-orders');
    ordersDiv.innerHTML = orders.map(order => {
      let statusBadge = '';
      let statusText = order.status === 'done' ? 'To Review' : order.status;
      if (order.status === 'in work') {
        statusBadge = 'bg-info';
      } else if (order.status === 'done') {
        statusBadge = 'bg-warning';
      }
      return `
        <div class="card order-card mb-3">
          <div class="card-body">
            <h5 class="card-title"><i class="bi bi-wrench"></i> ${order.equipment_type}</h5>
            <p class="card-text">${order.problem_description}</p>
            <span class="badge ${statusBadge} status-badge"><i class="bi bi-info-circle"></i> ${statusText}</span>
            <br><br>
            ${order.status === 'in work' ? `<button class="btn btn-success" onclick="updateStatus(${order.id}, 'done')"><i class="bi bi-check-circle"></i> Mark as Done</button>` : ''}
          </div>
        </div>
      `;
    }).join('');
  });
}

async function takeOrder(orderId) {
  const res = await fetch(`/api/orders/${orderId}/take`, {
    method: 'PUT',
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await res.json();
  if (res.ok) {
    alert('Order taken');
    loadAvailableOrders();
    loadMyOrders();
  } else {
    alert(data.error);
  }
}

async function updateStatus(orderId, status) {
  const res = await fetch(`/api/orders/${orderId}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ status })
  });
  const data = await res.json();
  if (res.ok) {
    alert('Status updated');
    loadMyOrders();
  } else {
    alert(data.error);
  }
}

function loadMyReviews() {
  fetch(`/api/reviews/master/${user.id}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  })
  .then(res => res.json())
  .then(reviews => {
    const reviewsDiv = document.getElementById('my-reviews');
    reviewsDiv.innerHTML = reviews.map(review => `
      <div class="card mb-3">
        <div class="card-body">
          <h5 class="card-title"><i class="bi bi-star"></i> ${review.equipment_type}</h5>
          <span class="badge bg-success status-badge"><i class="bi bi-check-circle"></i> Done</span>
          <br><br>
          <p><strong>Rating:</strong> ${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)} (${review.rating}/5)</p>
          <p><strong>Comment:</strong> ${review.comment || 'No comment'}</p>
        </div>
      </div>
    `).join('');
  });
}

function leaveReview(orderId) {
  fetch('/templates/leave-review.html')
    .then(res => res.text())
    .then(html => {
      document.getElementById('content').innerHTML = html;
      document.getElementById('reviewForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const rating = document.getElementById('rating').value;
        const comment = document.getElementById('comment').value;
        const res = await fetch('/api/reviews', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ order_id: orderId, rating, comment })
        });
        const data = await res.json();
        if (res.ok) {
          alert('Review submitted successfully!');
          showClientDashboard();
        } else {
          alert(data.error);
        }
      });
    });
}

function showMasterDashboard() {
  document.getElementById('content').innerHTML = `
    <div class="container-fluid">
      <h2 class="section-header"><i class="bi bi-gear"></i> Master Dashboard</h2>
      <div class="row">
        <div class="col-md-4">
          <h3 class="section-header"><i class="bi bi-clock-history"></i> Available Orders</h3>
          <div id="available-orders"></div>
        </div>
        <div class="col-md-4">
          <h3 class="section-header"><i class="bi bi-list-check"></i> My Orders</h3>
          <div id="my-orders"></div>
        </div>
        <div class="col-md-4">
          <h3 class="section-header"><i class="bi bi-star-fill"></i> My Reviews</h3>
          <div id="my-reviews"></div>
        </div>
      </div>
    </div>
  `;
  loadAvailableOrders();
  loadMyOrders();
  loadMyReviews();
}

function showAdminDashboard() {
  document.getElementById('content').innerHTML = `
    <div class="container-fluid">
      <h2 class="section-header"><i class="bi bi-shield-check"></i> Admin Dashboard</h2>
      <h3 class="section-header"><i class="bi bi-grid"></i> All Orders</h3>
      <div id="orders" class="row"></div>
    </div>
  `;
  loadOrders();
}

updateUI();