export interface AppVersionInfo {
  version: string;
  buildId: string;
  fullVersion: string;
  builtAt: string;
}

export function getAppVersionInfo(): AppVersionInfo;
