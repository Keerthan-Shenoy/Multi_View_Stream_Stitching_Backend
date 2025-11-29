const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const logger = require('../utils/logger');
const { ensureDirectoryExists, getStoragePaths } = require('../helpers/fileSystem');
const { generateFilterComplex, getAudioStreamIndex } = require('../core/filterBuilder');
const { buildSrtUrl, getSrtInputOptions } = require('../core/srtHandler');
const { getLayoutDimensions } = require('../core/layoutManager');
const { 
  getVideoEncodingOptions, 
  getHlsOutputConfig, 
  getSrtOutputConfig,
  getHardwareAccelOptions 
} = require('../core/ffmpegConfig');
const { isSrtStream } = require('../helpers/validators');
const config = require('../config/app.config');
const { spawn } = require('child_process');

// Set FFmpeg path
if (config.ffmpeg.path) {
  ffmpeg.setFfmpegPath(config.ffmpeg.path);
}

/**
 * Start stream stitching with multiple output formats
 */
async function startStitching(streams, stitchConfig) {
  try {
    if (!Array.isArray(streams) || streams.length === 0) {
      throw new Error('No input streams provided to startStitching');
    }
    
    logger.info(`Starting stitching with ${streams.length} streams`);
    
    // Ensure output directory exists
    const paths = getStoragePaths();
    ensureDirectoryExists(paths.output);
    
    // Get max streams for layout
    const { rows, cols } = getLayoutDimensions(stitchConfig.layout, stitchConfig.resolution);
    const maxStreams = rows * cols;
    const usedStreams = streams.slice(0, maxStreams);
    
    // Build FFmpeg arguments array
    const args = [];
    
    // Add hardware acceleration if enabled
    const hwAccelOptions = getHardwareAccelOptions();
    if (hwAccelOptions.length > 0) {
      args.push(...hwAccelOptions);
      logger.info(`Hardware acceleration enabled`);
    }
    
    // Add input streams with their options
    usedStreams.forEach((stream, idx) => {
      const isSRT = isSrtStream(stream.url);
      const streamUrl = isSRT ? buildSrtUrl(stream) : stream.url;
      
      logger.debug(`Adding input #${idx}: ${streamUrl} (srt=${isSRT})`);
      
      if (isSRT) {
        const srtOptions = getSrtInputOptions();
        args.push(...srtOptions);
      }
      
      args.push('-i', streamUrl);
    });
    
    // Generate filter complex
    const filterComplex = generateFilterComplex(usedStreams, stitchConfig);
    
    if (filterComplex) {
      logger.debug('FilterComplex:', filterComplex);
      args.push('-filter_complex', filterComplex);
    }
    
    // Get audio stream index for mapping
    const audioStreamIndex = getAudioStreamIndex(usedStreams, stitchConfig.audioStreamId);
    
    if (audioStreamIndex >= 0) {
      logger.info(`Using audio from stream index ${audioStreamIndex} (ID: ${stitchConfig.audioStreamId})`);
    } else {
      logger.info('No audio selected - output will have no audio track');
    }
    
    // Get video encoding options
    const videoOptions = getVideoEncodingOptions(stitchConfig);
    const outputFormat = stitchConfig.outputFormat || 'hls';
    
    // Configure HLS output
    if (outputFormat === 'hls') {
      const hlsConfig = getHlsOutputConfig(filterComplex);
      
      // Map video output for HLS
      if (filterComplex) {
        args.push('-map', '[outv]');
      } else {
        args.push('-map', '0:v');
      }
      
      // Map audio for HLS
      if (audioStreamIndex >= 0) {
        args.push('-map', `${audioStreamIndex}:a`);
        args.push('-c:a', 'aac');
        args.push('-b:a', '128k');
        args.push('-ar', '44100');
      } else {
        args.push('-an');
      }
      
      // Don't use the map options from hlsConfig as we already added them
      const hlsOptions = hlsConfig.options.filter(opt => opt !== '-map' && opt !== '[outv]' && opt !== '0:v');
      
      args.push(...hlsOptions);
      args.push(...videoOptions);
      args.push(hlsConfig.path);
      
      logger.info(`HLS output: ${hlsConfig.path}`);
    }
    
    // Configure SRT output
    if (outputFormat === 'srt') {
      const srtConfig = getSrtOutputConfig(filterComplex);
      
      // Map video output for SRT
      if (filterComplex) {
        args.push('-map', '[outv]');
      } else {
        args.push('-map', '0:v');
      }
      
      // Map audio for SRT
      if (audioStreamIndex >= 0) {
        args.push('-map', `${audioStreamIndex}:a`);
        args.push('-c:a', 'aac');
        args.push('-b:a', '128k');
        args.push('-ar', '44100');
      } else {
        args.push('-an');
      }
      
      // Don't use the map options from srtConfig as we already added them
      const srtOptions = srtConfig.options.filter(opt => opt !== '-map' && opt !== '[outv]' && opt !== '0:v');
      
      args.push(...srtOptions);
      args.push(...videoOptions);
      args.push(srtConfig.url);
      
      logger.info(`SRT output: ${srtConfig.url}`);
    }
    
    // Log the full command
    logger.info('Full FFmpeg command:', `ffmpeg ${args.join(' ')}`);
    
    // Spawn FFmpeg process
    const ffmpegPath = config.ffmpeg.path || 'ffmpeg';
    const ffmpegProcess = spawn(ffmpegPath, args);
    
    // Handle stdout
    ffmpegProcess.stdout.on('data', (data) => {
      logger.debug(`FFmpeg stdout: ${data}`);
    });
    
    // Handle stderr (FFmpeg outputs progress here)
    ffmpegProcess.stderr.on('data', (data) => {
      const output = data.toString();
      logger.debug(`FFmpeg stderr: ${output}`);
      
      // Parse progress info if needed
      if (output.includes('frame=')) {
        logger.debug('Progress update:', output.trim());
      }
    });
    
    // Handle errors
    ffmpegProcess.on('error', (error) => {
      logger.error('FFmpeg process error:', error.message);
    });
    
    // Handle exit
    ffmpegProcess.on('exit', (code, signal) => {
      if (code === 0) {
        logger.info('FFmpeg process ended successfully');
      } else {
        logger.error(`FFmpeg process exited with code ${code}, signal ${signal}`);
      }
    });
    
    logger.info('Stitching started successfully');
    
    return ffmpegProcess;
    
  } catch (error) {
    logger.error('Error starting stitching:', error && error.message ? error.message : error);
    throw error;
  }
}

