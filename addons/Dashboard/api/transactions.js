const express = require('express');
const router = express.Router();
const { Transaction, User } = require('../../../models');
const { verifyLtcTransaction } = require('../../../services/blockchainService');

// Get all transactions for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      where: {
        [req.query.type ? '$or$' : '$or$']: [
          { senderId: req.params.userId },
          { receiverId: req.params.userId }
        ]
      },
      order: [['createdAt', 'DESC']],
      limit: 50
    });

    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get transaction by ID
router.get('/:id', async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ where: { transactionId: req.params.id } });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Create a new transaction
router.post('/', async (req, res) => {
  const { type, amount, currency, senderId, receiverId, note, hash } = req.body;

  try {
    const transaction = await Transaction.create({
      transactionId: `${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      amount,
      currency: currency || (type === 'upi' ? 'INR' : 'LTC'),
      senderId,
      receiverId,
      status: 'pending',
      note,
      hash
    });

    res.status(201).json({
      message: 'Transaction created successfully',
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update transaction status
router.put('/:id/status', async (req, res) => {
  const { status, confirmations } = req.body;

  try {
    const transaction = await Transaction.findOne({ where: { transactionId: req.params.id } });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    await transaction.update({
      status,
      confirmations: confirmations || transaction.confirmations
    });

    res.json({
      message: 'Transaction updated successfully',
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Verify LTC transaction
router.post('/:id/verify', async (req, res) => {
  try {
    const transaction = await Transaction.findOne({ where: { transactionId: req.params.id } });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    if (transaction.type !== 'ltc') {
      return res.status(400).json({ error: 'Only LTC transactions can be verified this way' });
    }

    const verification = await verifyLtcTransaction(transaction.transactionId);

    if (!verification.found) {
      return res.status(404).json({ error: 'Transaction not found on blockchain' });
    }

    await transaction.update({
      confirmations: verification.confirmations,
      status: verification.confirmations >= 3 ? 'confirmed' :
        verification.confirmations > 0 ? 'confirming' : 'pending'
    });

    res.json({
      message: 'Transaction verified',
      verification,
      transaction
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get pending transactions for a user
router.get('/pending/:userId', async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      where: {
        receiverId: req.params.userId,
        status: ['pending', 'confirming']
      },
      order: [['createdAt', 'DESC']]
    });

    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get completed transactions for a user
router.get('/completed/:userId', async (req, res) => {
  try {
    const transactions = await Transaction.findAll({
      where: {
        receiverId: req.params.userId,
        status: 'confirmed'
      },
      order: [['createdAt', 'DESC']]
    });

    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;