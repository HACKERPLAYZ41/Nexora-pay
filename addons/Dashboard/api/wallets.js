const express = require('express');
const router = express.Router();
const { User } = require('../../../models');

// Get user's UPI IDs
router.get('/upi/:userId', async (req, res) => {
  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ upiIds: user.upiIds || [] });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's LTC wallets
router.get('/ltc/:userId', async (req, res) => {
  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ ltcWallets: user.ltcWallets || [] });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add UPI ID
router.post('/upi/:userId', async (req, res) => {
  const { upi, label } = req.body;

  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const upiIds = user.upiIds || [];

    if (upiIds.length >= 3) {
      return res.status(400).json({ error: 'Maximum 3 UPI IDs allowed' });
    }

    upiIds.push({ upi, label: label || 'UPI ID', primary: upiIds.length === 0 });
    await user.update({ upiIds });

    res.json({
      message: 'UPI ID added successfully',
      upiIds: user.upiIds
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add LTC wallet
router.post('/ltc/:userId', async (req, res) => {
  const { address, label } = req.body;

  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const ltcWallets = user.ltcWallets || [];

    if (ltcWallets.length >= 3) {
      return res.status(400).json({ error: 'Maximum 3 LTC wallets allowed' });
    }

    ltcWallets.push({ address, label: label || 'LTC Wallet', primary: ltcWallets.length === 0 });
    await user.update({ ltcWallets });

    res.json({
      message: 'LTC wallet added successfully',
      ltcWallets: user.ltcWallets
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove UPI ID
router.delete('/upi/:userId/:upi', async (req, res) => {
  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const upiIds = user.upiIds || [];
    const index = upiIds.findIndex(id => id.upi.toLowerCase() === req.params.upi.toLowerCase());

    if (index === -1) {
      return res.status(404).json({ error: 'UPI ID not found' });
    }

    upiIds.splice(index, 1);

    // If we removed the primary, set the first remaining as primary
    if (upiIds.length > 0 && !upiIds.some(id => id.primary)) {
      upiIds[0].primary = true;
    }

    await user.update({ upiIds });

    res.json({
      message: 'UPI ID removed successfully',
      upiIds: user.upiIds
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove LTC wallet
router.delete('/ltc/:userId/:address', async (req, res) => {
  try {
    const user = await User.findOne({ where: { discordId: req.params.userId } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const ltcWallets = user.ltcWallets || [];
    const index = ltcWallets.findIndex(w => w.address.toLowerCase() === req.params.address.toLowerCase());

    if (index === -1) {
      return res.status(404).json({ error: 'LTC wallet not found' });
    }

    ltcWallets.splice(index, 1);

    // If we removed the primary, set the first remaining as primary
    if (ltcWallets.length > 0 && !ltcWallets.some(w => w.primary)) {
      ltcWallets[0].primary = true;
    }

    await user.update({ ltcWallets });

    res.json({
      message: 'LTC wallet removed successfully',
      ltcWallets: user.ltcWallets
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;