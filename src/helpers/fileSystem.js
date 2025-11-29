const path = require('path');
const fs = require('fs');

/**
 * Ensure directory exists
 */
function ensureDirectoryExists(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Get storage paths
 */
function getStoragePaths() {
  const baseDir = path.join(__dirname, '../../storage');
  
  return {
    base: baseDir,
    output: path.join(baseDir, 'output'),
    logs: path.join(baseDir, 'logs'),
    media: path.join(baseDir, 'media'),
    snapshots: path.join(baseDir, 'snapshots'),
  };
}

/**
 * Initialize storage directories
 */
function initializeStorage() {
  const paths = getStoragePaths();
  
  Object.values(paths).forEach(dirPath => {
    ensureDirectoryExists(dirPath);
  });
  
  return paths;
}

module.exports = {
  ensureDirectoryExists,
  getStoragePaths,
  initializeStorage,
};
