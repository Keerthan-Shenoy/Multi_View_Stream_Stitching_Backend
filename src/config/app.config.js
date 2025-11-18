/**
 * Application configuration
 */
module.exports = {
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    env: process.env.NODE_ENV || 'development',
  },
  
  // RTMP configuration
  rtmp: {
    port: parseInt(process.env.RTMP_PORT) || 1935,
    httpPort: 8000,
    chunkSize: 60000,
    gopCache: true,
    ping: 30,
    pingTimeout: 60,
  },
  
  // Streaming defaults
  streaming: {
    maxStreams: parseInt(process.env.MAX_STREAMS) || 16,
    defaultLayout: process.env.DEFAULT_LAYOUT || '4x4',
    defaultResolution: process.env.DEFAULT_RESOLUTION || '1920x1080',
    defaultFramerate: parseInt(process.env.DEFAULT_FRAMERATE) || 30,
    defaultBitrate: process.env.DEFAULT_BITRATE || '4000k',
  },
  
  // FFmpeg configuration
  ffmpeg: {
    path: process.env.FFMPEG_PATH || 'ffmpeg',
    enableHardwareAccel: process.env.ENABLE_HARDWARE_ACCEL === 'true',
    hwAccelDevice: process.env.HW_ACCEL_DEVICE || 'auto',
  },
  
  // HLS configuration
  hls: {
    segmentDuration: parseInt(process.env.HLS_SEGMENT_DURATION) || 4,
    playlistSize: parseInt(process.env.HLS_PLAYLIST_SIZE) || 5,
  },
  
  // SRT configuration
  srt: {
    outputPort: parseInt(process.env.SRT_OUTPUT_PORT) || 9000,
    outputLatency: parseInt(process.env.SRT_OUTPUT_LATENCY) || 200,
    outputPassphrase: process.env.SRT_OUTPUT_PASSPHRASE || '',
    outputMaxbw: parseInt(process.env.SRT_OUTPUT_MAXBW) || -1,
    outputPbkeylen: parseInt(process.env.SRT_OUTPUT_PBKEYLEN) || 16,
  },
  
  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
  },
};
