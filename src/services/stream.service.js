const ffmpeg = require('fluent-ffmpeg');
const { exec } = require('child_process');
const { promisify } = require('util');
const logger = require('../utils/logger');
const { isSrtStream } = require('../helpers/validators');

const execPromise = promisify(exec);

/**
 * Test stream connection using FFprobe
 */
async function testStreamConnection(streamUrl) {
  try {
    logger.info(`Testing stream connection: ${streamUrl}`);
    
    const isSRT = isSrtStream(streamUrl);
    const srtOptions = isSRT ? '-timeout 5000000 -rw_timeout 5000000' : '';
    
    const command = `ffprobe ${srtOptions} -v error -show_entries format=duration,bit_rate,size -show_entries stream=codec_name,codec_type,width,height,r_frame_rate -of json "${streamUrl}"`;
    
    const { stdout, stderr } = await execPromise(command, {
      timeout: 15000,
    });
    
    if (stderr && !stdout) {
      throw new Error(stderr);
    }
    
    const probeData = JSON.parse(stdout);
    const videoStream = probeData.streams?.find(s => s.codec_type === 'video');
    
    const stats = {
      resolution: videoStream ? `${videoStream.width}x${videoStream.height}` : null,
      codec: videoStream?.codec_name || null,
      fps: videoStream ? eval(videoStream.r_frame_rate) : null,
      bitrate: probeData.format?.bit_rate || 0,
    };
    
    return {
      success: true,
      accessible: true,
      message: 'Stream is accessible',
      stats,
    };
  } catch (error) {
    logger.error(`Error testing stream ${streamUrl}:`, error.message);
    
    return {
      success: false,
      accessible: false,
      message: 'Stream is not accessible',
      error: error.message,
      stats: null,
    };
  }
}

/**
 * Get stream statistics
 */
async function getStreamStats(streamUrl) {
  try {
    const result = await testStreamConnection(streamUrl);
    
    if (!result.success) {
      throw new Error('Unable to fetch stream stats');
    }
    
    return {
      ...result.stats,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    logger.error('Error fetching stream stats:', error);
    throw error;
  }
}

/**
 * Probe stream details using fluent-ffmpeg
 */
function probeStream(streamUrl) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(streamUrl, (err, metadata) => {
      if (err) {
        reject(err);
      } else {
        resolve(metadata);
      }
    });
  });
}

module.exports = {
  testStreamConnection,
  getStreamStats,
  probeStream,
};
