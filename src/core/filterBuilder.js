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
 * Includes audio visualization (vertical stereo decibel bars on left and right sides) when audio stream is selected
 * Left channel bar is displayed on the left side, right channel bar on the right side
 * The bars are displayed within the individual stream cell, not on the overall output
 * 
 * @param {Array} streams - Array of stream objects
 * @param {Object} config - Configuration object with layout, resolution, etc.
 * @returns {string|null} FFmpeg filter complex string or null for single stream
 */
function generateFilterComplex(streams, config) {
  const { layout, resolution, framerate, audioStreamId, layoutMetadata } = config;
  const { rows, cols, cellWidth, cellHeight, resWidth, resHeight } = getLayoutDimensions(layout, resolution);
  
  const streamCount = streams.length;
  
  // Handle single stream with audio visualization
  if (streamCount === 1) {
    if (audioStreamId && streams[0].id === audioStreamId) {
      const barWidth = 20; // Thin vertical bar
      const barMaxHeight = resHeight - 40; // Leave margin for text
      const barLeftX = 15; // Position left bar from left edge
      const barRightX = resWidth - barWidth - 15; // Position right bar from right edge
      const barY = resHeight - barMaxHeight - 10; // Position so bars are at bottom
      
      const filters = [];
      
      // Split audio into left and right channels
      filters.push(
        `[0:a]channelsplit=channel_layout=stereo[left][right]`
      );
      
      // Create horizontal volume bar for left channel, then rotate to vertical
      filters.push(
        `[left]showvolume=f=1:b=0:w=${barMaxHeight}:h=${barWidth}:dm=1:ds=log[volbar_left_h]`
      );
      
      // Create horizontal volume bar for right channel, then rotate to vertical
      filters.push(
        `[right]showvolume=f=1:b=0:w=${barMaxHeight}:h=${barWidth}:dm=1:ds=log[volbar_right_h]`
      );
      
      // Rotate left bar 90 degrees counter-clockwise
      filters.push(
        `[volbar_left_h]transpose=2[volbar_left]`
      );
      
      // Rotate right bar 90 degrees counter-clockwise
      filters.push(
        `[volbar_right_h]transpose=2[volbar_right]`
      );
      
      // Overlay left bar on the left side
      filters.push(
        `[0:v][volbar_left]overlay=${barLeftX}:${barY}:format=auto[with_left]`
      );
      
      // Overlay right bar on the right side
      filters.push(
        `[with_left][volbar_right]overlay=${barRightX}:${barY}:format=auto[outv]`
      );
      
      return filters.join(';');
    }
    // No filter needed for single stream without audio visualization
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
      
      // Create vertical audio visualization bars for stereo (left and right channels)
      const barWidth = 20; // Thin vertical bar
      const barMaxHeight = innerHeight - 20; // Leave some margin
      const barLeftX = 10; // Position left bar 10px from left edge
      const barRightX = innerWidth - barWidth - 10; // Position right bar 10px from right edge
      const barY = innerHeight - barMaxHeight - 10; // Position so bars are at bottom
      
      // Scale and pad the video
      filters.push(
        `[${i}:v]scale=${innerWidth}:${innerHeight}:force_original_aspect_ratio=decrease,` +
        `pad=${innerWidth}:${innerHeight}:(ow-iw)/2:(oh-ih)/2[v${i}_base]`
      );
      
      // Split audio into left and right channels
      filters.push(
        `[${i}:a]channelsplit=channel_layout=stereo[v${i}_left][v${i}_right]`
      );
      
      // Create horizontal volume bar for left channel, then rotate to vertical
      filters.push(
        `[v${i}_left]showvolume=f=1:b=0:w=${barMaxHeight}:h=${barWidth}:dm=1:ds=log[v${i}_volbar_left_h]`
      );
      
      // Create horizontal volume bar for right channel, then rotate to vertical
      filters.push(
        `[v${i}_right]showvolume=f=1:b=0:w=${barMaxHeight}:h=${barWidth}:dm=1:ds=log[v${i}_volbar_right_h]`
      );
      
      // Rotate left bar 90 degrees counter-clockwise
      filters.push(
        `[v${i}_volbar_left_h]transpose=2[v${i}_volbar_left]`
      );
      
      // Rotate right bar 90 degrees counter-clockwise
      filters.push(
        `[v${i}_volbar_right_h]transpose=2[v${i}_volbar_right]`
      );
      
      // Overlay left bar on the left side of the video
      filters.push(
        `[v${i}_base][v${i}_volbar_left]overlay=${barLeftX}:${barY}[v${i}_with_left]`
      );
      
      // Overlay right bar on the right side
      filters.push(
        `[v${i}_with_left][v${i}_volbar_right]overlay=${barRightX}:${barY}[v${i}_with_vol]`
      );
      
      // Add white border
      filters.push(
        `[v${i}_with_vol]pad=${cellWidth}:${cellHeight}:${borderWidth}:${borderWidth}:white,` +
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
  
  // Check if we need audio visualization
  const needsAudioViz = audioStreamId && getAudioStreamIndex(streams, audioStreamId) >= 0;
  
  // Combine all inputs with xstack
  // Output directly to [outv] since audio visualization is now embedded in individual streams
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
