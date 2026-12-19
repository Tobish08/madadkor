import { Platform } from 'react-native';
import { createVideoPlayer } from 'expo-video';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

export async function videoFrame(uri: string) {
  if (Platform.OS === 'web') return browserFrame(uri);
  const player = createVideoPlayer(null);
  try {
    await player.replaceAsync(uri);
    const [thumbnail] = await player.generateThumbnailsAsync([0.5], { maxWidth: 960, maxHeight: 960 });
    if (!thumbnail) throw new Error('Video frame unavailable.');
    const context = ImageManipulator.manipulate(thumbnail);
    try {
      const frame = await context.renderAsync();
      try {
        return await frame.saveAsync({ format: SaveFormat.JPEG, compress: .7, base64: true });
      } finally {
        frame.release();
      }
    } finally {
      context.release();
      thumbnail.release();
    }
  } finally {
    player.release();
  }
}

async function browserFrame(uri: string) {
  const video = document.createElement('video');
  video.muted = true;
  video.preload = 'auto';
  const waitFor = (event: string) => new Promise<void>((resolve, reject) => {
    const finish = (error?: Error) => {
      clearTimeout(timer);
      video.removeEventListener(event, ready);
      video.removeEventListener('error', failed);
      if (error) reject(error);
      else resolve();
    };
    const ready = () => finish();
    const failed = () => finish(new Error('Video frame unavailable.'));
    const timer = setTimeout(failed, 12000);
    video.addEventListener(event, ready);
    video.addEventListener('error', failed);
  });
  try {
    const loaded = waitFor('loadeddata');
    video.src = uri;
    await loaded;
    if (video.duration > 0.1) {
      const seeked = waitFor('seeked');
      video.currentTime = Math.min(.5, video.duration / 2);
      await seeked;
    }
    const scale = Math.min(1, 960 / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context || !canvas.width || !canvas.height) throw new Error('Video frame unavailable.');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const frameUri = canvas.toDataURL('image/jpeg', .7);
    return { uri: frameUri, base64: frameUri.split(',')[1] };
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}