/**
 * Stop stream stitching
 */
function stopStitching(ffmpegProcess) {
  try {
    if (ffmpegProcess) {
      if (ffmpegProcess.ffmpegProc && ffmpegProcess.ffmpegProc.stdin) {
        try {
          ffmpegProcess.kill('SIGTERM');
        } catch (e) {
          ffmpegProcess.ffmpegProc.stdin.end();
        }
      } else {
        try {
          ffmpegProcess.kill && ffmpegProcess.kill('SIGTERM');
        } catch (e) {
          logger.warn('Unable to gracefully kill ffmpeg process:', e);
        }
      }
      logger.info('FFmpeg process termination requested');
    }
  } catch (error) {
    logger.error('Error stopping stitching:', error);
    throw error;
  }
}

/**
 * Take snapshot of current output
 */
async function takeSnapshot() {
  try {
    const paths = getStoragePaths();
    const timestamp = Date.now();
    const snapshotPath = path.join(paths.output, `snapshot_${timestamp}.jpg`);
    const playlistPath = path.join(paths.output, 'playlist.m3u8');
    
    return new Promise((resolve, reject) => {
      ffmpeg(playlistPath)
        .screenshots({
          timestamps: ['00:00:00'],
          filename: `snapshot_${timestamp}.jpg`,
          folder: paths.output,
          size: config.streaming.defaultResolution,
        })
        .on('end', () => {
          logger.info(`Snapshot saved: ${snapshotPath}`);
          resolve(snapshotPath);
        })
        .on('error', (err) => {
          logger.error('Error taking snapshot:', err && err.message ? err.message : err);
          reject(err);
        });
    });
  } catch (error) {
    logger.error('Error in takeSnapshot:', error && error.message ? error.message : error);
    throw error;
  }
}

module.exports = {
  startStitching,
  stopStitching,
  takeSnapshot,
};
