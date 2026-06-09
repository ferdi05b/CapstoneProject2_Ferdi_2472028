const db = require('../config/database');
(async () => {
  try {
    const [rows] = await db.query('SELECT id, username, password, role, is_active FROM users WHERE username = ?', ['kepala_lab']);
    console.log(rows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
