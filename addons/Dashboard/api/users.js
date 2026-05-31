const express = require('express');
const router = express.Router();
const { User } = require('../../../models');

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findOne({ where: { discordId: req.params.id } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user.discordId,
        username: user.username,
        avatar: user.avatar,
        roles: user.roles,
        upiIds: user.upiIds,
        ltcWallets: user.ltcWallets
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user roles (admin only)
router.put('/:id/roles', async (req, res) => {
  // TODO: Add admin check
  const { roles } = req.body;

  try {
    const user = await User.findOne({ where: { discordId: req.params.id } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    await user.update({ roles });

    res.json({
      message: 'Roles updated successfully',
      user: {
        id: user.discordId,
        roles: user.roles
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Add UPI ID
router.post('/:id/upi', async (req, res) => {
  const { upi, label } = req.body;

  try {
    const user = await User.findOne({ where: { discordId: req.params.id } });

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
router.post('/:id/ltc', async (req, res) => {
  const { address, label } = req.body;

  try {
    const user = await User.findOne({ where: { discordId: req.params.id } });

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

module.exports = router;