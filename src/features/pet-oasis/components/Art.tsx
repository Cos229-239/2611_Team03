// src/components/hud/Art.tsx
// Shows a registered image, or its emoji fallback if the art isn't wired up yet.

import { Image, ImageSourcePropType, Text } from 'react-native';
import { ART, ART_FALLBACK, ArtKey } from '../art';

type Props = { name: ArtKey; size: number; fallbackText?: string; source?: ImageSourcePropType };

export function Art({ name, size, fallbackText, source }: Props) {
  const src = source ?? ART[name];
  if (src) {
    return <Image source={src} style={{ width: size, height: size }} resizeMode="contain" />;
  }
  // Text faces like "(• ‿ •)" are wide, so they get a smaller, capped font than single emoji.
  const fontSize = fallbackText ? Math.min(Math.round(size * 0.3), 34) : Math.round(size * 0.55);
  return (
    <Text style={{ fontSize, color: '#ffc4dc', textAlign: 'center' }}>{fallbackText ?? ART_FALLBACK[name]}</Text>
  );
}
