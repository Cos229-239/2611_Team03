// src/components/hud/SectionTab.tsx
// The trapezoid label hanging off a line ("CORE VITALS", "DAILY MOOD").

import { StyleSheet, Text, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { colors, fonts } from '../../../shared/theme/theme';

type Props = {
  title: string;
  width?: number;
  showLine?: boolean; // false when the tab hangs from a frame's top border instead of a divider
};

const H = 26; // tab height
const SLANT = 16; // how far the bottom corners tuck in

export function SectionTab({ title, width = 190, showLine = true }: Props) {
  const points = `1,0 ${width - 1},0 ${width - 1 - SLANT},${H - 1} ${1 + SLANT},${H - 1}`;
  return (
    <View style={styles.wrap}>
      {showLine && <View style={styles.line} />}
      {/* The box centers the label in normal layout; only the SVG shape is absolutely positioned behind it. */}
      <View style={[styles.tab, { width, height: H }]}>
        <Svg width={width} height={H} style={styles.shape}>
          <Polygon points={points} fill={colors.panelDeep} stroke={colors.frame} strokeWidth={1.5} />
        </Svg>
        <Text style={styles.label}>{title}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  line: { position: 'absolute', top: 0, left: 0, right: 0, height: 1.5, backgroundColor: colors.frame },
  tab: { alignItems: 'center', justifyContent: 'center' },
  shape: { position: 'absolute', top: 0, left: 0 },
  label: { color: colors.label, fontFamily: fonts.hud, fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
});
