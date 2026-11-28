import type { ReactNode } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";

const INK_DEEP = "#0F1C23";
const PLATE_BG = "#162831";
const PAPER = "#F7F5ED";
const PAPER_WARM = "#EFECE1";
const PAPER_SOFT = "rgba(247, 245, 237, 0.72)";
const PAPER_LINE = "rgba(247, 245, 237, 0.16)";
const PAPER_FAINT = "rgba(247, 245, 237, 0.08)";
const BOOK_RULE = "rgba(23, 63, 53, 0.42)";
const SEED_GOLD = "#E7AB65";

interface Palette {
  main: string;
  mid: string;
  soft: string;
  glow: string;
  border: string;
  onMain: string;
}

type TopicKind =
  "science" | "history" | "technology" | "philosophy" | "creativity" | "book";

function parseHex(input: string): [number, number, number] | null {
  const hex = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return [
      Number.parseInt(hex[0] + hex[0], 16),
      Number.parseInt(hex[1] + hex[1], 16),
      Number.parseInt(hex[2] + hex[2], 16),
    ];
  }
  if (/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(hex)) {
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ];
  }
  return null;
}

function buildPalette(accent: string): Palette {
  const rgb = parseHex(accent);
  if (!rgb) {
    return {
      main: accent.trim() || SEED_GOLD,
      mid: "rgba(231, 171, 101, 0.44)",
      soft: "rgba(231, 171, 101, 0.20)",
      glow: "rgba(247, 245, 237, 0.09)",
      border: "rgba(247, 245, 237, 0.24)",
      onMain: INK_DEEP,
    };
  }
  const [r, g, b] = rgb;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const lift = lum < 0.38 ? 0.48 : 0;
  const mr = Math.round(r + (247 - r) * lift);
  const mg = Math.round(g + (245 - g) * lift);
  const mb = Math.round(b + (237 - b) * lift);
  const mainLum = (0.299 * mr + 0.587 * mg + 0.114 * mb) / 255;
  return {
    main: lift > 0 ? `rgb(${mr}, ${mg}, ${mb})` : accent.trim(),
    mid: `rgba(${mr}, ${mg}, ${mb}, 0.46)`,
    soft: `rgba(${mr}, ${mg}, ${mb}, 0.22)`,
    glow: `rgba(${mr}, ${mg}, ${mb}, 0.12)`,
    border: `rgba(${mr}, ${mg}, ${mb}, 0.36)`,
    onMain: mainLum >= 0.45 ? INK_DEEP : PAPER,
  };
}

function resolveTopic(topic: string): TopicKind {
  switch (topic.trim().toLowerCase()) {
    case "science":
      return "science";
    case "history":
      return "history";
    case "technology":
      return "technology";
    case "philosophy":
      return "philosophy";
    case "creativity":
      return "creativity";
    default:
      return "book";
  }
}

const sc = (scale: number, value: number) => Math.round(value * scale * 2) / 2;

