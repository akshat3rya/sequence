const db = require('./db');

const BLANK_CATEGORY_ID = 'blank';

function getSlotsForDay(userId, date) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT slotIndex, categoryId FROM time_entries
       WHERE userId = ? AND date = ?`,
      [userId, date],
      (err, rows) => {
        if (err) return reject(err);

        const map = new Map();
        rows.forEach(r => map.set(r.slotIndex, r.categoryId));
        resolve(map);
      }
    );
  });
}

async function createBlock({
  userId,
  date,
  endSlotIndex,
  categoryId,
  startSlotOverride = null
}) {
  if (endSlotIndex < 0 || endSlotIndex > 96) {
    throw new Error('Invalid endSlotIndex');
  }

  const slots = await getSlotsForDay(userId, date);

  // find oldest unassigned slot
  let startSlotIndex = startSlotOverride;
  if (startSlotIndex === null) {
    for (let i = 0; i < endSlotIndex; i++) {
      if (!slots.has(i)) {
        startSlotIndex = i;
        break;
      }
    }
  }

  if (startSlotIndex === null || startSlotIndex >= endSlotIndex) {
    throw new Error('No valid start slot found');
  }

  const statements = [];

  // convert earlier unassigned slots → Blank
  for (let i = 0; i < startSlotIndex; i++) {
    if (!slots.has(i)) {
      statements.push([userId, date, i, BLANK_CATEGORY_ID]);
    }
  }

  // assign category to range
  for (let i = startSlotIndex; i < endSlotIndex; i++) {
    statements.push([userId, date, i, categoryId]);
  }

  return new Promise((resolve, reject) => {
    db.serialize(() => {
      const stmt = db.prepare(`
        INSERT OR REPLACE INTO time_entries
        (userId, date, slotIndex, categoryId)
        VALUES (?, ?, ?, ?)
      `);

      for (const s of statements) {
        stmt.run(s);
      }

      stmt.finalize(err => {
        if (err) reject(err);
        else resolve({ startSlotIndex, endSlotIndex });
      });
    });
  });
}

module.exports = {
  createBlock,
  getSlotsForDay,
  BLANK_CATEGORY_ID
};
