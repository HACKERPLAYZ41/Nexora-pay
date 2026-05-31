const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { User } = require('../../../models');

// Generate JWT token
function generateToken(user, config) {
  return jwt.sign(
    {
      id: user.discordId,
      username: user.username,
      roles: user.roles
    },
    config.Dashboard.JWT_Secret,
    { expiresIn: '7d' }
  );
}

// Login with Discord (handled by passport)
router.post('/login', async (req, res) => {
  // This is handled by passport-discord
  // The actual login happens via /auth/discord
  res.json({ message: 'Use /auth/discord to login' });
});

// Verify token
router.get('/verify', async (req, res) => {
  const config = req.app.get('config');
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, config.Dashboard.JWT_Secret);
    const user = await User.findOne({ where: { discordId: decoded.id } });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      user: {
        id: user.discordId,
        username: user.username,
        avatar: user.avatar,
        roles: user.roles
      }
    });
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

// Get user info
router.get('/me', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const user = await User.findOne({ where: { discordId: req.user.id } });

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

// Logout
router.post('/logout', (req, res) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: 'Logout failed' });
    }
    res.json({ message: 'Logged out successfully' });
  });
});

module.exports = router;