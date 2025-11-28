const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

async function initGit(targetDir) {
  await execAsync('git init', { cwd: targetDir });
  // Set default branch to main
  await execAsync('git checkout -b main', { cwd: targetDir });
}

async function createInitialCommit(targetDir) {
  await execAsync('git add .', { cwd: targetDir });
  await execAsync(
    'git commit -m "Initial commit: VeloFlow service scaffolded with create-veloflow-service"',
    { cwd: targetDir }
  );
}

module.exports = { initGit, createInitialCommit };
