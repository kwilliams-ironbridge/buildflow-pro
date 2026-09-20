// Minimal react-native stand-in so the data layer can run under plain Node.
// Only the pieces utils/localDb.ts actually touches.
export const Platform = { OS: "ios", select: (o) => o.ios ?? o.default };
export default { Platform };
