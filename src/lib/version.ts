export interface RuntimeAppVersion {
  version: string;
  buildId: string;
  builtAt: string;
}

export function getRuntimeAppVersion(): RuntimeAppVersion {
  return {
    version:
      typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0',
    buildId:
      typeof __PWA_BUILD_ID__ !== 'undefined' ? __PWA_BUILD_ID__ : 'dev',
    builtAt:
      typeof __APP_BUILT_AT__ !== 'undefined'
        ? __APP_BUILT_AT__
        : new Date().toISOString(),
  };
}
