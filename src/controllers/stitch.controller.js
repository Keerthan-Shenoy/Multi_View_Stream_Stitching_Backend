const stitchService = require('../services/stitch.service');
const stitchStore = require('../core/stitchStore');
const streamStore = require('../core/streamStore');
const logger = require('../utils/logger');
const { sendSuccess, sendError } = require('../helpers/responseHelper');
const { getAvailableLayoutsData } = require('../core/layoutManager');
const config = require('../config/app.config');

/**
 * Start stream stitching
 */
async function startStitching(req, res, next) {
  try {
    const state = stitchStore.getStitchState();
    
    if (state.isRunning) {
      return sendError(res, 'Stitching is already running', 400);
    }
    
    const stitchConfig = {
      layout: req.body.layout || state.config.layout,
      resolution: req.body.resolution || state.config.resolution,
      framerate: req.body.framerate || state.config.framerate,
      bitrate: req.body.bitrate || state.config.bitrate,
      outputFormat: req.body.outputFormat || 'hls',
      audioStreamId: req.body.audioStreamId || null,
    };
    
    // Get enabled streams
    const streams = streamStore.getEnabledStreams();
    
    if (streams.length === 0) {
      return sendError(res, 'No enabled streams available', 400);
    }
    
    // Validate audioStreamId if provided
    if (stitchConfig.audioStreamId) {
      const audioStream = streamStore.getStreamById(stitchConfig.audioStreamId);
      if (!audioStream) {
        return sendError(res, 'Invalid audio stream ID', 400);
      }
      if (!audioStream.enabled) {
        return sendError(res, 'Selected audio stream is not enabled', 400);
      }
    }
    
    logger.info('Starting stream stitching with config:', stitchConfig);
    
    // Start stitching process
    const ffmpegProcess = await stitchService.startStitching(streams, stitchConfig);
    
    // Build output URLs
    const srtPort = config.srt.outputPort;
    const outputUrls = {
      hls: (stitchConfig.outputFormat === 'hls' || stitchConfig.outputFormat === 'both')
        ? `http://${req.hostname}:${config.server.port}/output/playlist.m3u8`
        : null,
      srt: (stitchConfig.outputFormat === 'srt' || stitchConfig.outputFormat === 'both')
        ? `srt://${req.hostname}:${srtPort}`
        : null,
    };
    
    // Update stitch state
    const newState = stitchStore.setStitchRunning(
      stitchConfig,
      ffmpegProcess,
      streams.length,
      outputUrls
    );
    
    // Emit Socket.IO event
    const io = req.app.get('io');
    io.to('stitch').emit('stitch:started', {
      config: stitchConfig,
      streamCount: streams.length,
      timestamp: newState.startedAt,
      outputUrls,
    });
    
    sendSuccess(res, {
      config: stitchConfig,
      streamCount: streams.length,
      startedAt: newState.startedAt,
      outputUrls,
    }, 'Stitching started successfully');
  } catch (error) {
    logger.error('Error starting stitching:', error);
    next(error);
  }
}

/**
 * Stop stream stitching
 */
async function stopStitching(req, res, next) {
  try {
    const state = stitchStore.getStitchState();
    
    if (!state.isRunning) {
      return sendError(res, 'Stitching is not running', 400);
    }
    
    logger.info('Stopping stream stitching');
    
    // Stop FFmpeg process
    if (state.process) {
      stitchService.stopStitching(state.process);
    }
    
    const duration = stitchStore.getStitchUptime();
    
    // Update state
    stitchStore.setStitchStopped();
    
    // Emit Socket.IO event
    const io = req.app.get('io');
    io.to('stitch').emit('stitch:stopped', {
      duration,
      timestamp: new Date().toISOString(),
    });
    
    sendSuccess(res, {
      duration: `${duration} seconds`,
    }, 'Stitching stopped successfully');
  } catch (error) {
    logger.error('Error stopping stitching:', error);
    next(error);
  }
}

/**
 * Get stitching status
 */
async function getStitchStatus(req, res, next) {
  try {
    const state = stitchStore.getStitchState();
    
    const status = {
      isRunning: state.isRunning,
      config: state.config,
      startedAt: state.startedAt,
      streamCount: state.streamCount,
      uptime: stitchStore.getStitchUptime(),
      outputUrls: state.isRunning ? state.outputUrls : { hls: null, srt: null },
    };
    
    sendSuccess(res, status);
  } catch (error) {
    logger.error('Error fetching stitch status:', error);
    next(error);
  }
}

/**
 * Update stitching configuration
 */
async function updateStitchConfig(req, res, next) {
  try {
    const state = stitchStore.getStitchState();
    
    if (state.isRunning) {
      return sendError(res, 'Cannot update config while stitching is running. Please stop first.', 400);
    }
    
    const { layout, resolution, framerate, bitrate, outputFormat, audioStreamId } = req.body;
    
    const updatedConfig = stitchStore.updateStitchConfig({
      layout,
      resolution,
      framerate,
      bitrate,
      outputFormat,
      audioStreamId,
    });
    
    logger.info('Stitch configuration updated:', updatedConfig);
    
    sendSuccess(res, updatedConfig, 'Configuration updated successfully');
  } catch (error) {
    logger.error('Error updating stitch config:', error);
    next(error);
  }
}

/**
 * Get available layouts
 */
async function getAvailableLayouts(req, res, next) {
  try {
    const layouts = getAvailableLayoutsData();
    sendSuccess(res, layouts);
  } catch (error) {
    logger.error('Error fetching layouts:', error);
    next(error);
  }
}

/**
 * Take snapshot of current stitched output
 */
async function takeSnapshot(req, res, next) {
  try {
    const state = stitchStore.getStitchState();
    
    if (!state.isRunning) {
      return sendError(res, 'Stitching is not running', 400);
    }
    
    logger.info('Taking snapshot of stitched output');
    
    const snapshotPath = await stitchService.takeSnapshot();
    
    sendSuccess(res, {
      path: snapshotPath,
      url: `/output/${snapshotPath.split('/').pop()}`,
      timestamp: new Date().toISOString(),
    }, 'Snapshot captured successfully');
  } catch (error) {
    logger.error('Error taking snapshot:', error);
    next(error);
  }
}

module.exports = {
  startStitching,
  stopStitching,
  getStitchStatus,
  updateStitchConfig,
  getAvailableLayouts,
  takeSnapshot,
};
