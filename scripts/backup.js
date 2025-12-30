// scripts/backup.js
const Database = require('../storage/db');
const fs = require('fs');
const path = require('path');

console.log('💾 Starting AstraNet backup...');

const db = new Database();
const backupPath = db.createBackup('full');

if (backupPath) {
  console.log(`✅ Backup created successfully at: ${backupPath}`);
  
  // Write backup info to file
  const info = {
    timestamp: new Date().toISOString(),
    backupPath: backupPath,
    type: 'full'
  };
  
  fs.writeFileSync(
    path.join(backupPath, 'backup-info.json'),
    JSON.stringify(info, null, 2)
  );
  
  console.log('📊 Backup information saved');
} else {
  console.log('❌ Backup failed');
  process.exit(1);
}
