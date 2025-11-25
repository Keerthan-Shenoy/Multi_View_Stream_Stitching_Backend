const streamService = require('../services/stream.service');
const streamStore = require('../core/streamStore');
const logger = require('../utils/logger');
const { sendSuccess, sendError, sendNotFound } = require('../helpers/responseHelper');
const config = require('../config/app.config');

/**
 * Get all streams
 */
async function getAllStreams(req, res, next) {
  try {
    logger.info('Fetching all streams');
    
    const streams = streamStore.getAllStreams();
    sendSuccess(res, streams);
  } catch (error) {
    logger.error('Error fetching streams:', error);
    next(error);
  }
}

/**
 * Get stream by ID
 */
async function getStreamById(req, res, next) {
  try {
    const { id } = req.params;
    const stream = streamStore.getStreamById(id);
    
    if (!stream) {
      return sendNotFound(res, 'Stream');
    }
    
    sendSuccess(res, stream);
  } catch (error) {
    logger.error('Error fetching stream:', error);
    next(error);
  }
}

/**
 * Add new stream
 */
async function addStream(req, res, next) {
  try {
    let { name, url, position, enabled, srtParams } = req.body;
    
    // Check max streams limit
    if (streamStore.getStreamCount() >= config.streaming.maxStreams) {
      return sendError(res, `Maximum ${config.streaming.maxStreams} streams allowed`, 400);
    }
    
    // Auto-assign position if not provided
    if (position === undefined || position === null) {
      position = streamStore.getNextAvailablePosition();
      if (position === null) {
        return sendError(res, 'No available positions', 400);
      }
      logger.info(`Auto-assigned position ${position} for stream: ${name}`);
    } else {
      // Check if manually specified position is taken
      if (streamStore.isPositionTaken(position)) {
        return sendError(res, `Position ${position} is already occupied`, 400);
      }
    }
    
    const stream = streamStore.addStream({ name, url, position, enabled, srtParams });
    
    logger.info(`Stream added: ${stream.id} - ${name} at position ${position}`);
    
    // Emit Socket.IO event
    const io = req.app.get('io');
    io.to('streams').emit('stream:added', stream);
    
    sendSuccess(res, stream, 'Stream added successfully', 201);
  } catch (error) {
    logger.error('Error adding stream:', error);
    next(error);
  }
}

/**
 * Update stream
 */
async function updateStream(req, res, next) {
  try {
    const { id } = req.params;
    const { name, url, position, enabled, srtParams } = req.body;
    
    const existingStream = streamStore.getStreamById(id);
    if (!existingStream) {
      return sendNotFound(res, 'Stream');
    }
    
    // Check if new position is taken
    if (position !== undefined && streamStore.isPositionTaken(position, id)) {
      return sendError(res, `Position ${position} is already occupied`, 400);
    }
    
    const updatedStream = streamStore.updateStream(id, {
      name,
      url,
      position,
      enabled,
      srtParams,
    });
    
    logger.info(`Stream updated: ${id}`);
    
    // Emit Socket.IO event
    const io = req.app.get('io');
    io.to('streams').emit('stream:updated', updatedStream);
    
    sendSuccess(res, updatedStream, 'Stream updated successfully');
  } catch (error) {
    logger.error('Error updating stream:', error);
    next(error);
  }
}

/**
 * Delete stream
 */
async function deleteStream(req, res, next) {
  try {
    const { id } = req.params;
    
    const deletedStream = streamStore.deleteStream(id);
    
    if (!deletedStream) {
      return sendNotFound(res, 'Stream');
    }
    
    logger.info(`Stream deleted: ${id}`);
    
    // Emit Socket.IO event
    const io = req.app.get('io');
    io.to('streams').emit('stream:deleted', { id });
    
    sendSuccess(res, deletedStream, 'Stream deleted successfully');
  } catch (error) {
    logger.error('Error deleting stream:', error);
    next(error);
  }
}

/**
 * Test stream connectivity
 */
async function testStream(req, res, next) {
  try {
    const { id } = req.params;
    const stream = streamStore.getStreamById(id);
    
    if (!stream) {
      return sendNotFound(res, 'Stream');
    }
    
    logger.info(`Testing stream: ${id}`);
    
    const testResult = await streamService.testStreamConnection(stream.url);
    
    // Update stream health
    streamStore.updateStreamHealth(
      id,
      testResult.success ? 'healthy' : 'unhealthy',
      testResult.stats
    );
    
    sendSuccess(res, testResult);
  } catch (error) {
    logger.error('Error testing stream:', error);
    next(error);
  }
}

/**
 * Get stream statistics
 */
async function getStreamStats(req, res, next) {
  try {
    const { id } = req.params;
    const stream = streamStore.getStreamById(id);
    
    if (!stream) {
      return sendNotFound(res, 'Stream');
    }
    
    const stats = await streamService.getStreamStats(stream.url);
    
    sendSuccess(res, stats);
  } catch (error) {
    logger.error('Error fetching stream stats:', error);
    next(error);
  }
}

module.exports = {
  getAllStreams,
  getStreamById,
  addStream,
  updateStream,
  deleteStream,
  testStream,
  getStreamStats,
};
