module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // react-native-worklets/plugin must be listed last (it replaces the
      // legacy react-native-reanimated/plugin in Reanimated 4).
      'react-native-worklets/plugin',
    ],
  };
};
