const express = require('express');
const router = express.Router();

const { createBlock, getSlotsForDay } = require('./slotEngine');
const { verifyGoogleToken, findOrCreateUser } = require('./auth');

// ---------- AUTH MIDDLEWARE ----------
function requireUser(req, res, next) {
  if (!req.cookies.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  req.userId = req.cookies.userId;
  next();
}

// ---------- AUTH ROUTES ----------
router.post('/auth/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ error: 'Missing token' });
    }

    const profile = await verifyGoogleToken(idToken);
    const user = await findOrCreateUser(profile);

res.cookie('userId', user.id, {
  httpOnly: true,
  sameSite: 'lax',
  secure: false // REQUIRED for http://localhost and vercel dev
});


    res.json({ success: true, user });
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
});

router.get('/me', (req, res) => {
  if (!req.cookies.userId) {
    return res.json({ user: null });
  }
  res.json({ user: { id: req.cookies.userId } });
});

// ---------- DATA ROUTES ----------
router.post('/block', requireUser, async (req, res) => {
  try {
    const { date, endSlotIndex, categoryId, startSlotOverride } = req.body;

    if (!date || endSlotIndex === undefined || !categoryId) {
      return res.status(400).json({ error: 'Missing fields' });
    }

    const result = await createBlock({
      userId: req.userId,
      date,
      endSlotIndex,
      categoryId,
      startSlotOverride
    });

    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/day/:date', requireUser, async (req, res) => {
  try {
    const { date } = req.params;
    const slots = await getSlotsForDay(req.userId, date);

    const result = {};
    for (const [slotIndex, categoryId] of slots.entries()) {
      result[slotIndex] = categoryId;
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
