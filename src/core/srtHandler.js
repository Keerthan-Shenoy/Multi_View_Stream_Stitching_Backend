/**
 * Build SRT URL with authentication parameters
 */
function buildSrtUrl(stream) {
  let srtUrl = stream.url;
  console.log('URL: ', srtUrl)
  const params = [];

  // Optional parameters
  if (stream.srtParams?.latency) {
    params.push(`latency=${stream.srtParams.latency}`);
  } else {
    // Default latency to 120 if not specified
    params.push(`latency=120`);
  }
  
  if (stream.srtParams?.timeout) {
    params.push(`timeout=${stream.srtParams.timeout}`);
  } else {
    // Default timeout
    params.push(`timeout=-1`);
  }
  
  if (stream.srtParams?.pkt_size) {
    params.push(`pkt_size=${stream.srtParams.pkt_size}`);
  } else {
    // Default packet size
    params.push(`pkt_size=1316`);
  }
  
  if (stream.srtParams?.passphrase) {
    // If passphrase present ensure pbkeylen default if not given
    const pbkeylen = stream.srtParams.pbkeylen || 16;
    params.push(`pbkeylen=${pbkeylen}`);
    params.push(`passphrase=${encodeURIComponent(stream.srtParams.passphrase)}`);
  } else if (stream.srtParams?.pbkeylen) {
    params.push(`pbkeylen=${stream.srtParams.pbkeylen}`);
  }
  
  if (stream.srtParams?.streamid) {
    params.push(`streamid=${encodeURIComponent(stream.srtParams.streamid)}`);
  }

  if (params.length > 0) {
    const separator = srtUrl.includes("?") ? "&" : "?";
    return `${srtUrl}${separator}${params.join("&")}`;
  }

  return srtUrl;
}


/**
 * Get FFmpeg input options for SRT streams
 */
function getSrtInputOptions() {
  return [
    '-fflags', '+genpts',
    '-max_delay', '-1',
    '-timeout', '-1',
    '-protocol_whitelist', 'file,udp,rtp,srt'
  ];
}

/**
 * Build SRT output URL
 */
function buildSrtOutputUrl() {
  const srtPort = process.env.SRT_OUTPUT_PORT || 9000;
  const srtLatency = process.env.SRT_OUTPUT_LATENCY || 200;
  const srtPassphrase = process.env.SRT_OUTPUT_PASSPHRASE || '';
  const srtMaxbw = process.env.SRT_OUTPUT_MAXBW || -1;
  const srtPbkeylen = process.env.SRT_OUTPUT_PBKEYLEN || 16;
  
  return `srt://127.0.0.1:${srtPort}?mode=listener&latency=${srtLatency}&maxbw=${srtMaxbw}&pbkeylen=${srtPbkeylen}${srtPassphrase ? `&passphrase=${srtPassphrase}` : ''}`;
}

module.exports = {
  buildSrtUrl,
  getSrtInputOptions,
  buildSrtOutputUrl,
};
