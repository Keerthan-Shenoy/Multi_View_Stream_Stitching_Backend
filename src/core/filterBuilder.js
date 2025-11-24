const { getLayoutDimensions } = require('./layoutManager');

/**
 * Generate FFmpeg filter complex for grid layout
 */
function generateFilterComplex(streams, config) {
  const { layout, resolution, framerate, audioStreamId } = config;
  const { rows, cols, cellWidth, cellHeight } = getLayoutDimensions(layout, resolution);
  
  const streamCount = Math.min(streams.length, rows * cols);
  
  // If only 1 stream, no need for filter complex
  if (streamCount === 1) {
    return null;
  }
  
  const maxCells = rows * cols;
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
  
  const totalInputs = [];
  const layoutPositions = [];
  
  // Create layout positions and add black frames for empty cells
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const index = row * cols + col;
      if (index < streamCount) {
        totalInputs.push(`[v${index}]`);
      } else {
        const blackLabel = `black${index}`;
        filters.push(`color=size=${cellWidth}x${cellHeight}:rate=${framerate}:color=black[${blackLabel}]`);
        totalInputs.push(`[${blackLabel}]`);
      }
      layoutPositions.push(`${col * cellWidth}_${row * cellHeight}`);
    }
  }
  
  // Combine all inputs with xstack
  const xstackFilter = `${totalInputs.join('')}xstack=inputs=${maxCells}:layout=${layoutPositions.join('|')}:fill=black[outv]`;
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
