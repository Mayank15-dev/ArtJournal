module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Required by react-native-reanimated (a peer of @shopify/react-native-skia).
    // Must be the LAST plugin.
    plugins: ['react-native-reanimated/plugin'],
  };
};
