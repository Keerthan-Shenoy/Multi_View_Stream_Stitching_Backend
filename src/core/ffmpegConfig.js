const path = require('path');
const { normalizeBitrate } = require('../helpers/formatters');
const { getStoragePaths } = require('../helpers/fileSystem');

/**
 * Get common video encoding options
 */
function getVideoEncodingOptions(config) {
  const { bitrateStr, bufsizeStr } = normalizeBitrate(config.bitrate);
  
  return [
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-b:v', bitrateStr,
    '-maxrate', bitrateStr,
    '-bufsize', bufsizeStr,
    '-r', String(config.framerate),
    '-g', String(config.framerate * 2),
    '-sc_threshold', '0',
  ];
}

/**
 * Get HLS output configuration
 */
function getHlsOutputConfig(filterComplex) {
  const paths = getStoragePaths();
  const hlsPath = path.join(paths.output, 'playlist.m3u8');
  const hlsSegmentDuration = process.env.HLS_SEGMENT_DURATION || '4';
  const hlsListSize = process.env.HLS_PLAYLIST_SIZE || '5';
  
  return {
    path: hlsPath,
    options: [
      filterComplex ? '-map' : '-map', 
      filterComplex ? '[outv]' : '0:v',
      '-f', 'hls',
      '-hls_time', String(hlsSegmentDuration),
      '-hls_list_size', String(hlsListSize),
      '-hls_flags', 'delete_segments',
      '-hls_segment_filename', path.join(paths.output, 'segment_%03d.ts'),
    ],
  };
}

/**
 * Get SRT output configuration
 */
function getSrtOutputConfig(filterComplex) {
  const srtPort = process.env.SRT_OUTPUT_PORT || 9000;
  const srtLatency = process.env.SRT_OUTPUT_LATENCY || 200;
  const srtPassphrase = process.env.SRT_OUTPUT_PASSPHRASE || '';
  const srtMaxbw = process.env.SRT_OUTPUT_MAXBW || -1;
  const srtPbkeylen = process.env.SRT_OUTPUT_PBKEYLEN || 16;
  
  const srtUrl = `srt://127.0.0.1:${srtPort}?mode=listener&latency=${srtLatency}&maxbw=${srtMaxbw}&pbkeylen=${srtPbkeylen}${srtPassphrase ? `&passphrase=${srtPassphrase}` : ''}`;
  
  return {
    url: srtUrl,
    options: [
      filterComplex ? '-map' : '-map', 
      filterComplex ? '[outv]' : '0:v',
      '-f', 'mpegts',
    ],
  };
}

/**
 * Check if hardware acceleration is enabled
 */
function getHardwareAccelOptions() {
  if (process.env.ENABLE_HARDWARE_ACCEL === 'true') {
    const hwAccel = process.env.HW_ACCEL_DEVICE || 'auto';
    return ['-hwaccel', hwAccel];
  }
  return [];
}

module.exports = {
  getVideoEncodingOptions,
  getHlsOutputConfig,
  getSrtOutputConfig,
  getHardwareAccelOptions,
};
