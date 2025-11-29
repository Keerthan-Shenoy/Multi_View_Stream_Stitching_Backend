/**
 * Validate stream URL format
 */
function isValidStreamUrl(url) {
  if (!url || typeof url !== 'string') return false;
  
  const validProtocols = ['rtmp://', 'rtsp://', 'http://', 'https://', 'srt://', 'file://'];
  return validProtocols.some(protocol => url.startsWith(protocol));
}

/**
 * Check if URL is SRT stream
 */
function isSrtStream(url) {
  return url && typeof url === 'string' && url.startsWith('srt://');
}

/**
 * Check if URL is RTMP stream
 */
function isRtmpStream(url) {
  return url && typeof url === 'string' && url.startsWith('rtmp://');
}

/**
 * Check if URL is HTTP/HTTPS stream
 */
function isHttpStream(url) {
  return url && typeof url === 'string' && (url.startsWith('http://') || url.startsWith('https://'));
}

/**
 * Validate position is within grid
 */
function isValidPosition(position, maxPosition = 15) {
  return typeof position === 'number' && position >= 0 && position <= maxPosition;
}

/**
 * Validate layout type
 */
function isValidLayout(layout) {
  const validLayouts = ['1x1', '2x2', '3x3', '4x4'];
  return validLayouts.includes(layout);
}

/**
 * Validate resolution format
 */
function isValidResolution(resolution) {
  if (!resolution || typeof resolution !== 'string') return false;
  
  const pattern = /^\d+x\d+$/;
  return pattern.test(resolution);
}

/**
 * Validate framerate
 */
function isValidFramerate(framerate) {
  return typeof framerate === 'number' && framerate >= 15 && framerate <= 60;
}

module.exports = {
  isValidStreamUrl,
  isSrtStream,
  isRtmpStream,
  isHttpStream,
  isValidPosition,
  isValidLayout,
  isValidResolution,
  isValidFramerate,
};
