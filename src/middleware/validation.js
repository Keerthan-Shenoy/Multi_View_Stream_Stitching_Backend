const Joi = require('joi');

/**
 * Validate stream input
 */
exports.validateStream = (req, res, next) => {
  const schema = Joi.object({
    name: Joi.string().required().min(1).max(100),
    url: Joi.string().required().uri({
      scheme: ['rtmp', 'rtsp', 'http', 'https', 'file', 'srt'],
    }),
    position: Joi.number().optional().min(0).max(15), // Optional - auto-assigned if not provided
    enabled: Joi.boolean().default(true),
    // SRT-specific parameters
    srtParams: Joi.object({
      passphrase: Joi.string().allow('').optional(),
      streamid: Joi.string().allow('').optional(),
      latency: Joi.number().min(20).max(8000).optional().default(120),
      pbkeylen: Joi.number().valid(0, 16, 24, 32).optional().default(0),
      mode: Joi.string().valid('caller', 'listener', 'rendezvous').optional().default('caller'),
    }).optional(),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    console.log('Validation error:', error);
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message,
      })),
    });
  }

  req.body = value;
  next();
};

/**
 * Validate stitch configuration
 */
exports.validateStitchConfig = (req, res, next) => {
  const schema = Joi.object({
    layout: Joi.string()
      .pattern(/^\d+x\d+$/)
      .default('4x4')
      .description('Grid layout in format like 1x1, 2x1, 2x2, 3x2, 3x3, 4x3, 4x4'),
    layoutMetadata: Joi.object({
      cols: Joi.number().integer().min(1).max(4),
      rows: Joi.number().integer().min(1).max(4),
      streamCount: Joi.number().integer().min(0).max(16),
      positions: Joi.array().items(
        Joi.object({
          streamIndex: Joi.number().integer().min(0),
          row: Joi.number().integer().min(0),
          col: Joi.number().min(0), // Can be fractional for centering
          actualCol: Joi.number().integer().min(0),
          isCentered: Joi.boolean().optional()
        })
      )
    }).optional().description('Layout metadata for centered positioning'),
    resolution: Joi.string().pattern(/^\d+x\d+$/).default('1920x1080'),
    framerate: Joi.number().min(15).max(60).default(30),
    bitrate: Joi.string().pattern(/^\d+[kKmM]?$/).default('4000k'),
    outputFormat: Joi.string().valid('hls', 'srt', 'both').default('hls'),
    audioStreamId: Joi.string().allow(null, '').optional().default(null),
  });

  const { error, value } = schema.validate(req.body);

  if (error) {
    return res.status(400).json({
      success: false,
      error: 'Validation Error',
      details: error.details.map(d => ({
        field: d.path.join('.'),
        message: d.message,
      })),
    });
  }

  req.body = value;
  next();
};
