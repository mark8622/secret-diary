const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

try {
  console.log('Compiling Electron main and preload scripts...');
  execSync('npx tsc -p electron/tsconfig.json', { stdio: 'inherit' });

  const distDir = path.join(__dirname, '../dist-electron');
  if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(distDir, 'package.json'),
    JSON.stringify({ type: 'commonjs' }, null, 2)
  );
  console.log('Successfully compiled Electron processes and wrote CommonJS manifest.');
} catch (error) {
  console.error('Electron compilation failed:', error);
  process.exit(1);
}
