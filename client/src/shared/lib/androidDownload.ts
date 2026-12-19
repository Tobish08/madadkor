import { Linking, Platform } from 'react-native';

const apkPath = '/downloads/madadkor.apk';

export function downloadAndroid() {
  if (Platform.OS === 'web') {
    window.location.assign(apkPath);
    return Promise.resolve();
  }

  return Linking.openURL('https://madadkor.netlify.app' + apkPath);
}
