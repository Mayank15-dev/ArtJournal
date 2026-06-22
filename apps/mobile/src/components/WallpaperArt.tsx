import { useMemo } from 'react';
import {
  BlurMask,
  Circle,
  Fill,
  FontWeight,
  FractalNoise,
  Group,
  Image as SkiaImage,
  type SkImage,
  LinearGradient,
  Line,
  Paragraph,
  Path,
  Points,
  RadialGradient,
  Rect,
  Skia,
  type SkTypefaceFontProvider,
  TextAlign,
  vec,
} from '@shopify/react-native-skia';
import { FONT_OPTIONS, type MotifKey, type WallpaperDesign } from '@artjournal/shared';

const FAMILY: Record<string, string> = Object.fromEntries(
  FONT_OPTIONS.map((f) => [f.key, f.family]),
);

// ---- deterministic RNG (same entry+design → same layout) ----
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const hexA = (hex: string, a: number) =>
  hex + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0');
const isLight = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
};

export interface WallpaperSpec {
  design: WallpaperDesign;
  seedText: string;
}

function buildArt(spec: WallpaperSpec, width: number, height: number) {
  const { design } = spec;
  const rnd = mulberry32(hashStr(spec.seedText || design.phrase));
  const accent = design.palette.accent;

  const blobs = [0.55, 0.68, 0.42].map((rf) => ({
    x: rnd() * width,
    y: rnd() * height,
    r: width * rf,
    color: rnd() > 0.5 ? accent : design.palette.bg[1],
    o: 0.28 + rnd() * 0.2,
  }));

  const particleCount = Math.round(design.energy * 70) + 5;
  const particles = Array.from({ length: particleCount }, () => ({
    x: rnd() * width,
    y: rnd() * height,
  }));

  return {
    bg: design.palette.bg,
    accent,
    text: design.palette.text,
    scrim: isLight(design.palette.text) ? '#000000' : '#ffffff',
    blobs,
    particles,
    motif: design.motif,
    noiseFreq: 0.002 + design.energy * 0.006,
    noiseSeed: hashStr(spec.seedText) % 997,
    noiseOpacity: 0.04 + design.energy * 0.08,
    rnd,
  };
}

function Motif({
  motif,
  width,
  height,
  accent,
  rnd,
}: {
  motif: MotifKey;
  width: number;
  height: number;
  accent: string;
  rnd: () => number;
}) {
  switch (motif) {
    case 'water':
      return (
        <Group>
          {[0.62, 0.72, 0.82].map((yf, i) => {
            const p = Skia.Path.Make();
            const y0 = height * yf;
            const amp = height * (0.02 + i * 0.012);
            const freq = (Math.PI * 2 * (1.5 + i)) / width;
            const phase = rnd() * Math.PI * 2;
            p.moveTo(0, y0);
            for (let x = 0; x <= width; x += 12) p.lineTo(x, y0 + amp * Math.sin(x * freq + phase));
            return <Path key={i} path={p} style="stroke" strokeWidth={2.5} color={hexA(accent, 0.3)} />;
          })}
        </Group>
      );
    case 'light':
      return (
        <Circle cx={width * 0.5} cy={height * 0.26} r={width * 0.8} blendMode="screen">
          <RadialGradient
            c={vec(width * 0.5, height * 0.26)}
            r={width * 0.8}
            colors={[hexA(accent, 0.55), hexA(accent, 0)]}
          />
        </Circle>
      );
    case 'night':
      return (
        <Group>
          {Array.from({ length: 90 }, (_, i) => (
            <Circle
              key={i}
              cx={rnd() * width}
              cy={rnd() * height * 0.85}
              r={rnd() * 1.6 + 0.3}
              color="#ffffff"
              opacity={0.15 + rnd() * 0.6}
            />
          ))}
        </Group>
      );
    case 'nature': {
      const p = Skia.Path.Make();
      p.moveTo(0, height);
      p.lineTo(0, height * 0.8);
      for (let x = 0; x <= width; x += width / 8) p.lineTo(x, height * (0.72 + rnd() * 0.12));
      p.lineTo(width, height);
      p.close();
      return <Path path={p} color={hexA('#000000', 0.35)} />;
    }
    case 'energy':
      return (
        <Group>
          {Array.from({ length: 9 }, (_, i) => {
            const x = rnd() * width;
            return (
              <Line
                key={i}
                p1={vec(x, -20)}
                p2={vec(x - width * 0.25, height + 20)}
                color={hexA(accent, 0.18)}
                strokeWidth={1 + rnd() * 2}
              />
            );
          })}
        </Group>
      );
    case 'calm':
    default:
      return (
        <Group>
          {[0.4, 0.55, 0.7].map((yf, i) => (
            <Rect key={i} x={0} y={height * yf} width={width} height={height * 0.06} opacity={0.07}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(width, 0)}
                colors={[hexA(accent, 0), hexA(accent, 0.5), hexA(accent, 0)]}
              />
            </Rect>
          ))}
        </Group>
      );
  }
}

