// Learn more: https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Expo SDK 54 enables package "exports" resolution by default. @supabase/auth-js
// ships a CommonJS build whose internal `require("./AuthAdminApi")` isn't listed
// in its `exports` map, so Metro can't resolve it. Falling back to classic
// node resolution fixes the Supabase SDK without affecting the rest of the app.
config.resolver.unstable_enablePackageExports = false;

module.exports = config;
