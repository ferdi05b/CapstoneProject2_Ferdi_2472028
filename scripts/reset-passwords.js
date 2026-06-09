const db = require('../config/database');
const bcrypt = require('bcryptjs');
(async () => {
  try {
    const pw = 'password123';
    const hashed = await bcrypt.hash(pw, 10);
    const [result] = await db.query('UPDATE users SET password = ? WHERE username IN (?, ?, ?, ?, ?)', [hashed, 'admin', 'kepala_lab', 'ketua_prodi', 'staf_admin', 'staf_lab']);
    console.log('updated', result.affectedRows);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
