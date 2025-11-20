const express = require('express');
const { verifyToken } = require('../middleware/auth');
const db = require('../models/db');

const router = express.Router();

// Create order (client)
router.post('/', verifyToken, (req, res) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ error: 'Only clients can create orders' });
  }
  const { equipment_type, problem_description, deadline } = req.body;
  if (!equipment_type || !problem_description) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  db.run(`INSERT INTO orders (client_id, equipment_type, problem_description, deadline) VALUES (?, ?, ?, ?)`, [req.user.id, equipment_type, problem_description, deadline], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.status(201).json({ id: this.lastID });
  });
});

// Get orders for user
router.get('/', verifyToken, (req, res) => {
  let query = `SELECT o.* FROM orders o WHERE `;
  let params = [];
  if (req.user.role === 'client') {
    query += `o.client_id = ?`;
    params.push(req.user.id);
  } else if (req.user.role === 'master') {
    query += `o.master_id = ? AND (o.status != 'done' OR NOT EXISTS (SELECT 1 FROM reviews r WHERE r.order_id = o.id))`;
    params.push(req.user.id);
  } else if (req.user.role === 'admin') {
    query = `SELECT * FROM orders`;
  }
  db.all(query, params, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Get available orders for masters
router.get('/available', verifyToken, (req, res) => {
  if (req.user.role !== 'master') {
    return res.status(403).json({ error: 'Only masters can view available orders' });
  }
  db.all(`SELECT * FROM orders WHERE status = 'pending' AND master_id IS NULL`, (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// Assign master (admin or auto)
router.put('/:id/assign', verifyToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admins can assign masters' });
  }
  const { master_id } = req.body;
  db.run(`UPDATE orders SET master_id = ?, status = 'assigned', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [master_id, req.params.id], function(err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json({ message: 'Order assigned' });
  });
});

// Take order (master)
router.put('/:id/take', verifyToken, (req, res) => {
  if (req.user.role !== 'master') {
    return res.status(403).json({ error: 'Only masters can take orders' });
  }
  db.get(`SELECT * FROM orders WHERE id = ?`, [req.params.id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (order.status !== 'pending' || order.master_id !== null) {
      return res.status(400).json({ error: 'Order not available' });
    }
    db.run(`UPDATE orders SET master_id = ?, status = 'in work', updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [req.user.id, req.params.id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'Order taken' });
    });
  });
});

// Update status (master or admin)
router.put('/:id/status', verifyToken, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'in work', 'done'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  db.get(`SELECT * FROM orders WHERE id = ?`, [req.params.id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    if (req.user.role !== 'admin' && order.master_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    db.run(`UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [status, req.params.id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ message: 'Status updated' });
    });
  });
});

module.exports = router;