/**
 * Calculate layout dimensions based on grid type
 */
function getLayoutDimensions(layout, resolution) {
  const [resWidth, resHeight] = resolution.split('x').map(Number);
  
  // Parse dynamic layouts like "2x2", "3x2", "4x3", etc.
  const match = layout.match(/^(\d+)x(\d+)$/);
  
  if (match) {
    const cols = parseInt(match[1], 10);
    const rows = parseInt(match[2], 10);
    const cellWidth = Math.floor(resWidth / cols);
    const cellHeight = Math.floor(resHeight / rows);
    
    return { rows, cols, cellWidth, cellHeight, resWidth, resHeight };
  }
  
  // Fallback to predefined layouts
  const layouts = {
    '1x1': { rows: 1, cols: 1 },
    '2x2': { rows: 2, cols: 2 },
    '3x3': { rows: 3, cols: 3 },
    '4x4': { rows: 4, cols: 4 },
  };
  
  const { rows, cols } = layouts[layout] || layouts['4x4'];
  
  const cellWidth = Math.floor(resWidth / cols);
  const cellHeight = Math.floor(resHeight / rows);
  
  return { rows, cols, cellWidth, cellHeight, resWidth, resHeight };
}

/**
 * Get available layouts data
 */
function getAvailableLayoutsData() {
  return [
    {
      id: '1x1',
      name: 'Single View',
      rows: 1,
      columns: 1,
      maxStreams: 1,
      description: 'Single stream display',
    },
    {
      id: '2x2',
      name: '2x2 Grid',
      rows: 2,
      columns: 2,
      maxStreams: 4,
      description: '4 streams in a 2x2 grid',
    },
    {
      id: '3x3',
      name: '3x3 Grid',
      rows: 3,
      columns: 3,
      maxStreams: 9,
      description: '9 streams in a 3x3 grid',
    },
    {
      id: '4x4',
      name: '4x4 Grid',
      rows: 4,
      columns: 4,
      maxStreams: 16,
      description: '16 streams in a 4x4 grid',
    },
  ];
}

/**
 * Get max streams for layout
 */
function getMaxStreamsForLayout(layout) {
  const { rows, cols } = getLayoutDimensions(layout, '1920x1080');
  return rows * cols;
}

module.exports = {
  getLayoutDimensions,
  getAvailableLayoutsData,
  getMaxStreamsForLayout,
};
