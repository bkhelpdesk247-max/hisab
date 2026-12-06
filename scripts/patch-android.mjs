// Runs in CI after `npx cap add android`: adds camera permission so receipt photos can be taken.
import fs from 'node:fs';
const f = 'android/app/src/main/AndroidManifest.xml';
let x = fs.readFileSync(f, 'utf8');
const perms = [
  '<uses-permission android:name="android.permission.CAMERA" />',
  '<uses-feature android:name="android.hardware.camera" android:required="false" />'
];
for (const p of perms) if (!x.includes(p)) x = x.replace('</manifest>', `    ${p}\n</manifest>`);
fs.writeFileSync(f, x);
console.log('Manifest patched');
