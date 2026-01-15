const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.transformer = {
  ...config.transformer,
  babelTransformerPath: require.resolve('react-native-svg-transformer'),
};

config.resolver = {
  ...config.resolver,
  assetExts: config.resolver.assetExts.filter((ext) => ext !== 'svg'),
  sourceExts: [...config.resolver.sourceExts, 'svg'],
  // Always redirect Google Sign-In to our smart stub that handles both cases
  resolveRequest: (context, moduleName, platform) => {
    if (moduleName === '@novastera-oss/rn-google-signin') {
      return {
        filePath: require.resolve('./src/stubs/google-signin-stub.js'),
        type: 'sourceFile',
      };
    }
    return context.resolveRequest(context, moduleName, platform);
  },
};

module.exports = config;
