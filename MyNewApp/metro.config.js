// @see https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);
const upstreamResolveRequest = config.resolver.resolveRequest;

/** Metro occasionally fails to resolve react-native-maps submodules (e.g. ./MapLocalTile) on Windows. */
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (
    moduleName === './MapLocalTile' &&
    context.originModulePath &&
    context.originModulePath.replace(/\\/g, '/').includes('react-native-maps/lib/index.js')
  ) {
    return {
      filePath: path.resolve(__dirname, 'node_modules/react-native-maps/lib/MapLocalTile.js'),
      type: 'sourceFile',
    };
  }
  if (upstreamResolveRequest) {
    return upstreamResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
