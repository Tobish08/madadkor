import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export async function getDeviceValue(key: string) {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('Browser storage is unavailable.');
    return localStorage.getItem(key);
  }
  return AsyncStorage.getItem(key);
}

export async function setDeviceValue(key: string, value: string) {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('Browser storage is unavailable.');
    localStorage.setItem(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

export async function removeDeviceValue(key: string) {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined') throw new Error('Browser storage is unavailable.');
    localStorage.removeItem(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}
