import * as ImagePicker from 'expo-image-picker';

/** Let the user pick a square photo. Returns a small data URI, or null if cancelled. The photo never leaves the device. */
export async function pickPhoto(): Promise<string | null> {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.4,
    base64: true,
  });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  if (a.base64) return `data:image/jpeg;base64,${a.base64}`;
  return a.uri?.startsWith('data:image/') ? a.uri : null;
}
