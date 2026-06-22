import {
  drawAsImage,
  ImageFormat,
  type SkImage,
  type SkTypefaceFontProvider,
} from '@shopify/react-native-skia';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { WallpaperArt, type WallpaperSpec } from '@/components/WallpaperArt';
import { useApi } from './useApi';

// Full-res portrait wallpaper (~9:19.5). Proportional fonts keep it crisp.
const EXPORT_W = 1080;
const EXPORT_H = Math.round((EXPORT_W * 19.5) / 9);

type Busy = null | 'save' | 'share' | 'upload';

/** Render the wallpaper to a PNG file in the cache dir; returns the file URI. */
async function renderPng(
  spec: WallpaperSpec,
  provider: SkTypefaceFontProvider | null,
  bgImage: SkImage | null,
): Promise<string> {
  const image = await drawAsImage(
    <WallpaperArt
      spec={spec}
      width={EXPORT_W}
      height={EXPORT_H}
      fontProvider={provider}
      image={bgImage}
    />,
    { width: EXPORT_W, height: EXPORT_H },
  );
  const base64 = image.encodeToBase64(ImageFormat.PNG, 100);
  const uri = `${FileSystem.cacheDirectory}wallpaper-${Date.now()}.png`;
  await FileSystem.writeAsStringAsync(uri, base64, {
    encoding: FileSystem.EncodingType.Base64,
  });
  return uri;
}

export function useWallpaper(
  entryId: string,
  spec: WallpaperSpec,
  provider: SkTypefaceFontProvider | null,
  bgImage: SkImage | null,
) {
  const api = useApi();
  const [busy, setBusy] = useState<Busy>(null);

  const saveToPhotos = useCallback(async () => {
    setBusy('save');
    try {
      const { granted } = await MediaLibrary.requestPermissionsAsync();
      if (!granted) {
        Alert.alert('Permission needed', 'Allow photo access to save the wallpaper.');
        return;
      }
      const uri = await renderPng(spec, provider, bgImage);
      await MediaLibrary.saveToLibraryAsync(uri);
      Alert.alert('Saved', 'Wallpaper saved to your Photos. Set it from there.');
    } catch {
      Alert.alert('Could not save', 'Something went wrong rendering the wallpaper.');
    } finally {
      setBusy(null);
    }
  }, [spec, provider, bgImage]);

  const share = useCallback(async () => {
    setBusy('share');
    try {
      const uri = await renderPng(spec, provider, bgImage);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Share wallpaper' });
      }
    } catch {
      Alert.alert('Could not share', 'Something went wrong rendering the wallpaper.');
    } finally {
      setBusy(null);
    }
  }, [spec, provider, bgImage]);

  /** Upload the composited PNG to Vercel Blob via the API (scoped by user). */
  const upload = useCallback(async () => {
    setBusy('upload');
    try {
      const uri = await renderPng(spec, provider, bgImage);
      const form = new FormData();
      form.append('entryId', entryId);
      form.append(
        'designTokens',
        JSON.stringify({ phrase: spec.design.phrase, source: bgImage ? 'flux' : 'skia' }),
      );
      form.append('file', { uri, name: 'wallpaper.png', type: 'image/png' } as unknown as Blob);
      await api<{ id: string; url: string }>('/api/wallpapers', { method: 'POST', body: form });
      Alert.alert('Backed up', 'Wallpaper saved to your account.');
    } catch {
      Alert.alert('Upload failed', 'Saved locally is unaffected — try backup again later.');
    } finally {
      setBusy(null);
    }
  }, [api, entryId, spec, provider, bgImage]);

  return { busy, saveToPhotos, share, upload };
}
