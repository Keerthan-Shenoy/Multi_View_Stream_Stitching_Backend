const { v4: uuidv4 } = require('uuid');
const { formatTimestamp } = require('../helpers/formatters');

// In-memory storage (replace with database in production)
let streams = [];

/**
 * Get all streams
 */
function getAllStreams() {
  return streams;
}

/**
 * Get stream by ID
 */
function getStreamById(id) {
  return streams.find(s => s.id === id);
}

/**
 * Add new stream
 */
function addStream(streamData) {
  const stream = {
    id: uuidv4(),
    name: streamData.name,
    url: streamData.url,
    position: streamData.position,
    enabled: streamData.enabled !== undefined ? streamData.enabled : true,
    srtParams: streamData.url.startsWith('srt://') ? streamData.srtParams : undefined,
    status: 'idle',
    health: 'unknown',
    stats: {
      bitrate: 0,
      fps: 0,
      resolution: null,
    },
    createdAt: formatTimestamp(),
    updatedAt: formatTimestamp(),
  };
  
  streams.push(stream);
  return stream;
}

/**
 * Update stream
 */
function updateStream(id, updates) {
  const streamIndex = streams.findIndex(s => s.id === id);
  
  if (streamIndex === -1) {
    return null;
  }
  
  streams[streamIndex] = {
    ...streams[streamIndex],
    ...(updates.name && { name: updates.name }),
    ...(updates.url && { url: updates.url }),
    ...(updates.position !== undefined && { position: updates.position }),
    ...(updates.enabled !== undefined && { enabled: updates.enabled }),
    ...(updates.srtParams && { srtParams: updates.srtParams }),
    updatedAt: formatTimestamp(),
  };
  
  return streams[streamIndex];
}

/**
 * Update stream health and stats
 */
function updateStreamHealth(id, health, stats = null) {
  const streamIndex = streams.findIndex(s => s.id === id);
  
  if (streamIndex === -1) {
    return null;
  }
  
  streams[streamIndex].health = health;
  if (stats) {
    streams[streamIndex].stats = { ...streams[streamIndex].stats, ...stats };
  }
  streams[streamIndex].updatedAt = formatTimestamp();
  
  return streams[streamIndex];
}

/**
 * Delete stream
 */
function deleteStream(id) {
  const streamIndex = streams.findIndex(s => s.id === id);
  
  if (streamIndex === -1) {
    return null;
  }
  
  const deletedStream = streams.splice(streamIndex, 1)[0];
  return deletedStream;
}

/**
 * Check if position is taken
 */
function isPositionTaken(position, excludeId = null) {
  return streams.some(s => s.position === position && s.id !== excludeId);
}

/**
 * Get enabled streams
 */
function getEnabledStreams() {
  return streams.filter(s => s.enabled);
}

/**
 * Get stream count
 */
function getStreamCount() {
  return streams.length;
}

/**
 * Get next available position (0-15)
 * Finds the smallest unused position number
 */
function getNextAvailablePosition() {
  const usedPositions = streams.map(s => s.position).sort((a, b) => a - b);
  
  // Find first gap in positions (0-15)
  for (let i = 0; i < 16; i++) {
    if (!usedPositions.includes(i)) {
      return i;
    }
  }
  
  // All positions taken (should not reach here due to maxStreams check)
  return null;
}

module.exports = {
  getAllStreams,
  getStreamById,
  addStream,
  updateStream,
  updateStreamHealth,
  deleteStream,
  isPositionTaken,
  getEnabledStreams,
  getStreamCount,
  getNextAvailablePosition,
};
