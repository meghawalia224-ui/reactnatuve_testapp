const { execFileSync } = require('node:child_process');
const { existsSync } = require('node:fs');

const platform =
  process.argv[2] || (process.platform === 'darwin' ? 'ios' : 'android');
if (
  !['ios', 'android'].includes(platform) ||
  (platform === 'ios' && process.platform !== 'darwin')
) {
  console.error(
    'Use npm run demo -- android or npm run demo -- ios (macOS only).',
  );
  process.exit(1);
}

function npm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: 'inherit',
  });
}

if (!existsSync('node_modules/react-native/cli.js')) {
  npm('ci');
}

if (platform === 'ios') {
  // Prefer the Homebrew CLI over the older CocoaPods desktop launcher.
  const pod =
    [
      '/opt/homebrew/opt/cocoapods/bin/pod',
      '/usr/local/opt/cocoapods/bin/pod',
    ].find(path => existsSync(path)) || 'pod';
  execFileSync(pod, ['install', '--deployment'], {
    cwd: 'ios',
    stdio: 'inherit',
  });
}

npm('run', platform, '--', ...process.argv.slice(3));
