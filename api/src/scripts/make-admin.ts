import { exec, pool } from '../db.js';

// Usage : npm run make-admin -- ton@email.com
const email = process.argv[2]?.trim().toLowerCase();

try {
  if (!email) {
    console.error('Indiquez un e-mail : npm run make-admin -- ton@email.com');
    process.exitCode = 1;
  } else {
    const result = await exec("UPDATE users SET role = 'admin', is_banned = 0 WHERE email = ?", [email]);
    if (result.affectedRows === 0) {
      console.error(`Aucun compte avec l'e-mail ${email}. Inscris-toi d'abord dans l'application.`);
      process.exitCode = 1;
    } else {
      console.log(`${email} est maintenant administrateur.`);
    }
  }
} finally {
  await pool.end();
}
