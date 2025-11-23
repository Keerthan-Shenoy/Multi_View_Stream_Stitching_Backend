const { formatTimestamp } = require('../helpers/formatters');
const config = require('../config/app.config');

// Stitch state
let stitchState = {
  isRunning: false,
  config: {
    layout: config.streaming.defaultLayout,
    resolution: config.streaming.defaultResolution,
    framerate: config.streaming.defaultFramerate,
    bitrate: config.streaming.defaultBitrate,
    outputFormat: 'hls',
    audioStreamId: null,
  },
  startedAt: null,
  process: null,
  streamCount: 0,
  outputUrls: {
    hls: null,
    srt: null,
  },
};

/**
 * Get stitch state
 */
function getStitchState() {
  return stitchState;
}

/**
 * Set stitch running
 */
function setStitchRunning(config, process, streamCount, outputUrls) {
  stitchState = {
    isRunning: true,
    config,
    startedAt: formatTimestamp(),
    process,
    streamCount,
    outputUrls,
  };
  
  return stitchState;
}

/**
 * Set stitch stopped
 */
function setStitchStopped() {
  const previousConfig = stitchState.config;
  
  stitchState = {
    isRunning: false,
    config: previousConfig,
    startedAt: null,
    process: null,
    streamCount: 0,
    outputUrls: {
      hls: null,
      srt: null,
    },
  };
  
  return stitchState;
}

/**
 * Update stitch config
 */
function updateStitchConfig(newConfig) {
  stitchState.config = {
    ...stitchState.config,
    ...newConfig,
  };
  
  return stitchState.config;
}

/**
 * Get uptime in seconds
 */
function getStitchUptime() {
  if (!stitchState.startedAt) return 0;
  return Math.floor((new Date() - new Date(stitchState.startedAt)) / 1000);
}

module.exports = {
  getStitchState,
  setStitchRunning,
  setStitchStopped,
  updateStitchConfig,
  getStitchUptime,
};
