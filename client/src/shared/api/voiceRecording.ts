export async function prepareBrowserVoice(uri: string): Promise<Blob> {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Could not read the voice recording.');
  const recorded = await response.arrayBuffer();
  if (!recorded.byteLength) throw new Error('The recording is empty. Try again.');

  // Voice messages use a mono WAV so browsers and phones can play the same clip.
  const sampleRate = 16000;
  const context = new OfflineAudioContext(1, sampleRate, sampleRate);
  const audio = await context.decodeAudioData(recorded);
  const frames = audio.length;
  if (!frames || frames * 2 + 44 > 20 * 1024 * 1024) {
    throw new Error('Record a shorter voice message.');
  }
  const wave = new Uint8Array(44 + frames * 2);
  const header = new DataView(wave.buffer);
  const tag = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) wave[offset + i] = value.charCodeAt(i);
  };

  tag(0, 'RIFF');
  header.setUint32(4, wave.length - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, sampleRate, true);
  header.setUint32(28, sampleRate * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  tag(36, 'data');
  header.setUint32(40, frames * 2, true);

  const channels = Array.from({length: audio.numberOfChannels}, (_, channel) => audio.getChannelData(channel));
  for (let frame = 0; frame < frames; frame++) {
    let sample = 0;
    for (const channel of channels) sample += channel[frame];
    sample = Math.max(-1, Math.min(1, sample / channels.length));
    header.setInt16(44 + frame * 2, sample * 32767, true);
  }
  return new Blob([wave], {type: 'audio/wav'});
}
