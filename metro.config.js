const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Original lesson captions are bundled assets, alongside their MP4 and poster.
if (!config.resolver.assetExts.includes("vtt"))
  config.resolver.assetExts.push("vtt");
module.exports = config;
