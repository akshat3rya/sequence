const { OAuth2Client } = require('google-auth-library');
const db = require('./db');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function verifyGoogleToken(idToken) {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID
  });

  return ticket.getPayload();
}

function findOrCreateUser(profile) {
  return new Promise((resolve, reject) => {
    const { sub, email, name } = profile;

    db.get(
      'SELECT * FROM users WHERE id = ?',
      [sub],
      (err, row) => {
        if (err) return reject(err);
        if (row) return resolve(row);

        const createdAt = new Date().toISOString();
        db.run(
          'INSERT INTO users (id, email, name, createdAt) VALUES (?, ?, ?, ?)',
          [sub, email, name, createdAt],
          err => {
            if (err) reject(err);
            else resolve({ id: sub, email, name });
          }
        );
      }
    );
  });
}

module.exports = { verifyGoogleToken, findOrCreateUser };
