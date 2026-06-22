import { Canvas, useImage } from '@shopify/react-native-skia';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { analyzePage } from '@artjournal/shared/analysis';
import { heuristicDesign } from '@artjournal/shared/wallpaper';
import { WallpaperArt, type WallpaperSpec } from '@/components/WallpaperArt';
import { useEntryAnalysis } from '@/hooks/useAnalysis';
import { useEntry } from '@/hooks/useEntries';
import { useWallpaper } from '@/hooks/useWallpaper';
import { useWallpaperFonts } from '@/hooks/useWallpaperFonts';
import { useWallpaperJob } from '@/hooks/useWallpaperJob';
import { theme } from '@/theme';

const PREVIEW_W = Math.min(Dimensions.get('window').width - theme.space(6), 300);
const PREVIEW_H = Math.round((PREVIEW_W * 19.5) / 9);

export default function Wallpaper() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data: entry, isLoading: entryLoading } = useEntry(id);
  const analysis = useEntryAnalysis(id);
  const fontProvider = useWallpaperFonts();
  const job = useWallpaperJob(id);

  // Design supplies the phrase + font + (fallback) palette. The FLUX image, when
  // present, becomes the background; otherwise we render the Skia generative art.
  const spec = useMemo<WallpaperSpec | null>(() => {
    if (!entry) return null;
    const mood = analysis.data?.mood ?? analyzePage(entry.body).mood;
    const design = heuristicDesign(mood, analysis.data?.smile);
    return { design, seedText: `${id}:${design.phrase}` };
  }, [entry, analysis.data, id]);

  // Auto-start one job on open.
  useEffect(() => {
    if (spec && !job.hasStarted) job.start();
  }, [spec, job.hasStarted, job]);

  const skImage = useImage(job.imageUrl ?? undefined);
  const haveImage = !!job.imageUrl && !!skImage;
  const useFallback = job.disabled || (!!job.error && !job.imageUrl);
  const bgImage = haveImage ? skImage : null;
  const canRender = !!spec && (haveImage || useFallback);

  const wp = useWallpaper(id, spec ?? ({} as WallpaperSpec), fontProvider, bgImage);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text style={styles.headerBtn}>Back</Text>
        </Pressable>
        <Text style={styles.title}>Wallpaper</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.previewWrap}>
          {spec && canRender ? (
            <Canvas style={{ width: PREVIEW_W, height: PREVIEW_H }}>
              <WallpaperArt
                spec={spec}
                width={PREVIEW_W}
                height={PREVIEW_H}
                fontProvider={fontProvider}
                image={bgImage}
              />
            </Canvas>
          ) : (
            <View style={[styles.placeholder, { width: PREVIEW_W, height: PREVIEW_H }]}>
              <ActivityIndicator color={theme.colors.accent} />
              <Text style={styles.placeholderText}>
                {entryLoading
                  ? 'Loading…'
                  : 'Generating image…\n(can take ~10–40s)'}
              </Text>
            </View>
          )}
        </View>

        {useFallback && (
          <Text style={styles.note}>
            {job.disabled ? 'Image generation is off — showing generative art.' : 'Image generation failed — showing generative art.'}
          </Text>
        )}

        <View style={styles.actions}>
          <Action
            label={job.imageUrl || useFallback ? 'Regenerate' : 'Generate'}
            loading={job.isGenerating}
            onPress={() => job.regenerate()}
            disabled={job.disabled}
          />
          <Action label="Save to Photos" loading={wp.busy === 'save'} onPress={wp.saveToPhotos} primary disabled={!canRender} />
          <Action label="Share" loading={wp.busy === 'share'} onPress={wp.share} disabled={!canRender} />
          <Action label="Back up to account" loading={wp.busy === 'upload'} onPress={wp.upload} disabled={!canRender} />
        </View>

        <Text style={styles.hint}>
          iOS/Android don’t allow apps to set wallpaper directly — save to Photos, then set it there.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Action({
  label,
  loading,
  onPress,
  primary,
  disabled,
}: {
  label: string;
  loading: boolean;
  onPress: () => void;
  primary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      style={[styles.btn, primary ? styles.btnPrimary : styles.btnGhost, disabled && { opacity: 0.4 }]}
      onPress={onPress}
      disabled={loading || disabled}
    >
      {loading ? (
        <ActivityIndicator color={primary ? theme.colors.bg : theme.colors.text} />
      ) : (
        <Text style={[styles.btnText, primary ? styles.btnTextPrimary : styles.btnTextGhost]}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.space(3),
    paddingVertical: theme.space(2),
  },
  headerBtn: { color: theme.colors.muted, fontSize: 16, width: 44 },
  title: { color: theme.colors.text, fontSize: 18, fontWeight: '700' },
  content: { padding: theme.space(3), alignItems: 'center', gap: theme.space(2.5) },
  previewWrap: {
    borderRadius: theme.radius,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
  },
  placeholder: {
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.space(1.5),
    padding: theme.space(2),
  },
  placeholderText: { color: theme.colors.muted, fontSize: 13, textAlign: 'center' },
  note: { color: theme.colors.muted, fontSize: 13, textAlign: 'center' },
  actions: { width: '100%', gap: theme.space(1.5) },
  btn: { borderRadius: theme.radius, paddingVertical: theme.space(2), alignItems: 'center' },
  btnPrimary: { backgroundColor: theme.colors.accent },
  btnGhost: { borderWidth: 1, borderColor: theme.colors.border },
  btnText: { fontSize: 16, fontWeight: '700' },
  btnTextPrimary: { color: theme.colors.bg },
  btnTextGhost: { color: theme.colors.text },
  hint: { color: theme.colors.muted, fontSize: 12, textAlign: 'center', lineHeight: 18 },
});
