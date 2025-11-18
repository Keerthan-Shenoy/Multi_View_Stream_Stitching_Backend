/**
 * Format bytes to human-readable string
 */
function formatBytes(bytes, decimals = 2) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

/**
 * Format duration in seconds to human-readable string
 */
function formatDuration(seconds) {
  if (!seconds || seconds === 0) return '0s';
  
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  const parts = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);
  
  return parts.join(' ');
}

/**
 * Format timestamp to ISO string
 */
function formatTimestamp(date = new Date()) {
  return date.toISOString();
}

/**
 * Parse bitrate string to number (in kbps)
 */
function parseBitrate(bitrateStr) {
  if (!bitrateStr) return 0;
  
  const str = String(bitrateStr).toLowerCase().trim();
  const num = parseFloat(str);
  
  if (str.endsWith('m')) {
    return num * 1000;
  } else if (str.endsWith('k')) {
    return num;
  }
  
  return num;
}

/**
 * Normalize bitrate strings
 */
function normalizeBitrate(bitrate) {
  if (!bitrate) return { bitrateStr: '2000k', bufsizeStr: '4000k' };
  
  const s = String(bitrate).toLowerCase().trim();
  const unit = s.slice(-1);
  
  if (unit === 'k' || unit === 'm') {
    const num = parseFloat(s.slice(0, -1));
    if (isNaN(num)) return { bitrateStr: s, bufsizeStr: `${Math.max(1, Math.floor(num || 2000)) * 2}k` };
    if (unit === 'k') return { bitrateStr: s, bufsizeStr: `${Math.floor(num * 2)}k` };
    return { bitrateStr: s, bufsizeStr: `${Math.floor(num * 1000 * 2)}k` };
  }
  
  const num = parseInt(s, 10);
  if (!isNaN(num)) return { bitrateStr: `${num}k`, bufsizeStr: `${Math.floor(num * 2)}k` };
  
  return { bitrateStr: s, bufsizeStr: `${parseInt(s, 10) * 2 || 4000}k` };
}

module.exports = {
  formatBytes,
  formatDuration,
  formatTimestamp,
  parseBitrate,
  normalizeBitrate,
};
