import { useFonts } from '@shopify/react-native-skia';
import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Caveat_600SemiBold } from '@expo-google-fonts/caveat';
import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
import { Inter_600SemiBold } from '@expo-google-fonts/inter';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono';

/**
 * Loads the curated wallpaper fonts into a Skia TypefaceFontProvider. Family
 * names match FONT_OPTIONS in @artjournal/shared. Returns null while loading.
 * Uses each package's named export (not a deep .ttf path) so Metro's
 * package-exports resolver finds them. The provider works for both the
 * on-screen preview and the offscreen PNG export.
 */
export function useWallpaperFonts() {
  return useFonts({
    Playfair: [PlayfairDisplay_600SemiBold],
    DMSerif: [DMSerifDisplay_400Regular],
    Inter: [Inter_600SemiBold],
    Anton: [Anton_400Regular],
    SpaceMono: [SpaceMono_400Regular],
    Caveat: [Caveat_600SemiBold],
  });
}
