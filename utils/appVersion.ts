import Constants from 'expo-constants';

/**
 * The version string shown in the app.
 *
 * It used to be the literal "BuildFlow v1.0.0", typed into two screens, so it
 * still read 1.0.0 while the device was running 1.0.2 (32). A version label
 * that lies is worse than none: it makes it impossible to tell which build a
 * bug report came from.
 */
export function appVersionLabel(): string {
  const version = Constants.expoConfig?.version ?? '';
  const build =
    Constants.expoConfig?.ios?.buildNumber ??
    Constants.expoConfig?.android?.versionCode ??
    '';
  if (!version) return 'BuildFlow';
  return build ? `BuildFlow ${version} (${build})` : `BuildFlow ${version}`;
}
