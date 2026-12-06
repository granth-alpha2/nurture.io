import fs from 'node:fs';

const paths = [
  'C:\\Users\\granthchauchan\\AppData\\Local\\Android',
  'C:\\Program Files\\Android',
  'C:\\Android',
];

for (const p of paths) {
  try {
    if (fs.existsSync(p)) {
      console.log('Path exists:', p, fs.readdirSync(p));
    } else {
      console.log('Path does not exist:', p);
    }
  } catch (e) {
    console.log('Error checking', p, e.message);
  }
}