function Box({
  s,
  x,
  y,
  w,
  h,
  r = 0,
  bg,
  bw,
  bc,
  style,
  children,
}: {
  s: number;
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  bg?: string;
  bw?: number;
  bc?: string;
  style?: ViewStyle;
  children?: ReactNode;
}) {
  return (
    <View
      style={[
        {
          position: "absolute",
          left: sc(s, x),
          top: sc(s, y),
          width: sc(s, w),
          height: sc(s, h),
          borderRadius: sc(s, r),
          backgroundColor: bg,
          borderWidth: bw,
          borderColor: bc,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function Pip({ s, size, bg }: { s: number; size: number; bg: string }) {
  return (
    <View
      style={{
        width: sc(s, size),
        height: sc(s, size),
        borderRadius: sc(s, size / 2),
        backgroundColor: bg,
      }}
    />
  );
}

function ScienceMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  return (
    <>
      <Box s={s} x={66} y={13} w={84} h={84} r={42} bg={p.glow} />
      <Box s={s} x={20} y={55} w={176} h={1} bg={PAPER_LINE} />
      <Box s={s} x={20} y={51} w={1} h={9} bg={PAPER_SOFT} />
      <Box s={s} x={195} y={51} w={1} h={9} bg={PAPER_SOFT} />
      <Box
        s={s}
        x={30}
        y={24}
        w={156}
        h={62}
        r={31}
        bw={k}
        bc={p.mid}
        style={styles.tiltNeg16}
      />
      <Box
        s={s}
        x={56}
        y={33}
        w={104}
        h={44}
        r={22}
        bw={1}
        bc={PAPER_SOFT}
        style={styles.tiltPos22}
      />
      <Box s={s} x={88} y={35} w={40} h={40} r={20} bg={p.soft} />
      <Box
        s={s}
        x={94}
        y={41}
        w={28}
        h={28}
        r={14}
        bg={p.main}
        style={styles.clip}
      >
        <Box
          s={s}
          x={9}
          y={-4}
          w={28}
          h={28}
          r={14}
          bg="rgba(15, 28, 35, 0.28)"
        />
      </Box>
      <Box
        s={s}
        x={166}
        y={25}
        w={13}
        h={13}
        r={6.5}
        bg={PAPER}
        style={styles.center}
      >
        <Pip s={s} size={5} bg={INK_DEEP} />
      </Box>
      <Box s={s} x={36} y={67} w={10} h={10} r={5} bg={SEED_GOLD} />
      <Box s={s} x={61} y={27} w={8} h={8} r={4} bg={p.main} />
      <Box s={s} x={148} y={78} w={4} h={4} r={2} bg={PAPER_SOFT} />
    </>
  );
}

function HistoryMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  const arch = (radius: number): ViewStyle => ({
    borderTopLeftRadius: sc(s, radius),
    borderTopRightRadius: sc(s, radius),
  });
  const cols = [
    { x: 34, fill: PAPER_SOFT },
    { x: 72, fill: p.main },
    { x: 132, fill: p.main },
    { x: 170, fill: PAPER_SOFT },
  ];
  return (
    <>
      <Box
        s={s}
        x={42}
        y={18}
        w={132}
        h={74}
        bg={p.glow}
        bw={1}
        bc={p.mid}
        style={arch(66)}
      />
      <Box s={s} x={30} y={9} w={156} h={2} r={1} bg={p.main} />
      <Box s={s} x={34} y={13} w={148} h={5} r={2} bg={p.soft} />
      <Box
        s={s}
        x={46}
        y={46}
        w={26}
        h={46}
        bg={INK_DEEP}
        bw={1}
        bc={PAPER_SOFT}
        style={arch(13)}
      />
      <Box
        s={s}
        x={144}
        y={46}
        w={26}
        h={46}
        bg={INK_DEEP}
        bw={1}
        bc={PAPER_SOFT}
        style={arch(13)}
      />
      <Box
        s={s}
        x={82}
        y={24}
        w={52}
        h={68}
        bg={p.soft}
        bw={k}
        bc={p.main}
        style={arch(26)}
      />
      <Box
        s={s}
        x={94}
        y={44}
        w={28}
        h={48}
        bg={INK_DEEP}
        bw={1}
        bc={PAPER_SOFT}
        style={arch(14)}
      />
      <Box s={s} x={104} y={20} w={8} h={9} r={2} bg={SEED_GOLD} />
      {cols.map(({ x, fill }) => (
        <Box key={x} s={s} x={x} y={36} w={12} h={56}>
          <Box s={s} x={0} y={0} w={12} h={4} r={1} bg={PAPER} />
          <Box s={s} x={2} y={4} w={8} h={48} bg={fill} />
          <Box s={s} x={0} y={52} w={12} h={4} r={1} bg={PAPER} />
        </Box>
      ))}
      <Box s={s} x={30} y={92} w={156} h={4} r={2} bg={PAPER} />
      <Box s={s} x={22} y={98} w={172} h={4} r={2} bg={p.main} />
      <Box s={s} x={14} y={104} w={188} h={3} r={1.5} bg={p.mid} />
    </>
  );
}

function TechnologyMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  return (
    <>
      <Box s={s} x={68} y={15} w={80} h={80} r={40} bg={p.glow} />
      <Box s={s} x={40} y={54} w={136} h={2} bg={p.mid} />
      <Box s={s} x={52} y={25} w={46} h={2} bg={PAPER_SOFT} />
      <Box s={s} x={96} y={25} w={2} h={10} bg={PAPER_SOFT} />
      <Box s={s} x={56} y={83} w={42} h={2} bg={p.main} />
      <Box s={s} x={96} y={75} w={2} h={10} bg={p.main} />
      <Box s={s} x={118} y={25} w={2} h={10} bg={p.main} />
      <Box s={s} x={118} y={25} w={46} h={2} bg={p.main} />
      <Box s={s} x={118} y={75} w={2} h={10} bg={PAPER_SOFT} />
      <Box s={s} x={118} y={83} w={42} h={2} bg={PAPER_SOFT} />
      <Box
        s={s}
        x={86}
        y={33}
        w={44}
        h={44}
        r={10}
        bg={PLATE_BG}
        bw={k}
        bc={p.main}
      />
      <Box s={s} x={92} y={39} w={32} h={32} r={7} bg={p.soft} />
      <Box
        s={s}
        x={98}
        y={45}
        w={20}
        h={20}
        r={5}
        bg={p.main}
        style={styles.center}
      >
        <Pip s={s} size={6} bg={p.onMain} />
      </Box>
      <Box
        s={s}
        x={26}
        y={48}
        w={14}
        h={14}
        r={7}
        bg={INK_DEEP}
        bw={k}
        bc={p.main}
      />
      <Box
        s={s}
        x={38}
        y={19}
        w={14}
        h={14}
        r={7}
        bg={PAPER}
        style={styles.center}
      >
        <Pip s={s} size={5} bg={INK_DEEP} />
      </Box>
      <Box s={s} x={42} y={77} w={14} h={14} r={4} bg={p.main} />
      <Box
        s={s}
        x={176}
        y={48}
        w={14}
        h={14}
        r={7}
        bg={p.main}
        style={styles.center}
      >
        <Pip s={s} size={5} bg={p.onMain} />
      </Box>
      <Box
        s={s}
        x={164}
        y={19}
        w={14}
        h={14}
        r={4}
        bg={INK_DEEP}
        bw={k}
        bc={SEED_GOLD}
      />
      <Box
        s={s}
        x={160}
        y={77}
        w={14}
        h={14}
        r={7}
        bg={INK_DEEP}
        bw={k}
        bc={PAPER}
      />
      <Box s={s} x={61} y={52.5} w={5} h={5} r={2.5} bg={SEED_GOLD} />
      <Box s={s} x={139} y={23.5} w={5} h={5} r={2.5} bg={p.main} />
    </>
  );
}

function PhilosophyMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  return (
    <>
      <Box s={s} x={22} y={54} w={172} h={1} bg={PAPER_LINE} />
      <Box
        s={s}
        x={48}
        y={28}
        w={66}
        h={66}
        r={33}
        bg={p.soft}
        bw={k}
        bc={p.main}
      />
      <Box
        s={s}
        x={102}
        y={28}
        w={66}
        h={66}
        r={33}
        bg="rgba(247, 245, 237, 0.10)"
        bw={k}
        bc={PAPER}
      />
      <Box
        s={s}
        x={75}
        y={8}
        w={66}
        h={66}
        r={33}
        bg={p.glow}
        bw={k}
        bc={SEED_GOLD}
      />
      <Box s={s} x={48} y={28} w={66} h={66} r={33} bw={k} bc={p.main} />
      <Box
        s={s}
        x={100}
        y={46}
        w={16}
        h={16}
        r={8}
        bg={p.main}
        style={styles.center}
      >
        <Pip s={s} size={6} bg={p.onMain} />
      </Box>
      <Box
        s={s}
        x={105}
        y={97}
        w={6}
        h={6}
        r={1}
        bg={SEED_GOLD}
        style={styles.tilt45}
      />
    </>
  );
}

function CreativityMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  return (
    <>
      <Box
        s={s}
        x={62}
        y={9}
        w={92}
        h={92}
        r={46}
        bg={p.glow}
        bw={1}
        bc={PAPER_LINE}
      />
      <Box s={s} x={34} y={52} w={148} h={6} r={3} bg={p.soft} />
      <Box
        s={s}
        x={42}
        y={52}
        w={132}
        h={6}
        r={3}
        bg={p.mid}
        style={styles.tilt30}
      />
      <Box
        s={s}
        x={42}
        y={52}
        w={132}
        h={6}
        r={3}
        bg={p.mid}
        style={styles.tiltNeg30}
      />
      <Box
        s={s}
        x={54}
        y={52}
        w={108}
        h={6}
        r={3}
        bg={PAPER_SOFT}
        style={styles.tilt60}
      />
      <Box
        s={s}
        x={54}
        y={52}
        w={108}
        h={6}
        r={3}
        bg={PAPER_SOFT}
        style={styles.tiltNeg60}
      />
      <Box
        s={s}
        x={60}
        y={52}
        w={96}
        h={6}
        r={3}
        bg={p.soft}
        style={styles.tilt90}
      />
      <Box
        s={s}
        x={81}
        y={28}
        w={54}
        h={54}
        r={27}
        bg={PLATE_BG}
        bw={k}
        bc={p.main}
      />
      <Box
        s={s}
        x={92}
        y={39}
        w={32}
        h={32}
        r={6}
        bg={p.soft}
        bw={1}
        bc={PAPER}
        style={styles.tilt45}
      />
      <Box
        s={s}
        x={94}
        y={41}
        w={28}
        h={28}
        r={6}
        bg={p.mid}
        bw={k}
        bc={p.main}
      />
      <Box
        s={s}
        x={101}
        y={48}
        w={14}
        h={14}
        r={7}
        bg={SEED_GOLD}
        style={styles.center}
      >
        <Pip s={s} size={5} bg={INK_DEEP} />
      </Box>
      <Box s={s} x={36} y={23} w={7} h={7} r={3.5} bg={p.main} />
      <Box s={s} x={173} y={23} w={7} h={7} r={3.5} bg={SEED_GOLD} />
      <Box s={s} x={23} y={52} w={6} h={6} r={3} bg={PAPER} />
      <Box s={s} x={187} y={52} w={6} h={6} r={3} bg={p.main} />
    </>
  );
}

