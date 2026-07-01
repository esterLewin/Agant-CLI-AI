const { exec } = require('child_process');

function runCmd(cmd) {
  return new Promise((resolve, reject) => {
    exec(cmd, { windowsHide: true }, (err, stdout, stderr) => {
      if (err) return reject(stderr || err.message);
      resolve(stdout || 'OK');
    });
  });
}

async function runTool(name) {
  // tool implementations for Windows. If running on other OSes,
  // the commands may need to be adapted.
  try {
    if (name === 'calculator') {
      // Windows calc
      await runCmd('cmd /c start "" calc');
      return { success: true, message: 'Calculator opened' };
    }
    if (name === 'browser') {
      // open default browser to google
      await runCmd('cmd /c start "" "https://www.google.com"');
      return { success: true, message: 'Browser opened' };
    }
    if (name === 'clock') {
      // Windows URI for Alarms & Clock app
      await runCmd('cmd /c start "" ms-clock:');
      return { success: true, message: 'Clock opened' };
    }
    throw new Error('Unknown tool');
  } catch (err) {
    return { success: false, message: String(err) };
  }
}

module.exports = { runTool };
