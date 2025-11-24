const { getLayoutDimensions } = require('./layoutManager');

/**
 * Generate FFmpeg filter complex for grid layout with centered incomplete rows
 * 
 * Supports 1-16 streams with automatic centering:
 * - 1 stream:  1x1 grid
 * - 2 streams: 2x1 grid (side by side)
 * - 3 streams: 2x2 grid with bottom stream centered
 * - 4 streams: 2x2 grid fully filled
 * - 5 streams: 3x2 grid with bottom 2 centered
 * - 6 streams: 3x2 grid fully filled
 * - 7 streams: 3x3 grid with bottom stream centered
 * - 8 streams: 3x3 grid with bottom 2 centered
 * - 9 streams: 3x3 grid fully filled
 * - 10 streams: 4x3 grid with bottom 2 centered
 * - 11 streams: 4x3 grid with bottom 3 centered
 * - 12 streams: 4x3 grid fully filled
 * - 13 streams: 4x4 grid with bottom stream centered
 * - 14 streams: 4x4 grid with bottom 2 centered
 * - 15 streams: 4x4 grid with bottom 3 centered
 * - 16 streams: 4x4 grid fully filled
 * 
 * @param {Array} streams - Array of stream objects
 * @param {Object} config - Configuration object with layout, resolution, etc.
 * @returns {string|null} FFmpeg filter complex string or null for single stream
 */
function generateFilterComplex(streams, config) {
  const { layout, resolution, framerate, audioStreamId, layoutMetadata } = config;
  const { rows, cols, cellWidth, cellHeight } = getLayoutDimensions(layout, resolution);
  
  const streamCount = streams.length;
  
  // If only 1 stream, no need for filter complex
  if (streamCount === 1) {
    return null;
  }
  
  const filters = [];
  
  // Scale, pad, add border, and add text overlay for each stream
  for (let i = 0; i < streamCount; i++) {
    const isAudioSource = audioStreamId && streams[i].id === audioStreamId;
    const streamName = streams[i].name || `Stream ${i + 1}`;
    
    // Escape special characters in stream name for FFmpeg
    const escapedName = streamName.replace(/:/g, '\\:').replace(/'/g, "\\'");
    
    if (isAudioSource) {
      // Add white border to audio source stream
      const borderWidth = 4; // Border width in pixels
      const innerWidth = cellWidth - (borderWidth * 2);
      const innerHeight = cellHeight - (borderWidth * 2);
      
      filters.push(
        `[${i}:v]scale=${innerWidth}:${innerHeight}:force_original_aspect_ratio=decrease,` +
        `pad=${innerWidth}:${innerHeight}:(ow-iw)/2:(oh-ih)/2,` +
        `pad=${cellWidth}:${cellHeight}:${borderWidth}:${borderWidth}:white,` +
        `drawtext=text='${escapedName}':fontcolor=white:fontsize=16:box=1:boxcolor=black@0.5:boxborderw=5:x=10:y=10,` +
        `setsar=1[v${i}]`
      );
    } else {
      // Normal stream without border but with text overlay
      filters.push(
        `[${i}:v]scale=${cellWidth}:${cellHeight}:force_original_aspect_ratio=decrease,` +
        `pad=${cellWidth}:${cellHeight}:(ow-iw)/2:(oh-ih)/2,` +
        `drawtext=text='${escapedName}':fontcolor=white:fontsize=16:box=1:boxcolor=black@0.5:boxborderw=5:x=10:y=10,` +
        `setsar=1[v${i}]`
      );
    }
  }
  
  // Use layout metadata if provided (from frontend), otherwise calculate positions
  let positions = layoutMetadata?.positions;
  
  if (!positions) {
    // Calculate positions with centering for incomplete rows
    // This ensures streams are centered when a row has fewer streams than columns
    positions = [];
    let streamIndex = 0;
    
    for (let row = 0; row < rows; row++) {
      // How many streams in this row?
      const streamsInThisRow = Math.min(cols, streamCount - streamIndex);
      
      // Calculate horizontal offset to center incomplete rows
      // Example: 3 cols, 1 stream in row → offset = (3-1)/2 = 1.0
      //          3 cols, 2 streams in row → offset = (3-2)/2 = 0.5
      const offset = (cols - streamsInThisRow) / 2;
      
      for (let col = 0; col < streamsInThisRow; col++) {
        positions.push({
          streamIndex,
          row,
          col: col + offset, // Fractional column position for centering
          actualCol: col
        });
        streamIndex++;
      }
    }
  }
  
  // Build xstack layout string with centered positions
  const totalInputs = [];
  const layoutPositions = [];
  
  for (let i = 0; i < streamCount; i++) {
    const pos = positions[i];
    totalInputs.push(`[v${i}]`);
    
    // Calculate pixel position with centering
    // The fractional col value (e.g., 0.5 for centering 1 in 2) is multiplied by cellWidth
    const xPos = Math.floor(pos.col * cellWidth);
    const yPos = Math.floor(pos.row * cellHeight);
    layoutPositions.push(`${xPos}_${yPos}`);
  }
  
  // Combine all inputs with xstack
  // fill=black ensures any gaps are filled with black (though with centering, gaps are minimized)
  const xstackFilter = `${totalInputs.join('')}xstack=inputs=${streamCount}:layout=${layoutPositions.join('|')}:fill=black[outv]`;
  filters.push(xstackFilter);
  
  return filters.join(';');
}

/**
 * Get audio stream index from streams array by audioStreamId
 */
function getAudioStreamIndex(streams, audioStreamId) {
  if (!audioStreamId) {
    return -1;
  }
  
  const index = streams.findIndex(stream => stream.id === audioStreamId);
  return index;
}

module.exports = {
  generateFilterComplex,
  getAudioStreamIndex,
};