function BookMotif({ s, p, k }: { s: number; p: Palette; k: number }) {
  const leftLeaf: ViewStyle = {
    borderTopLeftRadius: sc(s, 6),
    borderBottomLeftRadius: sc(s, 6),
    borderTopRightRadius: sc(s, 9),
    borderBottomRightRadius: sc(s, 2),
  };
  const rightLeaf: ViewStyle = {
    borderTopRightRadius: sc(s, 6),
    borderBottomRightRadius: sc(s, 6),
    borderTopLeftRadius: sc(s, 9),
    borderBottomLeftRadius: sc(s, 2),
  };
  return (
    <>
      <Box s={s} x={64} y={11} w={88} h={88} r={44} bg={p.glow} />
      <Box
        s={s}
        x={34}
        y={22}
        w={148}
        h={72}
        r={8}
        bg={p.soft}
        bw={k}
        bc={p.main}
      />
      <Box
        s={s}
        x={39}
        y={18}
        w={138}
        h={68}
        r={6}
        bg="rgba(247, 245, 237, 0.28)"
      />
      <Box s={s} x={43} y={14} w={65} h={66} bg={PAPER} style={leftLeaf} />
      <Box
        s={s}
        x={108}
        y={14}
        w={65}
        h={66}
        bg={PAPER_WARM}
        style={rightLeaf}
      />
      <Box
        s={s}
        x={51}
        y={24}
        w={13}
        h={13}
        r={3}
        bg={p.main}
        bw={1}
        bc={INK_DEEP}
      />
      <Box s={s} x={68} y={25} w={31} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={68} y={32} w={26} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={51} y={43} w={48} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={51} y={51} w={44} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={51} y={59} w={48} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={51} y={67} w={32} h={3} r={1.5} bg={BOOK_RULE} />
      <Box
        s={s}
        x={117}
        y={24}
        w={47}
        h={19}
        r={4}
        bg={INK_DEEP}
        style={styles.center}
      >
        <Pip s={s} size={9} bg={p.main} />
      </Box>
      <Box s={s} x={117} y={50} w={47} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={117} y={58} w={41} h={3} r={1.5} bg={BOOK_RULE} />
      <Box s={s} x={117} y={66} w={30} h={3} r={1.5} bg={BOOK_RULE} />
      <Box
        s={s}
        x={107}
        y={14}
        w={2}
        h={68}
        r={1}
        bg="rgba(15, 28, 35, 0.36)"
      />
      <Box
        s={s}
        x={150}
        y={76}
        w={8}
        h={22}
        r={2}
        bg={SEED_GOLD}
        bw={1}
        bc={INK_DEEP}
      />
    </>
  );
}

