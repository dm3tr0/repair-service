const express = require('express');
const { verifyToken } = require('../middleware/auth');
const db = require('../models/db');

const router = express.Router();

// Create review (client after order completed)
router.post('/', verifyToken, (req, res) => {
  if (req.user.role !== 'client') {
    return res.status(403).json({ error: 'Only clients can leave reviews' });
  }
  const { order_id, rating, comment } = req.body;
  if (!order_id || !rating) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  // Check if order is completed and belongs to client
  db.get(`SELECT * FROM orders WHERE id = ? AND client_id = ? AND status = 'done'`, [order_id, req.user.id], (err, order) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!order) {
      return res.status(404).json({ error: 'Order not found or not completed' });
    }
    db.run(`INSERT INTO reviews (order_id, rating, comment) VALUES (?, ?, ?)`, [order_id, rating, comment], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ id: this.lastID });
    });
  });
});

// Get reviews for master
router.get('/master/:master_id', (req, res) => {
  db.all(`SELECT r.*, o.equipment_type FROM reviews r JOIN orders o ON r.order_id = o.id WHERE o.master_id = ?`, [req.params.master_id], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

module.exports = router;