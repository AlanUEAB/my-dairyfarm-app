const bcrypt = require('bcryptjs');
const hash = '$2a$12$ylUfjeQCW8elp9/KwV7Ly.ajFeibORuvfKbKyJKxk2jkW8qBF9iEa';
(async()=>{
  const ok = await bcrypt.compare('adminpass', hash);
  console.log('bcrypt.compare(adminpass, hash) ->', ok);
  const ok2 = await bcrypt.compare('adminpass', await bcrypt.hash('adminpass', 12));
  console.log('bcrypt self-check ->', ok2);
})();