export function StoryArt({
  topic,
  accent,
  compact = false,
}: {
  topic: string;
  accent: string;
  compact?: boolean;
}) {
  const palette = buildPalette(accent);
  const kind = resolveTopic(topic);
  const scale = compact ? 0.62 : 1;
  const stroke = compact ? 1.5 : 2;

  return (
    <View
      aria-hidden
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.frame,
        compact ? styles.frameCompact : styles.frameRegular,
        { borderColor: palette.border },
      ]}
    >
      <View
        style={[
          styles.plateMark,
          compact ? styles.plateMarkCompact : styles.plateMarkRegular,
        ]}
      />
      <View
        style={{
          width: sc(scale, 216),
          height: sc(scale, 110),
          position: "relative",
        }}
      >
        {kind === "science" && (
          <ScienceMotif s={scale} p={palette} k={stroke} />
        )}
        {kind === "history" && (
          <HistoryMotif s={scale} p={palette} k={stroke} />
        )}
        {kind === "technology" && (
          <TechnologyMotif s={scale} p={palette} k={stroke} />
        )}
        {kind === "philosophy" && (
          <PhilosophyMotif s={scale} p={palette} k={stroke} />
        )}
        {kind === "creativity" && (
          <CreativityMotif s={scale} p={palette} k={stroke} />
        )}
        {kind === "book" && <BookMotif s={scale} p={palette} k={stroke} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: PLATE_BG,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  frameRegular: { height: 130, borderRadius: 16 },
  frameCompact: { height: 80, borderRadius: 12 },
  plateMark: {
    position: "absolute",
    borderWidth: 1,
    borderColor: PAPER_FAINT,
  },
  plateMarkRegular: { top: 7, bottom: 7, left: 8, right: 8, borderRadius: 11 },
  plateMarkCompact: { top: 5, bottom: 5, left: 6, right: 6, borderRadius: 8 },
  center: { alignItems: "center", justifyContent: "center" },
  clip: { overflow: "hidden" },
  tiltNeg16: { transform: [{ rotate: "-16deg" }] },
  tiltPos22: { transform: [{ rotate: "22deg" }] },
  tilt30: { transform: [{ rotate: "30deg" }] },
  tiltNeg30: { transform: [{ rotate: "-30deg" }] },
  tilt45: { transform: [{ rotate: "45deg" }] },
  tilt60: { transform: [{ rotate: "60deg" }] },
  tiltNeg60: { transform: [{ rotate: "-60deg" }] },
  tilt90: { transform: [{ rotate: "90deg" }] },
});
