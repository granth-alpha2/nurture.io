import fs from 'node:fs';
import os from 'node:os';

const username = os.userInfo().username;
const candidates = [
  `C:\\Users\\${username}\\AppData\\Local\\Android\\Sdk`,
  'C:\\Android\\sdk',
  'C:\\Program Files (x86)\\Android\\android-sdk',
  process.env.ANDROID_HOME,
  process.env.ANDROID_SDK_ROOT,
].filter(Boolean);

let found = null;
for (const p of candidates) {
  try {
    if (fs.existsSync(p)) {
      found = p;
      console.log('FOUND SDK:', p);
      break;
    }
  } catch {}
}

if (!found) {
  console.log('NO_SDK_FOUND');
}