function useParagraph(
  design: WallpaperDesign,
  width: number,
  provider: SkTypefaceFontProvider | null,
  colorOverride?: string,
) {
  return useMemo(() => {
    const fontSize = Math.round(width * 0.1 * clamp(design.scale, 0.7, 1.6));
    const weight = design.fontKey === 'display-bold' ? FontWeight.Bold : FontWeight.Normal;
    const text =
      design.textCase === 'upper'
        ? design.phrase.toUpperCase()
        : design.textCase === 'lower'
          ? design.phrase.toLowerCase()
          : design.phrase;
    const make = provider
      ? Skia.ParagraphBuilder.Make({ textAlign: TextAlign.Center }, provider)
      : Skia.ParagraphBuilder.Make({ textAlign: TextAlign.Center });
    const para = make
      .pushStyle({
        color: Skia.Color(colorOverride ?? design.palette.text),
        fontFamilies: [FAMILY[design.fontKey] ?? 'serif'],
        fontSize,
        fontStyle: { weight },
        letterSpacing: design.textCase === 'upper' ? fontSize * 0.06 : 0,
        shadows: [{ color: Skia.Color('#00000066'), blurRadius: 14, offset: vec(0, 2) }],
      })
      .addText(text)
      .build();
    para.layout(width * 0.82);
    return para;
  }, [design, width, provider, colorOverride]);
}

/**
 * Renders a wallpaper. Two modes:
 * - **image-backed** (FLUX): the generated `image` is the base; we composite a
 *   legibility scrim + the distilled phrase (white) on top.
 * - **generative** (fallback): the Phase 4b mood field + motif + phrase.
 * Deterministic per design/seed.
 */
export function WallpaperArt({
  spec,
  width,
  height,
  fontProvider,
  image,
}: {
  spec: WallpaperSpec;
  width: number;
  height: number;
  fontProvider: SkTypefaceFontProvider | null;
  image?: SkImage | null;
}) {
  const a = useMemo(() => buildArt(spec, width, height), [spec, width, height]);
  const imageMode = !!image;
  const paragraph = useParagraph(spec.design, width, fontProvider, imageMode ? '#ffffff' : undefined);
  const paraH = paragraph.getHeight();
  const py =
    spec.design.align === 'upper'
      ? height * 0.16
      : spec.design.align === 'center'
        ? (height - paraH) / 2
        : height * 0.64;

  return (
    <Group>
      {imageMode ? (
        <SkiaImage image={image!} x={0} y={0} width={width} height={height} fit="cover" />
      ) : (
        <>
          <Fill>
            <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={a.bg} />
          </Fill>
          <Group>
            {a.blobs.map((b, i) => (
              <Circle key={i} cx={b.x} cy={b.y} r={b.r} color={b.color} opacity={b.o} blendMode="screen">
                <BlurMask blur={width * 0.16} style="normal" />
              </Circle>
            ))}
          </Group>
          <Fill opacity={a.noiseOpacity} blendMode="overlay">
            <FractalNoise freqX={a.noiseFreq} freqY={a.noiseFreq} octaves={3} seed={a.noiseSeed} />
          </Fill>
          <Motif motif={a.motif} width={width} height={height} accent={a.accent} rnd={a.rnd} />
          <Points
            points={a.particles.map((p) => vec(p.x, p.y))}
            mode="points"
            color={hexA(a.accent, 0.5)}
            style="stroke"
            strokeWidth={2 + spec.design.energy * 3}
            strokeCap="round"
          />
        </>
      )}

      {/* legibility scrim behind the phrase (stronger over a photo) */}
      <Rect x={0} y={height * 0.4} width={width} height={height * 0.45}>
        <LinearGradient
          start={vec(0, height * 0.4)}
          end={vec(0, height * 0.85)}
          colors={
            imageMode
              ? ['#00000000', '#000000aa', '#00000000']
              : [hexA(a.scrim, 0), hexA(a.scrim, 0.4), hexA(a.scrim, 0)]
          }
        />
      </Rect>

      <Paragraph paragraph={paragraph} x={width * 0.09} y={py} width={width * 0.82} />
    </Group>
  );
}
