const { exec } = require('child_process');
const util = require('util');

const execAsync = util.promisify(exec);

async function installDependencies(targetDir, type) {
  if (type === 'npm') {
    await execAsync('npm install', { cwd: targetDir });
  } else if (type === 'pip') {
    // Use virtual environment if available, otherwise install globally
    try {
      await execAsync('pip install -r requirements.txt', { cwd: targetDir });
    } catch (error) {
      // Ignore pip errors - user can install manually
      throw error;
    }
  }
}

function formatList(items) {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

module.exports = { installDependencies, formatList };
