const { execSync } = require('child_process');

execSync('npx vite build', {
  stdio: 'inherit',
  env: {
    ...process.env,
    NOOK_ELECTRON: '1',
  },
});
