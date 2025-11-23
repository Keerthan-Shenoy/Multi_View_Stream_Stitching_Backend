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
    position: Joi.number().required().min(0).max(15),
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
    layout: Joi.string().valid('1x1', '2x2', '3x3', '4x4').default('4x4'),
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
