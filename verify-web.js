const fs = require('fs');
const path = require('path');
const html = path.join(__dirname, '..', 'www', 'index.html');
const sw = path.join(__dirname, '..', 'www', 'jadwaly-sw.js');
for (const file of [html, sw]) {
  if (!fs.existsSync(file)) throw new Error(`Required web asset missing: ${file}`);
}
const source = fs.readFileSync(html, 'utf8');
if (!source.includes('https://yepvyqctkdgwovjsiely.supabase.co')) {
  throw new Error('The original Supabase project URL was not found.');
}
if (!source.includes("from('student_data')")) {
  throw new Error('The existing student_data integration was not found.');
}
console.log('Web assets verified. Existing Supabase project configuration preserved.');
