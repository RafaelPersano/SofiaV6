import React from 'react';
import { BodyPose, BodyType, ClothingPattern, ClothingStyle, LightDirection } from '../types';
import {
  buildSleevePortion,
  buildTaperedLimbPath,
  computeArmIK,
  getBodyMetrics,
  getSleeveCoverage,
  inverseTransformTorsoPoint,
  RestPoseBlend,
  transformTorsoPoint,
} from './TorsoClothing';

export interface FingerState {
  /** 0 = straight extended, 1 = tightly curled into palm */
  curl: number;
  /** Splay angle in degrees relative to natural finger axis (negative = toward thumb, positive = toward pinky) */
  spread: number;
  /** Lateral tip curve in px (negative = curves inward toward thumb for pinch / OK ring) */
  tipBendX: number;
}

export interface ThumbState {
  /** Base abduction angle in degrees: -55 = wide open, -12 = upright thumbs-up, +22 = tucked inward */
  angle: number;
  /** 0 = straight thumb, 1 = curved inward */
  curl: number;
  /** 0 = side of palm, 0.55 = opposed to index tip (pinch/OK), 0.95 = swept across curled fingers */
  oppose: number;
}

export interface HandArticulation {
  index: FingerState;
  middle: FingerState;
  ring: FingerState;
  pinky: FingerState;
  thumb: ThumbState;
  /** 0 = palm facing viewer, 1 = back/side of hand view (e.g. heart_chest / chin_think) */
  backView: number;
}

export type GestureChoreographyKind =
  | 'hair_flip'
  | 'hair_scratch'
  | 'chin_think'
  | 'hair_touch'
  | 'cheek_rest'
  | 'temple_think'
  | 'mouth_shy'
  | 'open_explain'
  | 'pinch_tap'
  | 'point_idea'
  | 'count_sequence'
  | 'air_quotes'
  | 'ok_sign'
  | 'thumbs_up'
  | 'wave_hello'
  | 'finger_ripple'
  | 'two_hands_frame'
  | 'two_hands_balance'
  | 'calm_palm'
  | 'heart_chest'
  | 'male_chop_emphasis'
  | 'male_confident_fist'
  | 'male_collar_adjust'
  | 'female_graceful_present'
  | 'female_ear_tuck'
  | 'female_collarbone_poise'
  | 'broadcast_sweep'
  | 'debate_counter'
  | 'shrug_playful'
  | 'mic_emphasis'
  | 'point_to_colleague'
  | 'hands_on_head_shock'
  | 'applause_ironic'
  | 'stop_wait_palm'
  | 'let_me_speak'
  | 'plena_chin'
  | 'coffee_sip';

export const GESTURE_SHOWCASE_ORDER: { kind: GestureChoreographyKind; label: string }[] = [
  { kind: 'broadcast_sweep', label: 'Apresentação ampla (Duas mãos TV)' },
  { kind: 'debate_counter', label: 'Contraponto alternado (Debate)' },
  { kind: 'point_to_colleague', label: 'Apontando para o colega (Debate)' },
  { kind: 'stop_wait_palm', label: 'Palma "Calma lá / Espera aí"' },
  { kind: 'let_me_speak', label: 'Deixa eu falar (Indicador levantado)' },
  { kind: 'plena_chin', label: 'Plena / Lacrou (Mão no queixo)' },
  { kind: 'coffee_sip', label: 'Levantar e tomar cafezinho' },
  { kind: 'applause_ironic', label: 'Palmas irônicas (Deboche TV)' },
  { kind: 'hands_on_head_shock', label: 'Mão na testa (Espanto / Choque)' },
  { kind: 'shrug_playful', label: 'Dar de ombros irônico (Duas mãos)' },
  { kind: 'mic_emphasis', label: 'Ênfase rítmica de estúdio' },
  { kind: 'male_chop_emphasis', label: 'Ênfase firme (Masculino)' },
  { kind: 'male_confident_fist', label: 'Punho confiante (Masculino)' },
  { kind: 'male_collar_adjust', label: 'Ajeitando gola / postura (Masculino)' },
  { kind: 'female_graceful_present', label: 'Apresentação delicada (Feminino)' },
  { kind: 'female_ear_tuck', label: 'Mecha atrás da orelha (Feminino)' },
  { kind: 'female_collarbone_poise', label: 'Mão na clavícula (Feminino)' },
  { kind: 'hair_flip', label: 'Jogando os cabelos (expressiva)' },
  { kind: 'hair_scratch', label: 'Coçando os cabelos / cabeça' },
  { kind: 'chin_think', label: 'Mão no queixo pensativa (exagerada)' },
  { kind: 'hair_touch', label: 'Mão no cabelo (ajeitando mecha)' },
  { kind: 'cheek_rest', label: 'Mão apoiada no rosto' },
  { kind: 'temple_think', label: 'Dedo na têmpora (concentrada)' },
  { kind: 'mouth_shy', label: 'Mão perto da boca (surpresa)' },
  { kind: 'count_sequence', label: 'Contando nos dedos (1-2-3)' },
  { kind: 'pinch_tap', label: 'Pinça pulsante (Ênfase)' },
  { kind: 'air_quotes', label: 'Aspas no ar' },
  { kind: 'ok_sign', label: 'Sinal de OK (Perfeito)' },
  { kind: 'point_idea', label: 'Indicador (Ideia / Atenção)' },
  { kind: 'finger_ripple', label: 'Dedos articulando' },
  { kind: 'thumbs_up', label: 'Joinha positivo' },
  { kind: 'wave_hello', label: 'Aceno com dedos' },
  { kind: 'two_hands_balance', label: 'Ponderando opções' },
  { kind: 'two_hands_frame', label: 'Duas mãos explicando' },
  { kind: 'open_explain', label: 'Palma aberta acolhedora' },
  { kind: 'calm_palm', label: 'Palma calma' },
  { kind: 'heart_chest', label: 'Mão no coração' },
];

export type HandRenderMode = 'standard' | 'cupped-side' | 'cupped-tray' | 'dumbbell-grip';

export interface SingleHandState {
  x: number;
  y: number;
  rotate: number;
  scale: number;
  opacity: number;
  wristWave: number;
  fingers: HandArticulation;
  handMode?: HandRenderMode;
  /** 0 = flat facing camera, 1 = natural 90° forearm-axis side twist (e.g. "deixa eu falar") */
  axialTurn?: number;
}

export interface HandsRenderState {
  left: SingleHandState;
  right: SingleHandState;
}

export const createRelaxedArticulation = (): HandArticulation => ({
  index: { curl: 0.24, spread: -3, tipBendX: 0 },
  middle: { curl: 0.28, spread: 0, tipBendX: 0 },
  ring: { curl: 0.34, spread: 3, tipBendX: 0 },
  pinky: { curl: 0.40, spread: 6, tipBendX: 0 },
  thumb: { angle: -22, curl: 0.28, oppose: 0.20 },
  // Lowered / resting hand naturally shows the dorsal back-of-hand ("dorso"), NEVER an open palm
  backView: 0.96,
});

export const cloneArticulation = (src: HandArticulation): HandArticulation => ({
  index: { ...src.index },
  middle: { ...src.middle },
  ring: { ...src.ring },
  pinky: { ...src.pinky },
  thumb: { ...src.thumb },
  backView: src.backView,
});

export const REST_HANDS_STATE: HandsRenderState = {
  left: {
    x: 65,
    y: 542,
    rotate: 168,
    scale: 1.05,
    opacity: 0,
    wristWave: 0,
    fingers: createRelaxedArticulation(),
    handMode: 'standard',
  },
  right: {
    x: 235,
    y: 542,
    rotate: -168,
    scale: 1.05,
    opacity: 0,
    wristWave: 0,
    fingers: createRelaxedArticulation(),
    handMode: 'standard',
  },
};

interface HandGesturesProps {
  uid: string;
  hands: HandsRenderState;
  skinColor: string;
  shirtColor: string;
  shirtSecondaryColor?: string;
  clothingStyle?: ClothingStyle;
  clothingPattern?: ClothingPattern;
  bodyType?: BodyType;
  bustSize?: number;
  bustSeparation?: number;
  shoulderWidth?: number;
  armMuscularity?: number;
  trapeziusSize?: number;
  bodyPose?: BodyPose;
  restPoseBlend?: RestPoseBlend;
  torsoYaw?: number;
  headYaw?: number;
  isMale: boolean;
  lightDir: LightDirection;
  shadeMult: number;
  shoulderShiftX?: number;
  shoulderBreathY?: number;
  shoulderBreathScale?: number;
  shoulderTilt?: number;
  sportsDumbbellsActive?: boolean;
  sportsDumbbellScale?: number;
  wornRing?: 'none' | 'diamond';
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface FingerSpec {
  key: 'index' | 'middle' | 'ring' | 'pinky';
  bx: number;
  by: number;
  baseAngleDeg: number;
  l1: number;
  l2: number;
  w0: number;
  w1: number;
  w2: number;
}

const FINGER_SPECS: FingerSpec[] = [
  { key: 'index', bx: -9.8, by: -26.8, baseAngleDeg: -6.5, l1: 15.6, l2: 13.8, w0: 3.3, w1: 2.85, w2: 2.2 },
  { key: 'middle', bx: -2.9, by: -29.0, baseAngleDeg: -1.0, l1: 17.4, l2: 15.2, w0: 3.4, w1: 2.95, w2: 2.25 },
  { key: 'ring', bx: 4.1, by: -27.8, baseAngleDeg: 4.5, l1: 15.8, l2: 13.6, w0: 3.2, w1: 2.75, w2: 2.15 },
  { key: 'pinky', bx: 10.4, by: -24.2, baseAngleDeg: 11.5, l1: 12.6, l2: 11.0, w0: 2.75, w1: 2.35, w2: 1.85 },
];

/** Builds a smooth tapered rounded capsule polygon path from (x0,y0) radius r0 to (x1,y1) radius r1 */
function buildTaperedSegmentPath(
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  bendX = 0,
  bendY = 0
): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 0.35) {
    const r = Math.max(r0, r1);
    return `M ${(x0 - r).toFixed(2)},${y0.toFixed(2)} A ${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(x0 + r).toFixed(2)},${y0.toFixed(2)} A ${r.toFixed(2)},${r.toFixed(2)} 0 1,0 ${(x0 - r).toFixed(2)},${y0.toFixed(2)} Z`;
  }
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const p0Lx = x0 + nx * r0;
  const p0Ly = y0 + ny * r0;
  const p0Rx = x0 - nx * r0;
  const p0Ry = y0 - ny * r0;

  const p1Lx = x1 + nx * r1;
  const p1Ly = y1 + ny * r1;
  const p1Rx = x1 - nx * r1;
  const p1Ry = y1 - ny * r1;

  const midLx = (p0Lx + p1Lx) * 0.5 + bendX;
  const midLy = (p0Ly + p1Ly) * 0.5 + bendY;
  const midRx = (p0Rx + p1Rx) * 0.5 + bendX;
  const midRy = (p0Ry + p1Ry) * 0.5 + bendY;

  // Rounded tip control points extending slightly past x1,y1
  const tipCap = r1 * 1.15;
  const tipCx1 = p1Lx + ux * tipCap;
  const tipCy1 = p1Ly + uy * tipCap;
  const tipCx2 = p1Rx + ux * tipCap;
  const tipCy2 = p1Ry + uy * tipCap;

  const baseCap = r0 * 0.85;
  const baseCx1 = p0Rx - ux * baseCap;
  const baseCy1 = p0Ry - uy * baseCap;
  const baseCx2 = p0Lx - ux * baseCap;
  const baseCy2 = p0Ly - uy * baseCap;

  return `M ${p0Lx.toFixed(2)},${p0Ly.toFixed(2)} Q ${midLx.toFixed(2)},${midLy.toFixed(2)} ${p1Lx.toFixed(2)},${p1Ly.toFixed(2)} C ${tipCx1.toFixed(2)},${tipCy1.toFixed(2)} ${tipCx2.toFixed(2)},${tipCy2.toFixed(2)} ${p1Rx.toFixed(2)},${p1Ry.toFixed(2)} Q ${midRx.toFixed(2)},${midRy.toFixed(2)} ${p0Rx.toFixed(2)},${p0Ry.toFixed(2)} C ${baseCx1.toFixed(2)},${baseCy1.toFixed(2)} ${baseCx2.toFixed(2)},${baseCy2.toFixed(2)} ${p0Lx.toFixed(2)},${p0Ly.toFixed(2)} Z`;
}

interface ComputedFinger {
  spec: FingerSpec;
  curl: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  proximalPath: string;
  distalPath: string;
  fullExtendedPath: string | null;
  distalInFront: boolean;
  creasePath: string;
  tipAngleDeg: number;
}

function computeFingerGeometry(
  spec: FingerSpec,
  state: FingerState,
  isMale = false
): ComputedFinger {
  const curl = clamp(state.curl, 0, 1);
  const angleDeg = spec.baseAngleDeg + state.spread;
  const rad = (angleDeg * Math.PI) / 180;
  // Direction vector pointing up along the finger axis
  const dirX = Math.sin(rad);
  const dirY = -Math.cos(rad);

  // Delicate slender feminine finger taper vs broader masculine fingers
  const len1 = isMale ? spec.l1 : spec.l1 * 1.03;
  const len2 = isMale ? spec.l2 : spec.l2 * 1.05;
  const w0 = isMale ? spec.w0 : spec.w0 * 0.88;
  const w1 = isMale ? spec.w1 : spec.w1 * 0.83;
  const w2 = isMale ? spec.w2 : spec.w2 * 0.77;
  const effSpec: FingerSpec = isMale
    ? spec
    : { ...spec, l1: len1, l2: len2, w0, w1, w2 };

  // 2.5D forward-kinematics foreshortening for realistic curling toward/onto palm
  const a1 = curl * 1.46; // MCP flex: 0 -> ~84 deg
  const a2 = curl * 1.64; // PIP flex: 0 -> ~94 deg

  const proj1 = Math.cos(a1);
  const proj2 = Math.cos(a1 + a2);

  // Collapse outward spread when curling tightly so ring/pinky fold cleanly inward inside the palm silhouette
  const curlSpreadCollapse = 1 - clamp((curl - 0.35) / 0.50, 0, 1);
  const effectiveAngleDeg = spec.baseAngleDeg + state.spread * curlSpreadCollapse;
  const effectiveRad = (effectiveAngleDeg * Math.PI) / 180;
  const eDirX = Math.sin(effectiveRad);
  const eDirY = -Math.cos(effectiveRad);

  // Stronger natural convergence toward palm center when curling into a fist or V-sign
  const convergeX = -spec.bx * 0.24 * curl;

  const p0x = spec.bx;
  const p0y = spec.by;
  const p1x = p0x + eDirX * len1 * proj1 + convergeX * 0.48 + state.tipBendX * 0.25;
  const p1y = p0y + eDirY * len1 * proj1;

  // When heavily curled, tuck the fingertip neatly onto the upper/mid palm
  const tuckY = curl > 0.55 ? (curl - 0.55) * 2.2 : 0;
  const p2x = p1x + eDirX * len2 * proj2 + convergeX * 0.52 + state.tipBendX;
  const p2y = p1y + eDirY * len2 * proj2 + tuckY;

  const distalInFront = curl > 0.44;
  const lateralBendX = state.tipBendX * 0.22;

  const proximalPath = buildTaperedSegmentPath(
    p0x,
    p0y + 2.2,
    w0 * 1.04,
    p1x,
    p1y,
    w1,
    lateralBendX * 0.4,
    0
  );

  // When nearly straight (or gently flexed in dorsal view), draw one sleek unified finger silhouette so there is zero visible joint seam
  const fullExtendedPath =
    curl < 0.44
      ? buildTaperedSegmentPath(
          p0x,
          p0y + 2.5,
          w0 * 1.05,
          p2x,
          p2y,
          w2,
          lateralBendX + (p1x - (p0x + p2x) * 0.5) * 0.8,
          (p1y - (p0y + p2y) * 0.5) * 0.6
        )
      : null;

  const distalPath = buildTaperedSegmentPath(
    p1x,
    p1y,
    w1 * (1 + Math.sin(a1) * 0.08),
    p2x,
    p2y,
    w2 * (1 + curl * 0.12),
    lateralBendX * 0.55,
    0
  );

  // Subtle horizontal joint crease across PIP knuckle
  const perpX = -dirY;
  const perpY = dirX;
  const crW = w1 * 0.72;
  const creasePath = `M ${(p1x - perpX * crW).toFixed(2)},${(p1y - perpY * crW).toFixed(2)} Q ${p1x.toFixed(2)},${(p1y + 0.6).toFixed(2)} ${(p1x + perpX * crW).toFixed(2)},${(p1y + perpY * crW).toFixed(2)}`;

  return {
    spec: effSpec,
    curl,
    p0x,
    p0y,
    p1x,
    p1y,
    p2x,
    p2y,
    proximalPath,
    distalPath,
    fullExtendedPath,
    distalInFront,
    creasePath,
    tipAngleDeg: angleDeg,
  };
}

/** Renders a delicate feminine manicured almond nail (full polished plate in dorsal view, or peeking almond free-edge behind fingertip in open-palm view) */
function renderFeminineNail(
  x: number,
  y: number,
  angleDeg: number,
  halfW: number,
  isDorsal: boolean,
  key?: string
): React.ReactElement {
  const nw = Math.max(1.15, halfW * 0.84);
  if (isDorsal) {
    // Graceful almond manicured nail plate sitting on dorsal fingertip with rose-nude polish, soft pearl French tip & glossy glint
    const topY = -nw * 2.15;
    const botY = nw * 0.92;
    const nailPath = `M ${(-nw * 0.86).toFixed(2)},${(botY * 0.55).toFixed(2)} C ${(-nw * 0.98).toFixed(2)},${(-nw * 0.65).toFixed(2)} ${(-nw * 0.58).toFixed(2)},${topY.toFixed(2)} 0,${(topY - nw * 0.24).toFixed(2)} C ${(nw * 0.58).toFixed(2)},${topY.toFixed(2)} ${(nw * 0.98).toFixed(2)},${(-nw * 0.65).toFixed(2)} ${(nw * 0.86).toFixed(2)},${(botY * 0.55).toFixed(2)} Q 0,${(botY * 1.25).toFixed(2)} ${(-nw * 0.86).toFixed(2)},${(botY * 0.55).toFixed(2)} Z`;
    const frenchTipPath = `M ${(-nw * 0.72).toFixed(2)},${(-nw * 1.15).toFixed(2)} Q 0,${(-nw * 0.88).toFixed(2)} ${(nw * 0.72).toFixed(2)},${(-nw * 1.15).toFixed(2)} C ${(nw * 0.54).toFixed(2)},${topY.toFixed(2)} ${(nw * 0.16).toFixed(2)},${(topY - nw * 0.20).toFixed(2)} 0,${(topY - nw * 0.22).toFixed(2)} C ${(-nw * 0.16).toFixed(2)},${(topY - nw * 0.20).toFixed(2)} ${(-nw * 0.54).toFixed(2)},${topY.toFixed(2)} ${(-nw * 0.72).toFixed(2)},${(-nw * 1.15).toFixed(2)} Z`;
    return (
      <g
        key={key}
        transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angleDeg.toFixed(1)})`}
      >
        <path
          d={nailPath}
          fill="#F7D9DF"
          stroke="rgba(148, 80, 88, 0.36)"
          strokeWidth="0.38"
        />
        <path d={frenchTipPath} fill="#FFF9FA" opacity="0.90" />
        {/* Delicate cuticle lunula */}
        <ellipse
          cx="0"
          cy={(botY * 0.56).toFixed(2)}
          rx={(nw * 0.48).toFixed(2)}
          ry={(nw * 0.26).toFixed(2)}
          fill="rgba(255, 250, 250, 0.55)"
        />
        {/* Crisp vertical manicure gloss highlight */}
        <path
          d={`M ${(-nw * 0.26).toFixed(2)},${(botY * 0.15).toFixed(2)} Q ${(-nw * 0.22).toFixed(2)},${(-nw * 0.75).toFixed(2)} ${(-nw * 0.08).toFixed(2)},${(-nw * 1.55).toFixed(2)}`}
          stroke="rgba(255, 255, 255, 0.85)"
          strokeWidth="0.48"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  // Open-palm view: elegant manicured almond free-edge peeking cleanly past the fingertip pad
  const tipTopY = -nw * 2.55;
  const baseY = -nw * 0.35;
  const peekPath = `M ${(-nw * 0.86).toFixed(2)},${baseY.toFixed(2)} C ${(-nw * 0.90).toFixed(2)},${(-nw * 1.45).toFixed(2)} ${(-nw * 0.48).toFixed(2)},${tipTopY.toFixed(2)} 0,${(tipTopY - nw * 0.22).toFixed(2)} C ${(nw * 0.48).toFixed(2)},${tipTopY.toFixed(2)} ${(nw * 0.90).toFixed(2)},${(-nw * 1.45).toFixed(2)} ${(nw * 0.86).toFixed(2)},${baseY.toFixed(2)} Z`;
  return (
    <g
      key={key}
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${angleDeg.toFixed(1)})`}
    >
      <path
        d={peekPath}
        fill="#FBF0F2"
        stroke="rgba(148, 82, 88, 0.32)"
        strokeWidth="0.38"
      />
      <path
        d={`M ${(-nw * 0.42).toFixed(2)},${(-nw * 1.45).toFixed(2)} Q 0,${(tipTopY - nw * 0.05).toFixed(2)} ${(nw * 0.42).toFixed(2)},${(-nw * 1.45).toFixed(2)}`}
        stroke="rgba(255, 255, 255, 0.82)"
        strokeWidth="0.42"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}

interface SingleHandSvgProps {
  side: 'left' | 'right';
  state: SingleHandState;
  uid: string;
  skinColor: string;
  shirtColor: string;
  shirtSecondaryColor: string;
  clothingStyle: ClothingStyle;
  clothingPattern: ClothingPattern;
  bodyType?: BodyType;
  bustSize?: number;
  bustSeparation?: number;
  shoulderWidth?: number;
  armMuscularity?: number;
  trapeziusSize?: number;
  bodyPose?: BodyPose;
  restPoseBlend?: RestPoseBlend;
  torsoYaw?: number;
  headYaw?: number;
  isMale: boolean;
  lightDir: LightDirection;
  shadeMult: number;
  shoulderShiftX: number;
  shoulderBreathY: number;
  shoulderBreathScale: number;
  shoulderTilt: number;
  sportsDumbbellsActive?: boolean;
  sportsDumbbellScale?: number;
  wornRing?: 'none' | 'diamond';
}

const SingleHandSvg: React.FC<SingleHandSvgProps> = ({
  side,
  state,
  uid,
  skinColor,
  shirtColor,
  shirtSecondaryColor,
  clothingStyle,
  clothingPattern,
  bodyType,
  bustSize,
  bustSeparation,
  shoulderWidth,
  armMuscularity = 0,
  trapeziusSize = 0,
  bodyPose = 'relaxed' as BodyPose,
  restPoseBlend,
  torsoYaw = 0,
  headYaw = 0,
  isMale,
  lightDir,
  shadeMult,
  shoulderShiftX,
  shoulderBreathY,
  shoulderBreathScale,
  shoulderTilt,
  sportsDumbbellsActive = false,
  sportsDumbbellScale = 1,
  wornRing = 'none',
}) => {
  if (state.opacity <= 0.02) return null;

  const isLeft = side === 'left';
  // Noticeably larger, broader masculine gesturing hands vs delicate, slender feminine hands
  const genderScaleX = isMale ? 1.19 : 0.85;
  const genderScaleY = isMale ? 1.17 : 0.98;
  const isDumbbellHand = state.handMode === 'dumbbell-grip';
  const isStandardHand = (state.handMode ?? 'standard') === 'standard' || isDumbbellHand;

  const clampedYaw = clamp(torsoYaw, -80, 80);
  const yawRad = (clampedYaw * Math.PI) / 180;
  const yawSin = Math.sin(yawRad);
  const effectiveTurnYaw = clamp(torsoYaw + headYaw * 0.22, -80, 80);
  const turnSin = Math.sin((effectiveTurnYaw * Math.PI) / 180);
  // When turning deeply toward viewer's right (yaw > 0), the left hand is in front; when turning left, the right hand is in front.
  // Keep normal debate seating angles (±22°) cleanly in palm view (backView = 0), and turn the near/front hand to dorsal ("dorso") on deep turns (>40°–90°).
  const nearHandSin = isLeft ? turnSin : -turnSin;
  const nearTurnBackRaw = clamp((nearHandSin - 0.60) / 0.30, 0, 1);
  const nearTurnBackSmooth = nearTurnBackRaw * nearTurnBackRaw * (3 - 2 * nearTurnBackRaw);

  const art = state.fingers;
  const backView = Math.max(clamp(art.backView, 0, 1), nearTurnBackSmooth);

  // Standard hand orientation (local coords have thumb/V at -X and ring/pinky at +X):
  // For Sofia's ring-display hand (side === 'right', wornRing === 'diamond'), keep mirrorX = -1
  // so the thumb sits on the outer-right (+X, "dedão para fora") while displaying the dorsal back of the hand & diamond solitaire.
  const isAnatomicalLeftRingHand = isStandardHand && !isLeft && wornRing === 'diamond';
  const mirrorX = isAnatomicalLeftRingHand
    ? -1
    : isStandardHand
      ? isLeft
        ? backView >= 0.5
          ? 1
          : -1
        : backView >= 0.5
          ? -1
          : 1
      : isLeft
        ? -1
        : 1;

  // Smooth edge-on 3D foreshortening strictly around the palm<->dorsal flip crossover (backView ≈ 0.5)
  const flipBand = clamp(Math.abs(backView - 0.5) / 0.14, 0, 1);
  const flipSmooth = isStandardHand ? 0.58 + 0.42 * (flipBand * flipBand * (3 - 2 * flipBand)) : 1;

  // Subtle 3D foreshortening when a raised standard open hand gently twists at the wrist
  const wristTurnSquash =
    isStandardHand && !isDumbbellHand
      ? 1 - Math.min(0.14, Math.abs(state.wristWave) * 0.0085)
      : 1;
  // Natural 3/4 forearm-axis twist (used by "deixa eu falar" so palm & thumb gripping 3 fingers stay readable while twisted sideways)
  const axialSquash =
    isStandardHand && !isDumbbellHand
      ? 1 - clamp(state.axialTurn ?? 0, 0, 1) * 0.28
      : 1;
  const sx = state.scale * genderScaleX * wristTurnSquash * axialSquash * flipSmooth * mirrorX;
  const sy = state.scale * genderScaleY;
  const gradId = `${uid}-handShade-${side}`;
  const fingerGradId = `${uid}-fingerCyl-${side}`;
  const palmVolId = `${uid}-palmVol-${side}`;
  const forearmGradId = `${uid}-forearmShade-${side}`;

  // World-consistent directional cast shadow offset in hand-local coordinates
  const rawShadowDx = lightDir === 'left' ? 3.2 : lightDir === 'right' ? -3.2 : 0.8;
  const shadowDx = rawShadowDx * mirrorX;
  const shadowDy = lightDir === 'bottom' ? -2.2 : lightDir === 'top' ? 4.0 : 3.2;

  const sm = clamp(shadeMult, 0.55, 1.45);
  const castShadowColor = `rgba(26, 10, 8, ${clamp(0.28 * sm, 0.16, 0.40).toFixed(3)})`;
  const rimOutline = `rgba(68, 28, 16, ${clamp(0.26 * sm, 0.16, 0.36).toFixed(3)})`;
  const creaseStroke = `rgba(68, 28, 16, ${clamp(0.32 * sm, 0.20, 0.44).toFixed(3)})`;
  const softCreaseStroke = `rgba(74, 32, 20, ${clamp(0.22 * sm, 0.14, 0.32).toFixed(3)})`;
  const foldShadowColor = `rgba(48, 18, 10, ${clamp(0.36 * sm, 0.22, 0.48).toFixed(3)})`;
  const aoBetweenFingers = `rgba(52, 20, 12, ${clamp(0.26 * sm, 0.14, 0.38).toFixed(3)})`;
  const nailFill = 'rgba(255, 245, 240, 0.48)';
  const nailRim = 'rgba(90, 42, 30, 0.22)';
  const padHighlight = 'rgba(255, 249, 244, 0.30)';
  const ridgeHighlight = 'rgba(255, 250, 245, 0.24)';
  // Light-side rim offset for cylindrical finger specular ridge
  const lightOnLocalLeft = (lightDir === 'left' && mirrorX > 0) || (lightDir === 'right' && mirrorX < 0);
  const cylHighlightOffset = lightOnLocalLeft ? -0.9 : 0.9;

  const computedFingers = FINGER_SPECS.map((spec) =>
    computeFingerGeometry(spec, art[spec.key], isMale)
  );

  // Compute 2-segment articulated thumb anchored on outer radial side with natural anatomical proportions
  const th = art.thumb;
  const oppose = clamp(th.oppose, 0, 1);
  // Allow subtle negative curl (-0.35..0) for natural outward thumb extension ("dedão virado para fora")
  const thCurl = clamp(th.curl, -0.35, 1);
  const thumbBaseX = (isMale ? -12.4 : -11.0) + oppose * 2.8;
  const thumbBaseY = (isMale ? -9.0 : -9.8) - oppose * 1.6;

  // Keeps thumb cleanly outside palm when open (oppose low) and sweeps gracefully across palm when opposing
  const thumbAngle1Deg = th.angle + oppose * 72;
  const thumbRad1 = (thumbAngle1Deg * Math.PI) / 180;
  const thumbL1 = (isMale ? 12.2 : 10.4) * (1 - oppose * 0.14);
  const thMidX = thumbBaseX + Math.sin(thumbRad1) * thumbL1;
  const thMidY = thumbBaseY - Math.cos(thumbRad1) * thumbL1;

  // Distal thumb curves naturally inward when curling (thCurl > 0) or flares gently outward when abducted (thCurl < 0)
  const thumbAngle2Deg = thumbAngle1Deg + thCurl * 36 + oppose * 22;
  const thumbRad2 = (thumbAngle2Deg * Math.PI) / 180;
  const thumbL2 = (isMale ? 10.2 : 8.6) * (1 - Math.max(0, thCurl) * 0.16);
  const thTipX = thMidX + Math.sin(thumbRad2) * thumbL2;
  const thTipY = thMidY - Math.cos(thumbRad2) * thumbL2;

  const thumbSeg1Path = buildTaperedSegmentPath(
    thumbBaseX + 1.6,
    thumbBaseY + 1.8,
    isMale ? 4.2 : 3.15,
    thMidX,
    thMidY,
    isMale ? 3.1 : 2.35,
    -1.1 * (1 - oppose),
    0
  );
  const thumbSeg2Path = buildTaperedSegmentPath(
    thMidX,
    thMidY,
    isMale ? 3.0 : 2.25,
    thTipX,
    thTipY,
    isMale ? 2.3 : 1.72,
    0,
    0
  );

  // Compute exact 2-bone elbow-to-wrist forearm in torso-local space, then project elbow back to world SVG coordinates
  // so tilted/scaled torso upper arms and gesturing forearms stay pixel-locked with 0px detachment in every pose.
  const depthScale = isLeft ? 1 + yawSin * 0.11 : 1 - yawSin * 0.11;

  const localWrist = inverseTransformTorsoPoint(
    state.x,
    state.y,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );
  const arm = computeArmIK(
    side,
    isMale,
    localWrist.x,
    localWrist.y,
    true,
    0,
    0,
    bodyType,
    bustSize,
    clampedYaw,
    bustSeparation,
    shoulderWidth,
    bodyPose,
    restPoseBlend,
    clothingStyle,
    armMuscularity,
    trapeziusSize
  );
  const worldElbow = transformTorsoPoint(
    arm.ex,
    arm.ey,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );

  const bodyMetrics = getBodyMetrics(
    isMale,
    bodyType,
    bustSize,
    bustSeparation,
    shoulderWidth,
    armMuscularity,
    trapeziusSize
  );
  const sleeveCoverage = getSleeveCoverage(clothingStyle);
  const hasElbowSleeve = sleeveCoverage === 'long' || sleeveCoverage === 'off-shoulder';
  const upperR1 = bodyMetrics.armUpperR1 * depthScale;
  const lowerR0 = bodyMetrics.armLowerR0 * depthScale;
  const lowerR1 = bodyMetrics.armLowerR1 * depthScale;
  const elbowSleeveR = Math.max(upperR1, lowerR0) + 2.8;
  const skinStartT = sleeveCoverage === 'long' ? 0.50 : 0;
  const worldForearmPath = buildTaperedLimbPath(
    worldElbow.x + (state.x - worldElbow.x) * skinStartT,
    worldElbow.y + (state.y - worldElbow.y) * skinStartT,
    lowerR0 + (lowerR1 - lowerR0) * skinStartT,
    state.x,
    state.y,
    lowerR1,
    isLeft ? 1.0 : -1.0
  );

  const worldSleeve =
    sleeveCoverage === 'long'
      ? buildSleevePortion(worldElbow.x, worldElbow.y, lowerR0, state.x, state.y, lowerR1, -0.04, 0.88, 2.7)
      : sleeveCoverage === 'off-shoulder'
        ? buildSleevePortion(worldElbow.x, worldElbow.y, lowerR0, state.x, state.y, lowerR1, -0.04, 0.40, 2.5)
        : null;

  const hasInnerShirtCuff = clothingStyle === 'blazer' || clothingStyle === 'suit-tie';
  const innerCuff = hasInnerShirtCuff
    ? buildSleevePortion(worldElbow.x, worldElbow.y, lowerR0, state.x, state.y, lowerR1, 0.85, 0.94, 1.5)
    : null;
  const effectivePatternUrl =
    clothingPattern !== 'solid'
      ? `url(#${uid}-clothPat-${clothingPattern})`
      : clothingStyle === 'floral-dress'
        ? `url(#${uid}-clothPat-floral)`
        : clothingStyle === 'punk-newwave-dress'
          ? `url(#${uid}-clothPat-punk-tartan)`
          : clothingStyle === 'dark-goth-dress'
            ? `url(#${uid}-clothPat-lace-goth)`
            : null;

  // Anatomical forearm arrival angle so wrist rotation never kinks past realistic human biomechanics
  const forearmDx = state.x - worldElbow.x;
  const forearmDy = state.y - worldElbow.y;
  const forearmLen = Math.hypot(forearmDx, forearmDy);
  const forearmAngleDeg = forearmLen > 2 ? (Math.atan2(forearmDx, -forearmDy) * 180) / Math.PI : state.rotate;
  const rawWorldHandAngle = state.rotate + state.wristWave * mirrorX;
  let wristDeviation = rawWorldHandAngle - forearmAngleDeg;
  while (wristDeviation > 180) wristDeviation -= 360;
  while (wristDeviation < -180) wristDeviation += 360;
  const clampedDeviation = clamp(wristDeviation, isDumbbellHand ? -18 : -46, isDumbbellHand ? 18 : 46);
  const clampedWristWave = (forearmAngleDeg + clampedDeviation - state.rotate) * mirrorX;

  // Sculpted organic palm path matching all 4 knuckle anchors smoothly with anatomical wrist heel taper & dorsal fullness
  const palmPath =
    'M -9.2,1.6 C -13.6,-5.8 -15.4,-16.2 -13.0,-26.4 C -10.6,-30.6 -5.8,-31.4 -2.8,-31.6 C 1.2,-31.8 6.4,-30.8 10.8,-27.4 C 14.2,-24.6 15.0,-17.4 14.0,-10.0 C 13.0,-4.2 11.2,-0.6 9.0,1.6 Q 0,3.6 -9.2,1.6 Z';

  return (
    <g>
      {/* Connected elbow-to-wrist forearm & tailored sleeve in world SVG coordinates (zero floating/severed arms) */}
      <g>
        {/* Soft vector cast shadow separating raised forearm from torso */}
        <path
          d={worldForearmPath}
          fill={castShadowColor}
          transform={`translate(${(rawShadowDx * 1.1).toFixed(2)}, ${(shadowDy * 1.1).toFixed(2)})`}
          opacity="0.34"
        />
        <path d={worldForearmPath} fill={skinColor} stroke={rimOutline} strokeWidth="0.65" />
        <path d={worldForearmPath} fill={`url(#${forearmGradId})`} />
        {/* Seamless elbow skin joint cap bridging upper arm & forearm with zero gap or crease seam */}
        {!hasElbowSleeve && (
          <>
            <circle
              cx={worldElbow.x.toFixed(2)}
              cy={worldElbow.y.toFixed(2)}
              r={(lowerR0 * 0.99).toFixed(2)}
              fill={skinColor}
            />
            <circle
              cx={worldElbow.x.toFixed(2)}
              cy={worldElbow.y.toFixed(2)}
              r={(lowerR0 * 0.99).toFixed(2)}
              fill={`url(#${forearmGradId})`}
            />
          </>
        )}

        {/* Seamless anatomical wrist condyle bridge preventing pinch/kink gaps when flexing or rotating wrist */}
        <circle
          cx={state.x.toFixed(2)}
          cy={state.y.toFixed(2)}
          r={(lowerR1 * 1.03).toFixed(2)}
          fill={skinColor}
        />
        <circle
          cx={state.x.toFixed(2)}
          cy={state.y.toFixed(2)}
          r={(lowerR1 * 1.03).toFixed(2)}
          fill={`url(#${forearmGradId})`}
        />

        {/* Optional inner dress-shirt cuff peeking past blazer/suit sleeve */}
        {innerCuff && (
          <path
            d={innerCuff.path}
            fill={clothingStyle === 'suit-tie' ? '#F3F5F8' : shirtSecondaryColor}
            stroke="rgba(0,0,0,0.22)"
            strokeWidth="0.8"
          />
        )}

        {/* Forearm sleeve matching the selected clothing style */}
        {worldSleeve && (
          <g>
            <path
              d={worldSleeve.hemPath}
              stroke="rgba(35, 14, 10, 0.26)"
              strokeWidth="3.0"
              strokeLinecap="round"
              fill="none"
            />
            <path d={worldSleeve.path} fill={shirtColor} />
            {effectivePatternUrl && (
              <path
                d={worldSleeve.path}
                fill={effectivePatternUrl}
                opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.86'}
              />
            )}
            <path d={worldSleeve.path} fill={`url(#${uid}-shirtShade)`} opacity="0.72" />
            {hasElbowSleeve && (
              <>
                <circle
                  cx={worldElbow.x.toFixed(2)}
                  cy={worldElbow.y.toFixed(2)}
                  r={elbowSleeveR.toFixed(2)}
                  fill={shirtColor}
                />
                {effectivePatternUrl && (
                  <circle
                    cx={worldElbow.x.toFixed(2)}
                    cy={worldElbow.y.toFixed(2)}
                    r={elbowSleeveR.toFixed(2)}
                    fill={effectivePatternUrl}
                    opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.86'}
                  />
                )}
                <circle
                  cx={worldElbow.x.toFixed(2)}
                  cy={worldElbow.y.toFixed(2)}
                  r={elbowSleeveR.toFixed(2)}
                  fill={`url(#${uid}-shirtShade)`}
                  opacity="0.72"
                />
              </>
            )}
            {clothingStyle === 'dark-goth-dress' ? (
              <path
                d={worldSleeve.hemPath}
                stroke="#0D0B12"
                strokeWidth="2.8"
                strokeDasharray="2.2 1.8"
                strokeLinecap="round"
                fill="none"
              />
            ) : (
              <>
                <path
                  d={worldSleeve.hemPath}
                  stroke="rgba(0, 0, 0, 0.28)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d={worldSleeve.hemPath}
                  stroke="rgba(255, 255, 255, 0.16)"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            )}
          </g>
        )}
      </g>

      {/* Wrist-pivoted articulated hand (always 100% opaque while active so hands never fade/vanish on waist handoff) */}
      <g
        transform={`translate(${state.x.toFixed(2)} ${state.y.toFixed(2)}) rotate(${state.rotate.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`}
      >
        {/* Subtle anatomical wrist creases & flexor tendon contour */}
        <ellipse cx="0" cy="1.0" rx="8.6" ry="2.6" fill={aoBetweenFingers} opacity="0.28" />
        <path
          d="M -6.8,1.8 C -2.0,3.4 2.0,3.4 6.8,1.8"
          stroke={softCreaseStroke}
          strokeWidth="0.82"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M -2.2,4.5 L -1.8,0.2 M 1.8,4.6 L 1.6,0.3"
          stroke={ridgeHighlight}
          strokeWidth="0.95"
          strokeLinecap="round"
          fill="none"
          opacity="0.55"
        />

      {/* Wrist-pivoted articulated hand with biomechanically natural wrist deviation */}
      <g transform={`rotate(${clampedWristWave.toFixed(2)} 0 0)`}>
        {state.handMode === 'cupped-side' ? (
          /* ============================================================================
             ANATOMICAL CUPPED SIDE HAND ("concha de lado" — LAYER 1: BEHIND BURGER):
             Forearm arrives horizontally from the right (rotate ≈ -90°):
               +Y = right (wrist/forearm), -Y = left (under & past burger),
               +X = up (curling up around burger), -X = down (palm heel underside).
             Layer 1 renders ONLY the wrist, cupped palm cradle, and 4 fingers wrapping
             around the left side of the burger. The SINGLE front thumb ("dedão") is
             rendered in Layer 3 (HandForegroundOverlay) in front of the burger so
             every digit exists exactly once with true 3D occlusion.
             ============================================================================ */
          <g>
            {/* Soft cast shadow behind cupped hand */}
            <g
              transform={`translate(${(shadowDx * 0.85).toFixed(2)}, ${(shadowDy * 0.85).toFixed(2)})`}
              opacity="0.38"
            >
              <path
                d="M -8.6,1.6 C -11.4,-8.0 -11.6,-21.5 -9.4,-33.5 C -7.0,-44.0 0.5,-51.5 11.5,-54.8 C 19.5,-57.0 24.8,-53.5 23.0,-48.0 C 16.5,-44.5 9.5,-38.0 7.2,-27.0 C 6.2,-17.5 7.5,-7.5 8.6,1.6 Q 0,3.6 -8.6,1.6 Z"
                fill={castShadowColor}
              />
            </g>

            {/* 4 Staggered Anatomical Fingers (Index -> Middle -> Ring -> Pinky) curving UP around the left side of the burger */}
            <g>
              {/* Index Finger (highest/furthest up-left, cradling lower patty & upper bun rim) */}
              <path
                d="M 4.5,-38.0 C 10.6,-45.0 18.2,-50.6 24.4,-54.8 C 27.4,-56.6 26.6,-61.6 22.8,-60.8 C 14.8,-59.0 6.4,-52.6 -0.8,-44.2 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.64"
                strokeLinejoin="round"
              />
              <path
                d="M 4.5,-38.0 C 10.6,-45.0 18.2,-50.6 24.4,-54.8 C 27.4,-56.6 26.6,-61.6 22.8,-60.8 C 14.8,-59.0 6.4,-52.6 -0.8,-44.2 Z"
                fill={`url(#${fingerGradId})`}
                opacity="0.78"
              />
              <path
                d="M 15.2,-52.4 Q 16.6,-55.4 14.8,-58.0"
                stroke={softCreaseStroke}
                strokeWidth="0.75"
                strokeLinecap="round"
                fill="none"
              />

              {/* Middle Finger (longest, curving around the widest left contour of the bottom bun) */}
              <path
                d="M 0.2,-37.5 C 5.8,-44.8 13.0,-51.2 19.8,-56.4 C 22.8,-58.6 21.4,-63.6 17.4,-62.2 C 9.6,-59.4 1.4,-52.4 -4.6,-42.6 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.64"
                strokeLinejoin="round"
              />
              <path
                d="M 0.2,-37.5 C 5.8,-44.8 13.0,-51.2 19.8,-56.4 C 22.8,-58.6 21.4,-63.6 17.4,-62.2 C 9.6,-59.4 1.4,-52.4 -4.6,-42.6 Z"
                fill={`url(#${fingerGradId})`}
                opacity="0.82"
              />
              <path
                d="M 10.8,-53.8 Q 12.0,-56.8 10.0,-59.2"
                stroke={softCreaseStroke}
                strokeWidth="0.75"
                strokeLinecap="round"
                fill="none"
              />

              {/* Ring Finger (nestled right beneath middle, hugging lower-left bun curve) */}
              <path
                d="M -3.4,-35.6 C 1.4,-42.4 7.6,-49.0 13.4,-54.2 C 16.2,-56.6 14.2,-61.2 10.4,-59.6 C 3.6,-56.6 -3.2,-49.6 -7.6,-40.2 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.64"
                strokeLinejoin="round"
              />
              <path
                d="M -3.4,-35.6 C 1.4,-42.4 7.6,-49.0 13.4,-54.2 C 16.2,-56.6 14.2,-61.2 10.4,-59.6 C 3.6,-56.6 -3.2,-49.6 -7.6,-40.2 Z"
                fill={`url(#${gradId})`}
                opacity="0.76"
              />
              <path
                d="M 5.6,-51.2 Q 6.6,-54.0 4.8,-56.2"
                stroke={softCreaseStroke}
                strokeWidth="0.72"
                strokeLinecap="round"
                fill="none"
              />

              {/* Pinky Finger (shortest & lowest, tucking cleanly under the bottom-left edge of the deli paper) */}
              <path
                d="M -6.4,-32.0 C -2.6,-38.0 2.0,-44.2 6.8,-49.2 C 9.2,-51.6 6.8,-55.8 3.6,-54.0 C -2.4,-50.8 -7.4,-44.4 -9.8,-36.0 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.62"
                strokeLinejoin="round"
              />
              <path
                d="M -6.4,-32.0 C -2.6,-38.0 2.0,-44.2 6.8,-49.2 C 9.2,-51.6 6.8,-55.8 3.6,-54.0 C -2.4,-50.8 -7.4,-44.4 -9.8,-36.0 Z"
                fill={`url(#${gradId})`}
                opacity="0.72"
              />
            </g>

            {/* Sculpted horizontal cupped palm ("concha") extending continuously out of the wrist underneath the burger */}
            <path
              d="M -8.6,1.8 C -11.2,-8.0 -11.6,-21.8 -9.4,-33.5 C -8.0,-40.2 -3.0,-44.2 3.2,-43.2 C 7.6,-42.4 9.2,-36.8 8.0,-29.2 C 6.6,-19.8 7.6,-8.8 8.6,1.8 Q 0,3.8 -8.6,1.8 Z"
              fill={skinColor}
              stroke={rimOutline}
              strokeWidth="0.72"
              strokeLinejoin="round"
            />
            <path
              d="M -8.6,1.8 C -11.2,-8.0 -11.6,-21.8 -9.4,-33.5 C -8.0,-40.2 -3.0,-44.2 3.2,-43.2 C 7.6,-42.4 9.2,-36.8 8.0,-29.2 C 6.6,-19.8 7.6,-8.8 8.6,1.8 Q 0,3.8 -8.6,1.8 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M -8.6,1.8 C -11.2,-8.0 -11.6,-21.8 -9.4,-33.5 C -8.0,-40.2 -3.0,-44.2 3.2,-43.2 C 7.6,-42.4 9.2,-36.8 8.0,-29.2 C 6.6,-19.8 7.6,-8.8 8.6,1.8 Q 0,3.8 -8.6,1.8 Z"
              fill={`url(#${palmVolId})`}
            />

            {/* Deep concave palm hollow shading directly under the burger */}
            <ellipse
              cx="0.8"
              cy="-23.5"
              rx="5.6"
              ry="13.8"
              fill={aoBetweenFingers}
              opacity="0.82"
            />
            {/* Fleshy underside palm heel contour highlight */}
            <path
              d="M -7.6,-3.5 C -9.6,-12.5 -9.8,-23.0 -8.0,-32.0"
              stroke={ridgeHighlight}
              strokeWidth="1.45"
              strokeLinecap="round"
              fill="none"
              opacity="0.58"
            />
          </g>
        ) : state.handMode === 'cupped-tray' ? (
          /* ============================================================================
             ANATOMICAL UPWARD-CUPPED TRAY HAND ("concha" — LAYER 1: BEHIND CHOC BOX):
             Forearm arrives horizontally from the right (rotate ≈ -92°):
               +Y = right (wrist/forearm), -Y = left (supporting bottom of box),
               +X = up (cupping upward toward box base), -X = down (palm underside).
             Layer 1 renders ONLY the wrist, flat-cupped supinated palm base, and
             softly curled distal fingertips supporting the left corner of the box.
             The SINGLE front thumb ("dedão") is rendered in Layer 3 (HandForegroundOverlay)
             pressing cleanly against the front burgundy wall of the box.
             ============================================================================ */
          <g>
            {/* Soft cast shadow behind cupped tray hand */}
            <g
              transform={`translate(${(shadowDx * 0.85).toFixed(2)}, ${(shadowDy * 0.85).toFixed(2)})`}
              opacity="0.36"
            >
              <path
                d="M -8.8,2.0 C -11.4,-9.0 -11.2,-25.5 -8.8,-39.5 C -6.8,-49.5 -0.8,-56.5 6.8,-56.8 C 12.2,-57.0 13.8,-51.0 11.4,-43.5 C 8.4,-33.5 7.2,-17.0 8.8,2.0 Q 0,4.0 -8.8,2.0 Z"
                fill={castShadowColor}
              />
            </g>

            {/* 4 Gently Cupped Fingers extending under the box base & curling softly up the LEFT bottom corner */}
            <g>
              {/* Index & Middle tips gently cradling the upper-left corner underside */}
              <path
                d="M 1.0,-40.5 C 5.2,-46.0 9.6,-51.5 12.2,-55.8 C 13.8,-58.4 10.2,-61.4 7.2,-59.2 C 2.6,-55.8 -2.0,-49.8 -5.0,-42.8 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.62"
                strokeLinejoin="round"
              />
              <path
                d="M 1.0,-40.5 C 5.2,-46.0 9.6,-51.5 12.2,-55.8 C 13.8,-58.4 10.2,-61.4 7.2,-59.2 C 2.6,-55.8 -2.0,-49.8 -5.0,-42.8 Z"
                fill={`url(#${fingerGradId})`}
                opacity="0.76"
              />
              {/* Ring Finger cradling lower-left corner */}
              <path
                d="M -3.2,-39.0 C 0.8,-44.8 4.8,-50.6 7.4,-55.2 C 9.0,-58.0 5.2,-60.6 2.2,-58.2 C -2.6,-54.4 -6.6,-48.0 -8.2,-40.8 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.62"
                strokeLinejoin="round"
              />
              <path
                d="M -3.2,-39.0 C 0.8,-44.8 4.8,-50.6 7.4,-55.2 C 9.0,-58.0 5.2,-60.6 2.2,-58.2 C -2.6,-54.4 -6.6,-48.0 -8.2,-40.8 Z"
                fill={`url(#${gradId})`}
                opacity="0.76"
              />
              {/* Pinky Finger tucking neatly under the front-left bottom edge */}
              <path
                d="M -6.4,-35.5 C -3.2,-41.2 0.2,-46.8 2.6,-51.4 C 4.0,-54.0 0.4,-56.4 -2.2,-53.8 C -6.4,-49.8 -9.4,-43.4 -9.8,-36.8 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.60"
                strokeLinejoin="round"
              />
              <path
                d="M -6.4,-35.5 C -3.2,-41.2 0.2,-46.8 2.6,-51.4 C 4.0,-54.0 0.4,-56.4 -2.2,-53.8 C -6.4,-49.8 -9.4,-43.4 -9.8,-36.8 Z"
                fill={`url(#${gradId})`}
                opacity="0.72"
              />
            </g>

            {/* Sculpted supinated palm cradle directly underneath the flat base of the velvet box */}
            <path
              d="M -8.8,2.0 C -11.4,-9.5 -11.2,-26.0 -8.8,-39.8 C -7.4,-45.2 -2.6,-47.4 2.8,-46.2 C 6.8,-45.2 8.4,-39.5 7.8,-31.5 C 6.8,-20.5 7.4,-9.0 8.8,2.0 Q 0,4.0 -8.8,2.0 Z"
              fill={skinColor}
              stroke={rimOutline}
              strokeWidth="0.72"
              strokeLinejoin="round"
            />
            <path
              d="M -8.8,2.0 C -11.4,-9.5 -11.2,-26.0 -8.8,-39.8 C -7.4,-45.2 -2.6,-47.4 2.8,-46.2 C 6.8,-45.2 8.4,-39.5 7.8,-31.5 C 6.8,-20.5 7.4,-9.0 8.8,2.0 Q 0,4.0 -8.8,2.0 Z"
              fill={`url(#${gradId})`}
            />
            <path
              d="M -8.8,2.0 C -11.4,-9.5 -11.2,-26.0 -8.8,-39.8 C -7.4,-45.2 -2.6,-47.4 2.8,-46.2 C 6.8,-45.2 8.4,-39.5 7.8,-31.5 C 6.8,-20.5 7.4,-9.0 8.8,2.0 Q 0,4.0 -8.8,2.0 Z"
              fill={`url(#${palmVolId})`}
            />

            {/* Soft upward-cupped palm hollow & fleshy heel highlight */}
            <ellipse
              cx="0.6"
              cy="-24.0"
              rx="5.2"
              ry="15.2"
              fill={aoBetweenFingers}
              opacity="0.78"
            />
            <path
              d="M -7.6,-4.0 C -9.6,-14.0 -9.6,-26.0 -7.6,-37.0"
              stroke={ridgeHighlight}
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
              opacity="0.60"
            />
          </g>
        ) : state.handMode === 'dumbbell-grip' ? (
          (() => {
            const plateScale = clamp(sportsDumbbellScale * 1.04, 0.88, 1.68);
            // Keep hex plates solid & volumetric even during the brief bicep-curl supination flip
            const dbCompX = (0.74 + 0.26 * flipSmooth) / Math.max(0.38, flipSmooth);
            const showDbBar = sportsDumbbellsActive;
            const isDorsalGrip = backView >= 0.5;
            // Anchor collars snugly against the edges of the fist while plates grow boldly with weight
            const collarX = 13.8 + clamp((plateScale - 1.0) * 3.0, 0, 2.4);
            const pW = 19.6 * (0.72 + plateScale * 0.28);
            const pH = 13.2 * plateScale;
            const pChX = 4.2 * (0.72 + plateScale * 0.28);
            const pChY = 4.6 * plateScale;
            const faceInX = 3.0 * (0.72 + plateScale * 0.28);
            const faceInY = 3.2 * plateScale;
            const collarW = 3.2;
            const collarH = 9.4 * (0.68 + plateScale * 0.32);
            const shaftR = 3.5 + clamp((plateScale - 1.0) * 1.1, 0, 0.85);
            const pPts = (sign: 1 | -1, insetX = 0, insetY = 0, shiftX = 0, shiftY = 0) => {
              const x0 = sign * (collarX + collarW * 0.55) + shiftX;
              const xOut = x0 + sign * pW;
              const a = sign > 0 ? x0 + insetX : xOut + insetX;
              const b = sign > 0 ? xOut - insetX : x0 - insetX;
              const chx = Math.max(1.2, pChX - insetX * 0.35);
              const topY = -pH + insetY + shiftY;
              const botY = pH - insetY + shiftY;
              const chy = Math.max(1.2, pChY - insetY * 0.35);
              return [
                `${a.toFixed(1)},${(topY + chy).toFixed(1)}`,
                `${(a + chx).toFixed(1)},${topY.toFixed(1)}`,
                `${(b - chx).toFixed(1)},${topY.toFixed(1)}`,
                `${b.toFixed(1)},${(topY + chy).toFixed(1)}`,
                `${b.toFixed(1)},${(botY - chy).toFixed(1)}`,
                `${(b - chx).toFixed(1)},${botY.toFixed(1)}`,
                `${(a + chx).toFixed(1)},${botY.toFixed(1)}`,
                `${a.toFixed(1)},${(botY - chy).toFixed(1)}`,
              ].join(' ');
            };
            const renderDumbbellBar = () => (
              <g transform={`translate(0 -15.5) scale(${dbCompX.toFixed(3)} 1)`}>
                {/* Soft directional shadow behind dumbbell */}
                <g transform={`translate(${(shadowDx * 0.44).toFixed(2)}, ${(shadowDy * 0.52).toFixed(2)})`} opacity="0.34">
                  <polygon points={pPts(-1, -0.3, -0.3)} fill={castShadowColor} />
                  <polygon points={pPts(1, -0.3, -0.3)} fill={castShadowColor} />
                  <rect x={-(collarX + 2)} y={-shaftR} width={(collarX + 2) * 2} height={shaftR * 2} rx="2.4" fill={castShadowColor} />
                </g>

                {/* Rear 3D chamfer depth on heavy rubber hex plates */}
                <polygon points={pPts(-1, -0.8, -0.8, -1.2, 1.3)} fill="#020617" opacity="0.86" />
                <polygon points={pPts(1, -0.8, -0.8, 1.2, 1.3)} fill="#020617" opacity="0.86" />

                {/* Knurled brushed-steel handle shaft snugly proportioned to the gripping hand */}
                <rect
                  x={-(collarX + 2.6)}
                  y={-shaftR}
                  width={(collarX + 2.6) * 2}
                  height={shaftR * 2}
                  rx="2.6"
                  fill={`url(#${uid}-dbShaftGrad)`}
                  stroke="#0F172A"
                  strokeWidth="0.95"
                />
                <line x1={-(collarX + 0.5)} y1={-(shaftR * 0.44)} x2={collarX + 0.5} y2={-(shaftR * 0.44)} stroke="#F1F5F9" strokeWidth="1.15" opacity="0.76" />
                <line x1={-(collarX + 0.5)} y1={shaftR * 0.56} x2={collarX + 0.5} y2={shaftR * 0.56} stroke="#0F172A" strokeWidth="0.9" opacity="0.38" />
                {/* Subtle knurling ring grooves on exposed shaft ends */}
                <path
                  d={`M ${(-collarX + 0.8).toFixed(1)},${(-shaftR + 0.6).toFixed(1)} L ${(-collarX + 0.8).toFixed(1)},${(shaftR - 0.6).toFixed(1)} M ${(collarX - 0.8).toFixed(1)},${(-shaftR + 0.6).toFixed(1)} L ${(collarX - 0.8).toFixed(1)},${(shaftR - 0.6).toFixed(1)}`}
                  stroke="#334155"
                  strokeWidth="0.7"
                  opacity="0.72"
                />

                {/* Left beveled rubber hex plate + recessed matte face + anodized teal locking collar */}
                <polygon points={pPts(-1)} fill={`url(#${uid}-dbPlateGrad)`} stroke="#475569" strokeWidth="1.05" />
                <polygon points={pPts(-1, faceInX, faceInY)} fill={`url(#${uid}-dbPlateFace)`} stroke="#020617" strokeWidth="0.82" opacity="0.96" />
                <rect x={-(collarX + collarW * 0.85)} y={-collarH} width={collarW} height={collarH * 2} rx="1.2" fill="#14B8A6" stroke="#0F766E" strokeWidth="0.6" />
                <line
                  x1={(-(collarX + collarW * 0.55) - pW + pChX).toFixed(1)}
                  y1={(-pH + 1.5).toFixed(1)}
                  x2={(-(collarX + collarW * 0.55) - pChX).toFixed(1)}
                  y2={(-pH + 1.5).toFixed(1)}
                  stroke="#94A3B8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.74"
                />
                <line
                  x1={(-(collarX + collarW * 0.55) - pW + pChX).toFixed(1)}
                  y1={(pH - 1.5).toFixed(1)}
                  x2={(-(collarX + collarW * 0.55) - pChX).toFixed(1)}
                  y2={(pH - 1.5).toFixed(1)}
                  stroke="#020617"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  opacity="0.78"
                />

                {/* Right beveled rubber hex plate + recessed matte face + anodized teal locking collar */}
                <polygon points={pPts(1)} fill={`url(#${uid}-dbPlateGrad)`} stroke="#475569" strokeWidth="1.05" />
                <polygon points={pPts(1, faceInX, faceInY)} fill={`url(#${uid}-dbPlateFace)`} stroke="#020617" strokeWidth="0.82" opacity="0.96" />
                <rect x={collarX - collarW * 0.15} y={-collarH} width={collarW} height={collarH * 2} rx="1.2" fill="#14B8A6" stroke="#0F766E" strokeWidth="0.6" />
                <line
                  x1={(collarX + collarW * 0.55 + pChX).toFixed(1)}
                  y1={(-pH + 1.5).toFixed(1)}
                  x2={(collarX + collarW * 0.55 + pW - pChX).toFixed(1)}
                  y2={(-pH + 1.5).toFixed(1)}
                  stroke="#94A3B8"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  opacity="0.74"
                />
                <line
                  x1={(collarX + collarW * 0.55 + pChX).toFixed(1)}
                  y1={(pH - 1.5).toFixed(1)}
                  x2={(collarX + collarW * 0.55 + pW - pChX).toFixed(1)}
                  y2={(pH - 1.5).toFixed(1)}
                  stroke="#020617"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  opacity="0.78"
                />

                {/* Subtle contact shadow where fist meets inner shaft collars */}
                <ellipse cx={-13.2} cy="0.2" rx="1.7" ry={shaftR} fill="#020617" opacity="0.34" />
                <ellipse cx={13.2} cy="0.2" rx="1.7" ry={shaftR} fill="#020617" opacity="0.34" />
              </g>
            );

            if (isDorsalGrip) {
              /* DORSAL (KNUCKLE-FACING) DUMBBELL GRIP: lateral-raise, front-raise, bottom of bicep-curl */
              const dorsalBackPath =
                'M -9.2,2.4 C -13.0,-3.2 -15.0,-10.2 -13.8,-19.8 C -12.8,-22.8 -8.8,-23.8 -3.4,-24.2 C 2.0,-24.5 7.4,-23.4 12.2,-20.6 C 14.2,-18.8 14.8,-11.0 13.0,-3.4 C 11.8,0.4 10.6,1.6 9.0,2.4 Q 0,4.2 -9.2,2.4 Z';
              return (
                <g>
                  {/* Soft cast shadow behind dorsal fist */}
                  <path
                    d={dorsalBackPath}
                    fill={castShadowColor}
                    transform={`translate(${(shadowDx * 0.7).toFixed(2)}, ${(shadowDy * 0.7).toFixed(2)})`}
                    opacity="0.44"
                  />
                  {/* Tucked fingertips peeking slightly behind the distal edge of the steel handle */}
                  <g>
                    {[
                      { x: -9.8, w: 3.1, y: -22.2 },
                      { x: -3.4, w: 3.25, y: -23.0 },
                      { x: 3.2, w: 3.1, y: -22.6 },
                      { x: 9.2, w: 2.65, y: -21.2 },
                    ].map((fg, i) => (
                      <ellipse
                        key={`dtip-${i}`}
                        cx={fg.x}
                        cy={fg.y}
                        rx={fg.w}
                        ry="2.6"
                        fill={skinColor}
                        stroke={rimOutline}
                        strokeWidth="0.65"
                      />
                    ))}
                  </g>

                  {/* MIDDLE: 3D Rubber Hex Dumbbell passing cleanly straight through the fist */}
                  {showDbBar && renderDumbbellBar()}

                  {/* FRONT: Continuous wrist -> dorsum -> 4 sculpted knuckles gripping the handle */}
                  <path d={dorsalBackPath} fill={skinColor} stroke={rimOutline} strokeWidth="0.72" />
                  <path d={dorsalBackPath} fill={`url(#${gradId})`} />
                  <path d={dorsalBackPath} fill={`url(#${palmVolId})`} />

                  {/* Subtle radial thumb base wrapping snugly below the left edge of the bar */}
                  <path
                    d="M -11.4,-1.8 C -15.4,-5.4 -16.2,-11.4 -13.6,-15.8 C -12.6,-17.4 -10.8,-17.0 -10.6,-14.8 C -10.4,-10.8 -10.2,-6.0 -9.0,-1.8 Z"
                    fill={skinColor}
                    stroke={rimOutline}
                    strokeWidth="0.70"
                  />
                  <path
                    d="M -11.4,-1.8 C -15.4,-5.4 -16.2,-11.4 -13.6,-15.8 C -12.6,-17.4 -10.8,-17.0 -10.6,-14.8 C -10.4,-10.8 -10.2,-6.0 -9.0,-1.8 Z"
                    fill={`url(#${fingerGradId})`}
                  />
                  <path
                    d="M -13.8,-12.8 Q -13.8,-8.8 -12.0,-4.8"
                    stroke={ridgeHighlight}
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Wrapped dorsal finger ridges over the top of the handle */}
                  {[
                    { x0: -12.8, x1: -6.8, yTop: -23.0, yBot: -13.6, kx: -9.8, ky: -19.8 },
                    { x0: -6.5, x1: 0.1, yTop: -24.0, yBot: -13.8, kx: -3.2, ky: -20.6 },
                    { x0: 0.3, x1: 6.6, yTop: -23.6, yBot: -13.8, kx: 3.4, ky: -20.2 },
                    { x0: 6.8, x1: 12.6, yTop: -21.8, yBot: -13.4, kx: 9.7, ky: -18.8 },
                  ].map((f, i) => (
                    <g key={`dkn-${i}`}>
                      <path
                        d={`M ${f.x0},${f.yBot} C ${f.x0 - 0.3},${f.yTop + 2.4} ${f.x0 + 0.6},${f.yTop} ${(f.x0 + f.x1) * 0.5},${f.yTop} C ${f.x1 - 0.6},${f.yTop} ${f.x1 + 0.3},${f.yTop + 2.4} ${f.x1},${f.yBot} C ${(f.x1 + f.x0) * 0.5},${f.yBot + 1.2} ${(f.x1 + f.x0) * 0.5},${f.yBot + 1.2} ${f.x0},${f.yBot} Z`}
                        fill={skinColor}
                        stroke={rimOutline}
                        strokeWidth="0.62"
                        strokeLinejoin="round"
                      />
                      <path
                        d={`M ${f.x0},${f.yBot} C ${f.x0 - 0.3},${f.yTop + 2.4} ${f.x0 + 0.6},${f.yTop} ${(f.x0 + f.x1) * 0.5},${f.yTop} C ${f.x1 - 0.6},${f.yTop} ${f.x1 + 0.3},${f.yTop + 2.4} ${f.x1},${f.yBot} Z`}
                        fill={`url(#${fingerGradId})`}
                      />
                      <ellipse cx={f.kx} cy={f.ky} rx="2.35" ry="1.45" fill={padHighlight} opacity="0.72" />
                      <path
                        d={`M ${f.x0 + 1.0},${f.yTop + 1.8} Q ${f.kx},${f.yTop + 0.9} ${f.x1 - 1.0},${f.yTop + 1.8}`}
                        stroke={softCreaseStroke}
                        strokeWidth="0.75"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </g>
                  ))}

                  {/* Extensor tendon highlights & subtle valley AO on back of hand */}
                  <path
                    d="M -7.6,-15.0 C -6.8,-9.2 -5.8,-4.5 -4.8,-0.2 M -1.2,-15.6 C -0.9,-9.4 -0.6,-4.4 -0.4,0.2 M 5.2,-15.2 C 4.8,-9.2 4.2,-4.4 3.6,-0.2"
                    stroke="rgba(255, 250, 245, 0.25)"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d="M -4.2,-14.6 C -3.8,-9.2 -3.2,-4.8 -2.8,-1.0 M 2.4,-14.6 C 2.1,-9.2 1.8,-4.8 1.4,-1.0 M 8.0,-13.6 C 7.6,-8.6 7.0,-4.6 6.2,-1.2"
                    stroke={aoBetweenFingers}
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.50"
                  />
                  {/* Subtle grip contact shadow directly under the wrapped knuckles */}
                  <path
                    d="M -13.0,-12.8 Q 0,-11.0 13.0,-12.8"
                    stroke={foldShadowColor}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    fill="none"
                    opacity="0.28"
                  />
                </g>
              );
            }

            /* PALM-FACING DUMBBELL GRIP: overhead-press, dumbbell-squat, top of bicep-curl */
            const palmCradlePath =
              'M -9.2,2.4 C -13.0,-3.0 -14.8,-9.6 -14.2,-16.8 C -13.6,-20.6 -9.4,-22.4 0.0,-22.4 C 9.4,-22.4 13.6,-20.6 14.2,-16.8 C 14.8,-9.6 13.0,-3.0 9.0,2.4 Q 0,4.2 -9.2,2.4 Z';
            return (
              <g>
                {/* Soft cast shadow behind palm & lower wrist */}
                <path
                  d={palmCradlePath}
                  fill={castShadowColor}
                  transform={`translate(${(shadowDx * 0.65).toFixed(2)}, ${(shadowDy * 0.65).toFixed(2)})`}
                  opacity="0.44"
                />

                {/* BACK: Seamless anatomical palm cradle connected directly to wrist */}
                <path d={palmCradlePath} fill={skinColor} stroke={rimOutline} strokeWidth="0.72" />
                <path d={palmCradlePath} fill={`url(#${gradId})`} />
                <path d={palmCradlePath} fill={`url(#${palmVolId})`} />
                {/* Warm lower hypothenar & thenar mounds + palmar heel crease */}
                <ellipse cx="8.6" cy="-7.6" rx="3.8" ry="5.6" transform="rotate(12 8.6 -7.6)" fill={padHighlight} opacity="0.62" />
                <ellipse cx="-7.8" cy="-6.2" rx="4.6" ry="5.6" transform="rotate(-16 -7.8 -6.2)" fill={padHighlight} opacity="0.68" />
                <path
                  d="M -11.8,-11.0 Q 0,-9.2 12.2,-11.2"
                  stroke={foldShadowColor}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.42"
                />

                {/* MIDDLE: 3D Rubber Hex Dumbbell seated inside the palm cradle */}
                {showDbBar && renderDumbbellBar()}

                {/* Soft contact shadow cast by curled fingers into palm crease below steel bar */}
                <ellipse cx="0" cy="-9.6" rx="12.6" ry="2.4" fill={foldShadowColor} opacity="0.48" />

                {/* FRONT: 4 snug, sculpted curved fingers wrapping cleanly over the top & down across the bar */}
                <g>
                  {[
                    { x0: -13.3, x1: -6.5, yTop: -24.6, yBot: -10.4, mx: -9.9 },
                    { x0: -6.7, x1: 0.4, yTop: -25.8, yBot: -9.2, mx: -3.15 },
                    { x0: 0.2, x1: 7.0, yTop: -25.2, yBot: -9.7, mx: 3.6 },
                    { x0: 6.8, x1: 13.0, yTop: -23.0, yBot: -11.2, mx: 9.9 },
                  ].map((f, i) => (
                    <g key={`pfg-${i}`}>
                      {/* Outer curved finger silhouette packed tightly so steel bar never leaks through gaps */}
                      <path
                        d={`M ${f.x0},${f.yBot + 0.1} C ${f.x0 - 0.5},${f.yTop + 4.8} ${f.x0 + 0.2},${f.yTop} ${f.mx},${f.yTop} C ${f.x1 - 0.2},${f.yTop} ${f.x1 + 0.5},${f.yTop + 4.8} ${f.x1},${f.yBot + 0.1} C ${f.x1 - 0.6},${f.yBot + 2.4} ${f.x0 + 0.6},${f.yBot + 2.4} ${f.x0},${f.yBot + 0.1} Z`}
                        fill={skinColor}
                        stroke={rimOutline}
                        strokeWidth="0.72"
                        strokeLinejoin="round"
                      />
                      {/* Cylindrical finger volume + world-light shading */}
                      <path
                        d={`M ${f.x0},${f.yBot + 0.1} C ${f.x0 - 0.5},${f.yTop + 4.8} ${f.x0 + 0.2},${f.yTop} ${f.mx},${f.yTop} C ${f.x1 - 0.2},${f.yTop} ${f.x1 + 0.5},${f.yTop + 4.8} ${f.x1},${f.yBot + 0.1} C ${f.x1 - 0.6},${f.yBot + 2.4} ${f.x0 + 0.6},${f.yBot + 2.4} ${f.x0},${f.yBot + 0.1} Z`}
                        fill={`url(#${fingerGradId})`}
                      />
                      <path
                        d={`M ${f.x0},${f.yBot + 0.1} C ${f.x0 - 0.5},${f.yTop + 4.8} ${f.x0 + 0.2},${f.yTop} ${f.mx},${f.yTop} C ${f.x1 - 0.2},${f.yTop} ${f.x1 + 0.5},${f.yTop + 4.8} ${f.x1},${f.yBot + 0.1} C ${f.x1 - 0.6},${f.yBot + 2.4} ${f.x0 + 0.6},${f.yBot + 2.4} ${f.x0},${f.yBot + 0.1} Z`}
                        fill={`url(#${gradId})`}
                        opacity="0.54"
                      />
                      {/* Upper PIP knuckle arch highlight wrapping over the top of the handle */}
                      <ellipse cx={f.mx} cy={f.yTop + 3.4} rx={(f.x1 - f.x0) * 0.36} ry="1.9" fill={padHighlight} opacity="0.82" />
                      {/* Cylindrical highlight ridge */}
                      <path
                        d={`M ${(f.mx + cylHighlightOffset * 0.6).toFixed(2)},${(f.yTop + 3.8).toFixed(2)} L ${(f.mx + cylHighlightOffset * 0.5).toFixed(2)},${(f.yBot - 1.8).toFixed(2)}`}
                        stroke={ridgeHighlight}
                        strokeWidth="1.15"
                        strokeLinecap="round"
                        fill="none"
                      />
                      {/* DIP joint crease hugging the front curve of the cylindrical bar */}
                      <path
                        d={`M ${(f.x0 + 1.0).toFixed(2)},${(f.yBot - 4.6).toFixed(2)} Q ${f.mx.toFixed(2)},${(f.yBot - 3.3).toFixed(2)} ${(f.x1 - 1.0).toFixed(2)},${(f.yBot - 4.6).toFixed(2)}`}
                        stroke={softCreaseStroke}
                        strokeWidth="0.85"
                        strokeLinecap="round"
                        fill="none"
                      />
                      {/* Natural tucked fingertip pad fold pressing into palm crease (no inverted flat nails) */}
                      <path
                        d={`M ${(f.x0 + 1.2).toFixed(2)},${(f.yBot + 0.5).toFixed(2)} Q ${f.mx.toFixed(2)},${(f.yBot + 2.1).toFixed(2)} ${(f.x1 - 1.2).toFixed(2)},${(f.yBot + 0.5).toFixed(2)}`}
                        stroke={foldShadowColor}
                        strokeWidth="1.1"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.42"
                      />
                    </g>
                  ))}

                  {/* Soft inter-finger ambient occlusion lines */}
                  <path
                    d="M -6.6,-23.0 L -6.6,-10.2 M 0.3,-24.0 L 0.3,-9.6 M 6.9,-22.6 L 6.9,-10.8"
                    stroke={aoBetweenFingers}
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    opacity="0.58"
                  />

                  {/* Broad radial thenar mound & locking opposing thumb clamping firmly across curled index & middle */}
                  <g>
                    {/* Soft cast shadow beneath locking thumb onto curled index & middle fingers */}
                    <path
                      d="M -13.2,-1.6 C -15.4,-6.8 -13.8,-12.4 -9.4,-14.0 C -5.8,-15.2 -1.8,-14.4 0.6,-12.2 C 2.2,-10.6 1.4,-7.8 -0.8,-7.0 C -4.6,-5.8 -7.8,-6.4 -9.6,-5.0 C -11.0,-3.8 -11.6,-2.2 -12.2,-1.0 Z"
                      fill={foldShadowColor}
                      transform="translate(0.7, 1.6)"
                      opacity="0.56"
                    />
                    <path
                      d="M -13.0,-1.8 C -15.2,-7.0 -13.8,-12.6 -9.4,-14.2 C -5.8,-15.4 -1.6,-14.6 0.8,-12.4 C 2.4,-10.8 1.6,-8.0 -0.6,-7.2 C -4.4,-6.0 -7.8,-6.6 -9.6,-5.2 C -11.0,-4.0 -11.2,-2.4 -11.2,-0.8 Z"
                      fill={skinColor}
                      stroke={rimOutline}
                      strokeWidth="0.78"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M -13.0,-1.8 C -15.2,-7.0 -13.8,-12.6 -9.4,-14.2 C -5.8,-15.4 -1.6,-14.6 0.8,-12.4 C 2.4,-10.8 1.6,-8.0 -0.6,-7.2 C -4.4,-6.0 -7.8,-6.6 -9.6,-5.2 C -11.0,-4.0 -11.2,-2.4 -11.2,-0.8 Z"
                      fill={`url(#${fingerGradId})`}
                    />
                    <path
                      d="M -13.0,-1.8 C -15.2,-7.0 -13.8,-12.6 -9.4,-14.2 C -5.8,-15.4 -1.6,-14.6 0.8,-12.4 C 2.4,-10.8 1.6,-8.0 -0.6,-7.2 C -4.4,-6.0 -7.8,-6.6 -9.6,-5.2 C -11.0,-4.0 -11.2,-2.4 -11.2,-0.8 Z"
                      fill={`url(#${gradId})`}
                      opacity="0.50"
                    />
                    {/* Warm specular ridge & IP joint crease on locking thumb */}
                    <path
                      d="M -11.6,-7.2 Q -8.0,-12.8 -1.4,-11.8"
                      stroke={ridgeHighlight}
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M -7.6,-12.8 Q -6.8,-9.8 -7.8,-7.4"
                      stroke={creaseStroke}
                      strokeWidth="0.9"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.68"
                    />
                    {/* Side-profile rounded thumb tip highlight & subtle nail edge facing slightly away */}
                    <ellipse cx="-0.9" cy="-10.2" rx="1.9" ry="1.4" transform="rotate(-14 -0.9 -10.2)" fill={padHighlight} opacity="0.72" />
                    {/* Seamless lower thenar muscle web blending into wrist heel */}
                    <path
                      d="M -10.8,-2.4 Q -8.0,-4.4 -6.0,-6.8"
                      stroke={creaseStroke}
                      strokeWidth="0.88"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.48"
                    />
                  </g>
                </g>
              </g>
            );
          })()
        ) : (
          <>
        {/* Layer 1: Lightweight soft 2-pass vector cast shadow separating the hand cleanly from face/hair/body */}
        <g
          transform={`translate(${(shadowDx * 1.4).toFixed(2)}, ${(shadowDy * 1.4).toFixed(2)})`}
          opacity="0.32"
        >
          <path d={palmPath} fill={castShadowColor} />
          {computedFingers.map((f) => (
            <React.Fragment key={`sh-far-${f.spec.key}`}>
              {f.fullExtendedPath ? (
                <path d={f.fullExtendedPath} fill={castShadowColor} />
              ) : (
                <>
                  <path d={f.proximalPath} fill={castShadowColor} />
                  <path d={f.distalPath} fill={castShadowColor} />
                </>
              )}
            </React.Fragment>
          ))}
          <path d={thumbSeg1Path} fill={castShadowColor} />
          <path d={thumbSeg2Path} fill={castShadowColor} />
        </g>
        <g
          transform={`translate(${(shadowDx * 0.65).toFixed(2)}, ${(shadowDy * 0.65).toFixed(2)})`}
          opacity="0.58"
        >
          <path d={palmPath} fill={castShadowColor} />
          {computedFingers.map((f) => (
            <React.Fragment key={`sh-${f.spec.key}`}>
              {f.fullExtendedPath ? (
                <path d={f.fullExtendedPath} fill={castShadowColor} />
              ) : (
                <>
                  <path d={f.proximalPath} fill={castShadowColor} />
                  <path d={f.distalPath} fill={castShadowColor} />
                </>
              )}
            </React.Fragment>
          ))}
          <path d={thumbSeg1Path} fill={castShadowColor} />
          <path d={thumbSeg2Path} fill={castShadowColor} />
        </g>

        {/* Layer 2: Extended & proximal finger segments with cylindrical volume shading + AO + delicate feminine nails */}
        {computedFingers.map((f) => (
          <g key={`back-${f.spec.key}`}>
            {f.fullExtendedPath ? (
              <>
                {/* Open-palm feminine manicured almond free-edge peeking cleanly behind the fingertip */}
                {!isMale && backView <= 0.45 && renderFeminineNail(f.p2x, f.p2y, f.tipAngleDeg, f.spec.w2, false)}
                <path
                  d={f.fullExtendedPath}
                  fill={skinColor}
                  stroke={rimOutline}
                  strokeWidth={isMale ? '0.68' : '0.58'}
                />
                <path d={f.fullExtendedPath} fill={`url(#${fingerGradId})`} />
                <path d={f.fullExtendedPath} fill={`url(#${gradId})`} opacity="0.58" />
                {/* Soft cylindrical specular highlight running along the lit side of each finger */}
                <path
                  d={`M ${(f.p0x + cylHighlightOffset).toFixed(2)},${(f.p0y - 3.0).toFixed(2)} Q ${(f.p1x + cylHighlightOffset).toFixed(2)},${f.p1y.toFixed(2)} ${(f.p2x + cylHighlightOffset * 0.7).toFixed(2)},${(f.p2y + 3.2).toFixed(2)}`}
                  stroke={ridgeHighlight}
                  strokeWidth={(f.spec.w1 * 0.45).toFixed(2)}
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Knuckle / PIP crease */}
                <path
                  d={f.creasePath}
                  stroke={softCreaseStroke}
                  strokeWidth={isMale ? '0.92' : '0.78'}
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Subtle knuckle base shadow where finger joins palm */}
                <ellipse
                  cx={f.p0x.toFixed(2)}
                  cy={(f.p0y - 0.6).toFixed(2)}
                  rx={(f.spec.w0 * 0.85).toFixed(2)}
                  ry="2.2"
                  fill={aoBetweenFingers}
                  opacity="0.42"
                />
                {/* Sculpted manicured almond nail (dorsal feminine) OR natural nail/pad highlight */}
                {!isMale && backView > 0.45 ? (
                  renderFeminineNail(f.p2x, f.p2y, f.tipAngleDeg, f.spec.w2, true)
                ) : (
                  <ellipse
                    cx={f.p2x.toFixed(2)}
                    cy={f.p2y.toFixed(2)}
                    rx={(f.spec.w2 * 0.68).toFixed(2)}
                    ry={(f.spec.w2 * 0.98).toFixed(2)}
                    transform={`rotate(${f.tipAngleDeg.toFixed(1)} ${f.p2x.toFixed(2)} ${f.p2y.toFixed(2)})`}
                    fill={backView > 0.45 ? nailFill : padHighlight}
                    stroke={backView > 0.45 ? nailRim : 'none'}
                    strokeWidth={backView > 0.45 ? '0.45' : '0'}
                  />
                )}
              </>
            ) : (
              <>
                <path
                  d={f.proximalPath}
                  fill={skinColor}
                  stroke={rimOutline}
                  strokeWidth={isMale ? '0.68' : '0.58'}
                />
                <path d={f.proximalPath} fill={`url(#${fingerGradId})`} />
                <path d={f.proximalPath} fill={`url(#${gradId})`} opacity="0.58" />
                {f.distalInFront && backView > 0.55 && (
                  /* Dorsal folded knuckle dome when viewed from behind (fingers curl away behind palm) */
                  <ellipse
                    cx={f.p1x.toFixed(2)}
                    cy={(f.p1y + 0.6).toFixed(2)}
                    rx={(f.spec.w1 * 0.96).toFixed(2)}
                    ry={(f.spec.w1 * 0.72).toFixed(2)}
                    fill={padHighlight}
                    opacity="0.72"
                  />
                )}
                {!f.distalInFront && (
                  <>
                    {!isMale && backView <= 0.45 && renderFeminineNail(f.p2x, f.p2y, f.tipAngleDeg, f.spec.w2, false)}
                    <path
                      d={f.distalPath}
                      fill={skinColor}
                      stroke={rimOutline}
                      strokeWidth={isMale ? '0.68' : '0.58'}
                    />
                    <path d={f.distalPath} fill={`url(#${fingerGradId})`} />
                    <path d={f.distalPath} fill={`url(#${gradId})`} opacity="0.58" />
                    <path
                      d={`M ${(f.p1x + cylHighlightOffset).toFixed(2)},${f.p1y.toFixed(2)} L ${(f.p2x + cylHighlightOffset * 0.7).toFixed(2)},${(f.p2y + 1.8).toFixed(2)}`}
                      stroke={ridgeHighlight}
                      strokeWidth={(f.spec.w2 * 0.42).toFixed(2)}
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d={f.creasePath}
                      stroke={creaseStroke}
                      strokeWidth={isMale ? '0.95' : '0.80'}
                      strokeLinecap="round"
                      fill="none"
                    />
                    {!isMale && backView > 0.45 ? (
                      renderFeminineNail(f.p2x, f.p2y, f.tipAngleDeg, f.spec.w2, true)
                    ) : (
                      <ellipse
                        cx={f.p2x.toFixed(2)}
                        cy={f.p2y.toFixed(2)}
                        rx={(f.spec.w2 * 0.66).toFixed(2)}
                        ry={(f.spec.w2 * 0.90).toFixed(2)}
                        transform={`rotate(${f.tipAngleDeg.toFixed(1)} ${f.p2x.toFixed(2)} ${f.p2y.toFixed(2)})`}
                        fill={backView > 0.45 ? nailFill : padHighlight}
                        stroke={backView > 0.45 ? nailRim : 'none'}
                        strokeWidth={backView > 0.45 ? '0.45' : '0'}
                      />
                    )}
                  </>
                )}
              </>
            )}
          </g>
        ))}

        {/* When showing dorsal back-of-hand (dorso, backView > 0.55), the thumb naturally sits along the radial edge with a sculpted first dorsal web */}
        {backView > 0.55 && (
          <g>
            {/* First dorsal web smoothly bridging abducted thumb metacarpal into the radial index base */}
            {oppose < 0.35 && thumbAngle1Deg < -26 && (
              <path
                d={`M ${(thumbBaseX + 2.2).toFixed(2)},${(thumbBaseY - 1.2).toFixed(2)} Q ${(thMidX * 0.45 + thumbBaseX * 0.55 + 2.8).toFixed(2)},${(thMidY * 0.55 + thumbBaseY * 0.45 - 3.6).toFixed(2)} -11.4,-24.6 L -8.6,-21.4 L ${(thumbBaseX + 3.4).toFixed(2)},${(thumbBaseY + 2.0).toFixed(2)} Z`}
                fill={skinColor}
              />
            )}
            {oppose < 0.35 && thumbAngle1Deg < -26 && (
              <path
                d={`M ${(thMidX + 1.2).toFixed(2)},${(thMidY + 1.0).toFixed(2)} Q ${(thMidX * 0.42 + thumbBaseX * 0.58 + 2.4).toFixed(2)},${(thMidY * 0.52 + thumbBaseY * 0.48 - 3.4).toFixed(2)} -11.6,-24.4`}
                stroke={rimOutline}
                strokeWidth="0.58"
                strokeLinecap="round"
                fill="none"
              />
            )}
            <path d={thumbSeg1Path} fill={skinColor} stroke={rimOutline} strokeWidth={isMale ? '0.68' : '0.58'} />
            <path d={thumbSeg1Path} fill={`url(#${fingerGradId})`} />
            <path d={thumbSeg1Path} fill={`url(#${gradId})`} opacity="0.64" />
            <path d={thumbSeg2Path} fill={skinColor} stroke={rimOutline} strokeWidth={isMale ? '0.68' : '0.58'} />
            <path d={thumbSeg2Path} fill={`url(#${fingerGradId})`} />
            <path d={thumbSeg2Path} fill={`url(#${gradId})`} opacity="0.64" />
            {/* Dorsal thumb ridge highlight & IP knuckle crease */}
            <path
              d={`M ${(thumbBaseX - 0.2).toFixed(2)},${(thumbBaseY - 1.5).toFixed(2)} Q ${(thMidX - 0.3).toFixed(2)},${thMidY.toFixed(2)} ${(thTipX * 0.86 + thMidX * 0.14).toFixed(2)},${(thTipY * 0.86 + thMidY * 0.14).toFixed(2)}`}
              stroke={ridgeHighlight}
              strokeWidth="1.15"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M ${(thMidX - 1.5).toFixed(2)},${(thMidY - 0.9).toFixed(2)} Q ${thMidX.toFixed(2)},${(thMidY + 0.6).toFixed(2)} ${(thMidX + 1.5).toFixed(2)},${(thMidY + 0.9).toFixed(2)}`}
              stroke={softCreaseStroke}
              strokeWidth="0.78"
              strokeLinecap="round"
              fill="none"
            />
            {!isMale ? (
              renderFeminineNail(thTipX, thTipY, thumbAngle2Deg, 1.75, true)
            ) : (
              <ellipse
                cx={thTipX.toFixed(2)}
                cy={thTipY.toFixed(2)}
                rx="1.6"
                ry="2.0"
                transform={`rotate(${thumbAngle2Deg.toFixed(1)} ${thTipX.toFixed(2)} ${thTipY.toFixed(2)})`}
                fill={nailFill}
                stroke={nailRim}
                strokeWidth="0.4"
              />
            )}
          </g>
        )}

        {/* Layer 3: Sculpted Palm with multi-tone 3D penumbra, radial dome/hollow volume & knuckle AO */}
        <path d={palmPath} fill={skinColor} stroke={rimOutline} strokeWidth="0.72" />
        <path d={palmPath} fill={`url(#${gradId})`} />
        <path d={palmPath} fill={`url(#${palmVolId})`} />

        {/* Deep inter-knuckle ambient occlusion web shadows separating the 4 fingers cleanly */}
        <path
          d="M -6.3,-29.2 L -6.0,-24.6 M 0.8,-29.8 L 0.9,-25.0 M 7.4,-27.8 L 7.1,-23.4"
          stroke={creaseStroke}
          strokeWidth="1.2"
          strokeLinecap="round"
          fill="none"
        />

        {backView < 0.5 ? (
          <>
            {/* Palm-facing sculpted anatomical hollow, thenar/hypothenar muscle pads & life/heart creases */}
            <ellipse
              cx="0.8"
              cy="-16.4"
              rx="8.6"
              ry="7.8"
              fill={`rgba(78, 30, 18, ${(0.18 * sm * (1 - backView * 2)).toFixed(3)})`}
            />
            {/* Warm lit thenar pad (thumb base mound) */}
            <ellipse
              cx="-7.8"
              cy="-11.4"
              rx="5.0"
              ry="6.6"
              transform="rotate(-18 -7.8 -11.4)"
              fill={padHighlight}
              opacity={(1 - backView * 1.8).toFixed(2)}
            />
            {/* Subtle hypothenar pad (pinky-side mound) */}
            <ellipse
              cx="9.2"
              cy="-13.2"
              rx="3.6"
              ry="6.4"
              transform="rotate(10 9.2 -13.2)"
              fill={padHighlight}
              opacity={(0.65 * (1 - backView * 1.8)).toFixed(2)}
            />
            {/* Sub-knuckle upper palm cushion shadow */}
            <path
              d="M -11.0,-25.2 Q 0,-27.5 11.2,-23.8"
              stroke={aoBetweenFingers}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
              opacity={(0.65 * (1 - backView * 1.8)).toFixed(2)}
            />
            {/* Anatomical palm creases (thenar + transverse creases) */}
            <path
              d="M -10.8,-18.8 C -5.6,-15.6 -2.0,-10.8 -1.6,-5.2 M -9.2,-23.4 C -2.0,-22.2 5.2,-23.4 11.2,-21.0 M -7.2,-18.8 C -1.5,-17.8 4.2,-17.4 9.2,-15.2"
              stroke={creaseStroke}
              strokeWidth="1.05"
              strokeLinecap="round"
              fill="none"
              opacity={(1 - backView * 1.8).toFixed(2)}
            />
          </>
        ) : (
          /* Back-of-hand sculpted dorsal lighting, subtle tendon highlights & knuckle dimples */
          <g opacity={clamp((backView - 0.35) * 1.5, 0, 1).toFixed(2)}>
            <ellipse
              cx={lightOnLocalLeft ? '-2.2' : '2.2'}
              cy="-15.5"
              rx="8.2"
              ry="9.5"
              fill="rgba(255, 250, 245, 0.16)"
            />
            {/* Knuckle ridge soft specular mounds */}
            <ellipse cx="-9.4" cy="-26.2" rx="2.6" ry="1.8" fill={padHighlight} />
            <ellipse cx="-2.8" cy="-28.0" rx="2.7" ry="1.9" fill={padHighlight} />
            <ellipse cx="4.0" cy="-27.0" rx="2.5" ry="1.8" fill={padHighlight} />
            <ellipse cx="9.8" cy="-23.8" rx="2.1" ry="1.6" fill={padHighlight} />
            {/* Dorsal metacarpal tendon highlights & subtle valley shadows */}
            <path
              d="M -7,-22 C -6,-14 -5,-8 -4,-3 M 0.5,-22 C 0.8,-14 1,-8 1.2,-3 M 6.8,-21 C 6.4,-14 5.8,-8 5,-3"
              stroke="rgba(255, 250, 245, 0.24)"
              strokeWidth="1.35"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M -3.5,-22 C -3.0,-14 -2.4,-8 -1.8,-3 M 3.8,-22 C 3.6,-14 3.4,-8 3.0,-3"
              stroke={aoBetweenFingers}
              strokeWidth="1.15"
              strokeLinecap="round"
              fill="none"
              opacity="0.55"
            />
          </g>
        )}

        {/* Layer 4: Curled distal fingers folding cleanly IN FRONT of the palm with deep contact shadows */}
        {computedFingers.map((f) => {
          if (backView > 0.55 || f.fullExtendedPath || !f.distalInFront) return null;
          const foldDepth = clamp((f.curl - 0.44) / 0.56, 0, 1);
          return (
            <g key={`front-${f.spec.key}`}>
              {/* Soft deeper contact shadow cast by folded finger onto palm */}
              <path
                d={f.distalPath}
                fill={foldShadowColor}
                transform={`translate(${(0.5 + shadowDx * 0.18).toFixed(2)}, ${(2.0 + foldDepth * 1.8).toFixed(2)})`}
                opacity={(0.55 + foldDepth * 0.42).toFixed(2)}
              />
              {/* Folded finger cushion tucked clearly inward toward the palm with rounded top PIP knuckle */}
              <path
                d={f.distalPath}
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.72"
              />
              <path d={f.distalPath} fill={`url(#${fingerGradId})`} />
              <path d={f.distalPath} fill={`url(#${gradId})`} opacity="0.62" />
              {/* Rounded upper PIP knuckle cap & highlight reading clearly as curled downward onto palm */}
              <ellipse
                cx={f.p1x.toFixed(2)}
                cy={(f.p1y + 0.1).toFixed(2)}
                rx={(f.spec.w1 * 0.94).toFixed(2)}
                ry={(f.spec.w1 * 0.64).toFixed(2)}
                fill={padHighlight}
              />
              {/* Soft DIP crease partway down folded finger & deeper contact shadow under tucked fingertip */}
              <path
                d={`M ${(f.p1x - f.spec.w1 * 0.72).toFixed(2)},${(f.p1y + (f.p2y - f.p1y) * 0.56).toFixed(2)} Q ${(f.p1x + (f.p2x - f.p1x) * 0.56).toFixed(2)},${(f.p1y + (f.p2y - f.p1y) * 0.56 + 1.1).toFixed(2)} ${(f.p1x + f.spec.w1 * 0.72).toFixed(2)},${(f.p1y + (f.p2y - f.p1y) * 0.56).toFixed(2)}`}
                stroke={softCreaseStroke}
                strokeWidth="0.88"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M ${(f.p2x - f.spec.w2 * 0.92).toFixed(2)},${(f.p2y + f.spec.w2 * 0.58).toFixed(2)} Q ${f.p2x.toFixed(2)},${(f.p2y + f.spec.w2 * 1.32).toFixed(2)} ${(f.p2x + f.spec.w2 * 0.92).toFixed(2)},${(f.p2y + f.spec.w2 * 0.58).toFixed(2)}`}
                stroke={creaseStroke}
                strokeWidth="1.25"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        })}

        {/* Layer 4B: 18k Champagne-Gold Solitaire Diamond Ring physically worn on Sofia's real ring finger */}
        {!isLeft && wornRing === 'diamond' && (() => {
          const rf = computedFingers[2];
          if (!rf) return null;
          const tBand = 0.34;
          const ringX = rf.p0x + (rf.p1x - rf.p0x) * tBand;
          const ringY = rf.p0y + (rf.p1y - rf.p0y) * tBand;
          const fingerAxisDeg = (Math.atan2(rf.p1x - rf.p0x, -(rf.p1y - rf.p0y)) * 180) / Math.PI;
          const halfW = (rf.spec.w0 * 0.68 + rf.spec.w1 * 0.32) * 1.15;
          const showDiamondCrown = wornRing === 'diamond';
          return (
            <g
              transform={`translate(${ringX.toFixed(2)} ${ringY.toFixed(2)}) rotate(${fingerAxisDeg.toFixed(1)})`}
              pointerEvents="none"
            >
              {/* Soft contact shadow cast by gold band onto the finger skin */}
              <path
                d={`M ${(-halfW * 0.96).toFixed(2)},1.45 Q 0,3.15 ${(halfW * 0.96).toFixed(2)},1.45`}
                stroke="rgba(48, 20, 10, 0.34)"
                strokeWidth="1.65"
                strokeLinecap="round"
                fill="none"
              />
              {/* 18k Champagne-Gold curved wraparound ring shank */}
              <path
                d={`M ${(-halfW).toFixed(2)},0.2 Q 0,2.2 ${(halfW).toFixed(2)},0.2`}
                stroke="#A17B38"
                strokeWidth="2.55"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d={`M ${(-halfW * 0.96).toFixed(2)},0.0 Q 0,1.9 ${(halfW * 0.96).toFixed(2)},0.0`}
                stroke="#E8CA8C"
                strokeWidth="1.75"
                strokeLinecap="round"
                fill="none"
              />
              {/* Specular gold reflection across band */}
              <path
                d={`M ${(-halfW * 0.56).toFixed(2)},0.65 Q 0,1.65 ${(halfW * 0.46).toFixed(2)},0.65`}
                stroke="#FFF7DE"
                strokeWidth="0.65"
                strokeLinecap="round"
                fill="none"
                opacity="0.92"
              />
              {/* Cathedral 4-prong emerald-cut diamond solitaire + luminous animated star sparkle */}
              {showDiamondCrown && (
                <g transform="translate(0 -0.25)">
                  {/* Subtle halo glow behind diamond */}
                  <ellipse cx="0" cy="-0.3" rx="5.2" ry="4.6" fill="rgba(255, 250, 232, 0.30)" />
                  {/* Champagne-gold gallery basket */}
                  <rect
                    x="-2.85"
                    y="-2.65"
                    width="5.7"
                    height="5.3"
                    rx="1.2"
                    fill="#B89146"
                    stroke="#7D5E26"
                    strokeWidth="0.4"
                  />
                  {/* Emerald-cut step-faceted diamond outer crown */}
                  <polygon
                    points="-2.3,-3.1 2.3,-3.1 3.3,-1.9 3.3,1.9 2.3,3.1 -2.3,3.1 -3.3,1.9 -3.3,-1.9"
                    fill="#F8FAFC"
                    stroke="#94A3B8"
                    strokeWidth="0.45"
                  />
                  {/* Inner ice-blue brilliance step facets */}
                  <polygon
                    points="-1.75,-2.35 1.75,-2.35 2.45,-1.4 2.45,1.4 1.75,2.35 -1.75,2.35 -2.45,1.4 -2.45,-1.4"
                    fill="#E0F2FE"
                    stroke="#CBD5E1"
                    strokeWidth="0.32"
                  />
                  {/* Crisp center table facet catching studio light */}
                  <polygon
                    points="-1.15,-1.55 1.15,-1.55 1.55,-0.95 1.55,0.95 1.15,1.55 -1.15,1.55 -1.55,0.95 -1.55,-0.95"
                    fill="#FFFFFF"
                    opacity="0.96"
                  />
                  {/* Diagonal diamond refraction flashes */}
                  <line x1="-2.2" y1="-2.2" x2="-1.1" y2="-1.1" stroke="#FFFFFF" strokeWidth="0.45" opacity="0.9" />
                  <line x1="2.2" y1="2.2" x2="1.1" y2="1.1" stroke="#BAE6FD" strokeWidth="0.5" opacity="0.85" />
                  <line x1="2.2" y1="-2.2" x2="1.1" y2="-1.1" stroke="#FFFFFF" strokeWidth="0.4" opacity="0.85" />
                  {/* 4 delicate 18k gold corner prongs */}
                  <circle cx="-2.45" cy="-2.25" r="0.62" fill="#F4DC9F" stroke="#8A672A" strokeWidth="0.24" />
                  <circle cx="2.45" cy="-2.25" r="0.62" fill="#F4DC9F" stroke="#8A672A" strokeWidth="0.24" />
                  <circle cx="-2.45" cy="2.25" r="0.62" fill="#F4DC9F" stroke="#8A672A" strokeWidth="0.24" />
                  <circle cx="2.45" cy="2.25" r="0.62" fill="#F4DC9F" stroke="#8A672A" strokeWidth="0.24" />
                  {/* Delicate shimmering star glint */}
                  <path
                    d="M 2.3,-3.6 L 2.85,-6.2 L 3.4,-3.6 L 5.9,-3.05 L 3.4,-2.5 L 2.85,0.1 L 2.3,-2.5 L -0.2,-3.05 Z"
                    fill="#FFFDF2"
                  >
                    <animate attributeName="opacity" values="0.25;1;0.35;0.95;0.25" dur="2.1s" repeatCount="indefinite" />
                  </path>
                  <path
                    d="M -2.6,1.6 L -2.3,0.2 L -2.0,1.6 L -0.7,1.9 L -2.0,2.2 L -2.3,3.6 L -2.6,2.2 L -3.9,1.9 Z"
                    fill="#E0F2FE"
                  >
                    <animate attributeName="opacity" values="0.85;0.2;0.9;0.2;0.85" dur="2.6s" repeatCount="indefinite" />
                  </path>
                </g>
              )}
            </g>
          );
        })()}

        {/* Layer 5: Independently articulated 2-segment Thumb in front when palm-facing (backView <= 0.55) */}
        {backView <= 0.55 && (
        <g>
          {/* Cast shadow from thumb onto palm / curled fingers */}
          <g
            transform={`translate(${(0.9 + oppose * 1.1).toFixed(2)}, ${(1.6 + oppose * 1.4).toFixed(2)})`}
            opacity={clamp(0.28 + oppose * 0.65, 0.25, 0.85).toFixed(2)}
          >
            <path d={thumbSeg1Path} fill={foldShadowColor} />
            <path d={thumbSeg2Path} fill={foldShadowColor} />
          </g>
          {/* Peeking delicate manicured almond nail behind feminine thumb tip in open-palm view */}
          {!isMale && backView <= 0.45 && renderFeminineNail(thTipX, thTipY, thumbAngle2Deg, 1.72, false)}
          <path
            d={thumbSeg1Path}
            fill={skinColor}
            stroke={rimOutline}
            strokeWidth={isMale ? '0.7' : '0.58'}
          />
          <path d={thumbSeg1Path} fill={`url(#${fingerGradId})`} />
          <path d={thumbSeg1Path} fill={`url(#${gradId})`} opacity="0.56" />
          <path
            d={thumbSeg2Path}
            fill={skinColor}
            stroke={rimOutline}
            strokeWidth={isMale ? '0.7' : '0.58'}
          />
          <path d={thumbSeg2Path} fill={`url(#${fingerGradId})`} />
          <path d={thumbSeg2Path} fill={`url(#${gradId})`} opacity="0.56" />
          {/* Specular ridge highlight along thumb */}
          <path
            d={`M ${(thumbBaseX + 1.4).toFixed(2)},${thumbBaseY.toFixed(2)} Q ${(thMidX + cylHighlightOffset * 0.7).toFixed(2)},${thMidY.toFixed(2)} ${(thTipX + cylHighlightOffset * 0.5).toFixed(2)},${(thTipY + 1.5).toFixed(2)}`}
            stroke={ridgeHighlight}
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
          />
          {/* Thumb IP joint crease & tip pad/nail */}
          <path
            d={`M ${(thMidX - 1.8).toFixed(2)},${(thMidY - 0.5).toFixed(2)} Q ${thMidX.toFixed(2)},${(thMidY + 0.65).toFixed(2)} ${(thMidX + 1.8).toFixed(2)},${(thMidY - 0.35).toFixed(2)}`}
            stroke={creaseStroke}
            strokeWidth={isMale ? '0.95' : '0.78'}
            strokeLinecap="round"
            fill="none"
          />
          {!isMale && backView > 0.45 ? (
            renderFeminineNail(thTipX, thTipY, thumbAngle2Deg, 1.72, true)
          ) : (
            <ellipse
              cx={thTipX.toFixed(2)}
              cy={thTipY.toFixed(2)}
              rx={isMale ? '1.65' : '1.25'}
              ry={isMale ? '2.05' : '1.62'}
              transform={`rotate(${thumbAngle2Deg.toFixed(1)} ${thTipX.toFixed(2)} ${thTipY.toFixed(2)})`}
              fill={backView > 0.45 ? nailFill : padHighlight}
              stroke={backView > 0.45 ? nailRim : 'none'}
              strokeWidth={backView > 0.45 ? '0.42' : '0'}
            />
          )}
          {/* Subtle inner thumb-to-palm web crease */}
          <path
            d={`M ${(thumbBaseX + 3.2).toFixed(2)},${(thumbBaseY - 2.5).toFixed(2)} Q ${(thumbBaseX + 5.6).toFixed(2)},${(thumbBaseY - 7.2).toFixed(2)} ${(thumbBaseX + 2.8).toFixed(2)},${(thumbBaseY - 11.8).toFixed(2)}`}
            stroke={creaseStroke}
            strokeWidth={isMale ? '0.95' : '0.78'}
            strokeLinecap="round"
            fill="none"
            opacity="0.58"
          />
        </g>
        )}
          </>
        )}
      </g>
      </g>
    </g>
  );
};

export const HandGestures: React.FC<HandGesturesProps> = ({
  uid,
  hands,
  skinColor,
  shirtColor,
  shirtSecondaryColor = '#F1F5F9',
  clothingStyle = 'tshirt',
  clothingPattern = 'solid',
  bodyType,
  bustSize,
  bustSeparation,
  shoulderWidth,
  armMuscularity = 0,
  trapeziusSize = 0,
  bodyPose = 'relaxed' as BodyPose,
  restPoseBlend,
  torsoYaw = 0,
  headYaw = 0,
  isMale,
  lightDir,
  shadeMult,
  shoulderShiftX = 0,
  shoulderBreathY = 0,
  shoulderBreathScale = 1,
  shoulderTilt = 0,
  sportsDumbbellsActive = false,
  sportsDumbbellScale = 1,
  wornRing = 'none',
}) => {
  const hasVisibleHand = hands.left.opacity > 0.02 || hands.right.opacity > 0.02;

  if (!hasVisibleHand) return null;

  // Compute world-consistent directional shading for left (mirrored) and right hands
  const getHandGradCoords = (isLeft: boolean) => {
    if (lightDir === 'top') return { x1: '45%', y1: '0%', x2: '55%', y2: '100%' };
    if (lightDir === 'bottom') return { x1: '45%', y1: '100%', x2: '55%', y2: '0%' };
    const lightOnLocalLeft = (lightDir === 'left' && !isLeft) || (lightDir === 'right' && isLeft);
    return lightOnLocalLeft
      ? { x1: '0%', y1: '15%', x2: '100%', y2: '85%' }
      : { x1: '100%', y1: '15%', x2: '0%', y2: '85%' };
  };

  const getFingerCylCoords = (isLeft: boolean) => {
    const lightOnLocalLeft = (lightDir === 'left' && !isLeft) || (lightDir === 'right' && isLeft);
    return lightOnLocalLeft
      ? { x1: '0%', y1: '50%', x2: '100%', y2: '50%' }
      : { x1: '100%', y1: '50%', x2: '0%', y2: '50%' };
  };

  const leftGrad = getHandGradCoords(true);
  const rightGrad = getHandGradCoords(false);
  const leftCyl = getFingerCylCoords(true);
  const rightCyl = getFingerCylCoords(false);

  const hlAlpha = clamp(0.28 * shadeMult, 0.14, 0.38).toFixed(3);
  const midAlpha = clamp(0.08 * shadeMult, 0.03, 0.16).toFixed(3);
  const shAlpha = clamp(0.40 * shadeMult, 0.22, 0.54).toFixed(3);
  const cylHlAlpha = clamp(0.26 * shadeMult, 0.12, 0.34).toFixed(3);
  const cylShAlpha = clamp(0.36 * shadeMult, 0.20, 0.48).toFixed(3);
  const edgeShadeAlpha = clamp(0.26 * shadeMult, 0.14, 0.38).toFixed(3);

  return (
    <g pointerEvents="none">
      <defs>
        {/* Directional 3D penumbra shading for left & right hands */}
        <linearGradient id={`${uid}-handShade-left`} {...leftGrad}>
          <stop offset="0%" stopColor="#FFF9F4" stopOpacity={hlAlpha} />
          <stop offset="38%" stopColor="#E6B296" stopOpacity={midAlpha} />
          <stop offset="76%" stopColor="#6D321E" stopOpacity={(Number(shAlpha) * 0.65).toFixed(3)} />
          <stop offset="100%" stopColor="#3B150B" stopOpacity={shAlpha} />
        </linearGradient>
        <linearGradient id={`${uid}-handShade-right`} {...rightGrad}>
          <stop offset="0%" stopColor="#FFF9F4" stopOpacity={hlAlpha} />
          <stop offset="38%" stopColor="#E6B296" stopOpacity={midAlpha} />
          <stop offset="76%" stopColor="#6D321E" stopOpacity={(Number(shAlpha) * 0.65).toFixed(3)} />
          <stop offset="100%" stopColor="#3B150B" stopOpacity={shAlpha} />
        </linearGradient>

        {/* Cylindrical cross-section volume shading for each finger & thumb */}
        <linearGradient id={`${uid}-fingerCyl-left`} {...leftCyl}>
          <stop offset="0%" stopColor="#FFF8F2" stopOpacity={cylHlAlpha} />
          <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="72%" stopColor="#682E1C" stopOpacity={(Number(cylShAlpha) * 0.55).toFixed(3)} />
          <stop offset="100%" stopColor="#331108" stopOpacity={cylShAlpha} />
        </linearGradient>
        <linearGradient id={`${uid}-fingerCyl-right`} {...rightCyl}>
          <stop offset="0%" stopColor="#FFF8F2" stopOpacity={cylHlAlpha} />
          <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.04" />
          <stop offset="72%" stopColor="#682E1C" stopOpacity={(Number(cylShAlpha) * 0.55).toFixed(3)} />
          <stop offset="100%" stopColor="#331108" stopOpacity={cylShAlpha} />
        </linearGradient>

        {/* Sculpted radial palm volume (soft rounded perimeter shadow for realistic 3D depth) */}
        <radialGradient
          id={`${uid}-palmVol-left`}
          cx={lightDir === 'right' ? '34%' : '66%'}
          cy={lightDir === 'bottom' ? '68%' : '36%'}
          r="72%"
        >
          <stop offset="0%" stopColor="#FFF7F0" stopOpacity="0.16" />
          <stop offset="56%" stopColor="#8C4830" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#341209" stopOpacity={edgeShadeAlpha} />
        </radialGradient>
        <radialGradient
          id={`${uid}-palmVol-right`}
          cx={lightDir === 'left' ? '34%' : '66%'}
          cy={lightDir === 'bottom' ? '68%' : '36%'}
          r="72%"
        >
          <stop offset="0%" stopColor="#FFF7F0" stopOpacity="0.16" />
          <stop offset="56%" stopColor="#8C4830" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#341209" stopOpacity={edgeShadeAlpha} />
        </radialGradient>

        {/* Cylindrical forearm shading */}
        <linearGradient id={`${uid}-forearmShade-left`} x1={leftCyl.x1} y1="0%" x2={leftCyl.x2} y2="0%">
          <stop offset="0%" stopColor="#FFF8F2" stopOpacity={hlAlpha} />
          <stop offset="44%" stopColor="#B87A5C" stopOpacity={midAlpha} />
          <stop offset="100%" stopColor="#34130A" stopOpacity={shAlpha} />
        </linearGradient>
        <linearGradient id={`${uid}-forearmShade-right`} x1={rightCyl.x1} y1="0%" x2={rightCyl.x2} y2="0%">
          <stop offset="0%" stopColor="#FFF8F2" stopOpacity={hlAlpha} />
          <stop offset="44%" stopColor="#B87A5C" stopOpacity={midAlpha} />
          <stop offset="100%" stopColor="#34130A" stopOpacity={shAlpha} />
        </linearGradient>

        {/* Brushed chrome shaft & matte rubber hex plate gradients for dumbbell-grip mode */}
        <linearGradient id={`${uid}-dbShaftGrad`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="30%" stopColor="#E2E8F0" />
          <stop offset="62%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`${uid}-dbPlateGrad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="48%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#020617" />
        </linearGradient>
        <linearGradient id={`${uid}-dbPlateFace`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#090F1D" />
        </linearGradient>
      </defs>

      {(torsoYaw > 0 ? (['right', 'left'] as const) : (['left', 'right'] as const)).map((sideKey) => (
        <SingleHandSvg
          key={sideKey}
          side={sideKey}
          state={sideKey === 'left' ? hands.left : hands.right}
          uid={uid}
          skinColor={skinColor}
          shirtColor={shirtColor}
          shirtSecondaryColor={shirtSecondaryColor}
          clothingStyle={clothingStyle}
          clothingPattern={clothingPattern}
          bodyType={bodyType}
          bustSize={bustSize}
          bustSeparation={bustSeparation}
          shoulderWidth={shoulderWidth}
          armMuscularity={armMuscularity}
          trapeziusSize={trapeziusSize}
          bodyPose={bodyPose}
          restPoseBlend={restPoseBlend}
          torsoYaw={torsoYaw}
          headYaw={headYaw}
          isMale={isMale}
          lightDir={lightDir}
          shadeMult={shadeMult}
          shoulderShiftX={shoulderShiftX}
          shoulderBreathY={shoulderBreathY}
          shoulderBreathScale={shoulderBreathScale}
          shoulderTilt={shoulderTilt}
          sportsDumbbellsActive={sportsDumbbellsActive}
          sportsDumbbellScale={sportsDumbbellScale}
          wornRing={sideKey === 'right' ? wornRing : 'none'}
        />
      ))}
    </g>
  );
};

const MemoizedHandGestures = React.memo(HandGestures);
export default MemoizedHandGestures;

/**
 * Layer-3 Foreground Thumb Overlay (rendered AFTER AvatarInteractiveProp in Face.tsx).
 * Uses the EXACT SAME wrist transform, clampedWristWave, skin color, and gradient IDs
 * as SingleHandSvg so the front thumb ("dedão à frente") wraps cleanly in front of the
 * burger or chocolate box with ZERO duplication (the thumb is omitted from Layer 1).
 */
const HandForegroundOverlayComponent: React.FC<HandGesturesProps> = ({
  uid,
  hands,
  skinColor,
  clothingStyle,
  bodyType,
  bustSize,
  bustSeparation,
  shoulderWidth,
  armMuscularity = 0,
  trapeziusSize = 0,
  bodyPose = 'relaxed' as BodyPose,
  restPoseBlend,
  torsoYaw = 0,
  isMale,
  shadeMult,
  shoulderShiftX = 0,
  shoulderBreathY = 0,
  shoulderBreathScale = 1,
  shoulderTilt = 0,
}) => {
  const state = hands.right;
  if (
    state.opacity <= 0.02 ||
    (state.handMode !== 'cupped-side' && state.handMode !== 'cupped-tray')
  ) {
    return null;
  }

  const genderScaleX = isMale ? 1.19 : 0.94;
  const genderScaleY = isMale ? 1.17 : 0.96;
  const sx = state.scale * genderScaleX;
  const sy = state.scale * genderScaleY;

  const clampedYaw = clamp(torsoYaw, -80, 80);
  const localWrist = inverseTransformTorsoPoint(
    state.x,
    state.y,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );
  const arm = computeArmIK(
    'right',
    isMale,
    localWrist.x,
    localWrist.y,
    true,
    0,
    0,
    bodyType,
    bustSize,
    clampedYaw,
    bustSeparation,
    shoulderWidth,
    bodyPose,
    restPoseBlend,
    clothingStyle,
    armMuscularity,
    trapeziusSize
  );
  const worldElbow = transformTorsoPoint(
    arm.ex,
    arm.ey,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );

  const forearmDx = state.x - worldElbow.x;
  const forearmDy = state.y - worldElbow.y;
  const forearmLen = Math.hypot(forearmDx, forearmDy);
  const forearmAngleDeg = forearmLen > 2 ? (Math.atan2(forearmDx, -forearmDy) * 180) / Math.PI : state.rotate;
  const rawWorldHandAngle = state.rotate + state.wristWave;
  let wristDeviation = rawWorldHandAngle - forearmAngleDeg;
  while (wristDeviation > 180) wristDeviation -= 360;
  while (wristDeviation < -180) wristDeviation += 360;
  const clampedDeviation = clamp(wristDeviation, -46, 46);
  const clampedWristWave = forearmAngleDeg + clampedDeviation - state.rotate;

  const sm = clamp(shadeMult, 0.55, 1.45);
  const rimOutline = `rgba(68, 28, 16, ${clamp(0.26 * sm, 0.16, 0.36).toFixed(3)})`;
  const creaseStroke = `rgba(68, 28, 16, ${clamp(0.32 * sm, 0.20, 0.44).toFixed(3)})`;
  const softCreaseStroke = `rgba(74, 32, 20, ${clamp(0.22 * sm, 0.14, 0.32).toFixed(3)})`;
  const nailFill = 'rgba(255, 245, 240, 0.52)';
  const nailRim = 'rgba(90, 42, 30, 0.26)';
  const ridgeHighlight = 'rgba(255, 250, 245, 0.28)';
  const propContactShadow = `rgba(26, 10, 6, ${clamp(0.28 * sm, 0.18, 0.38).toFixed(3)})`;
  const gradId = `${uid}-handShade-right`;
  const fingerGradId = `${uid}-fingerCyl-right`;
  const palmVolId = `${uid}-palmVol-right`;

  return (
    <g pointerEvents="none">
      <g
        transform={`translate(${state.x.toFixed(2)} ${state.y.toFixed(2)}) rotate(${state.rotate.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`}
      >
        <g transform={`rotate(${clampedWristWave.toFixed(2)} 0 0)`}>
          {state.handMode === 'cupped-side' ? (
            /* ==========================================================================
               LAYER 3 — BURGER FRONT THUMB ("DEDÃO À FRENTE") + FRONT CUP LIP:
               Exact wrist-aligned horizontal space (+X = up, -Y = left, +Y = right).
               Single sculpted radial thumb emerging seamlessly from the front thenar pad
               and sweeping up-and-left IN FRONT OF the bottom bun & deli paper!
               ========================================================================== */
            <g>
              {/* Soft contact shadow cast by the front thumb onto the bottom bun & deli paper */}
              <path
                d="M 1.2,-2.2 C 5.8,-6.0 10.6,-11.5 14.8,-17.8 C 17.4,-21.8 19.6,-25.6 17.6,-29.2 C 15.2,-32.4 10.6,-30.8 7.6,-26.6 C 4.2,-21.8 0.8,-16.8 -3.6,-12.0 Z"
                transform="translate(-1.8 -1.2)"
                fill={propContactShadow}
              />

              {/* Seamless front lower-palm cup lip & thenar eminence blending directly into wrist */}
              <path
                d="M -8.6,1.6 C -10.8,-6.5 -10.8,-17.5 -8.8,-27.2 C -7.8,-31.8 -5.4,-33.5 -3.6,-31.2 C -4.6,-23.5 -4.4,-14.8 -2.8,-8.8 C -0.4,-4.2 3.8,-2.2 8.2,0.4 Q 0,3.2 -8.6,1.6 Z"
                fill={skinColor}
              />
              <path
                d="M -8.6,1.6 C -10.8,-6.5 -10.8,-17.5 -8.8,-27.2 C -7.8,-31.8 -5.4,-33.5 -3.6,-31.2 C -4.6,-23.5 -4.4,-14.8 -2.8,-8.8 C -0.4,-4.2 3.8,-2.2 8.2,0.4 Q 0,3.2 -8.6,1.6 Z"
                fill={`url(#${palmVolId})`}
                opacity="0.72"
              />
              <path
                d="M -8.6,1.6 C -10.8,-6.5 -10.8,-17.5 -8.8,-27.2"
                stroke={rimOutline}
                strokeWidth="0.72"
                strokeLinecap="round"
                fill="none"
              />

              {/* Single sculpted anatomical THUMB ("dedão") gripping IN FRONT of the burger */}
              <path
                d="M -4.2,-1.2 C 0.2,-3.2 5.4,-2.4 9.2,-6.8 C 12.6,-10.8 15.6,-16.2 18.8,-22.2 C 21.0,-26.4 19.6,-30.6 15.8,-30.6 C 12.0,-30.6 8.4,-26.6 5.2,-21.4 C 2.0,-16.2 -0.8,-12.0 -5.2,-9.4 C -7.4,-8.0 -7.2,-2.2 -4.2,-1.2 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.70"
                strokeLinejoin="round"
              />
              <path
                d="M -4.2,-1.2 C 0.2,-3.2 5.4,-2.4 9.2,-6.8 C 12.6,-10.8 15.6,-16.2 18.8,-22.2 C 21.0,-26.4 19.6,-30.6 15.8,-30.6 C 12.0,-30.6 8.4,-26.6 5.2,-21.4 C 2.0,-16.2 -0.8,-12.0 -5.2,-9.4 C -7.4,-8.0 -7.2,-2.2 -4.2,-1.2 Z"
                fill={`url(#${fingerGradId})`}
                opacity="0.76"
              />
              <path
                d="M -4.2,-1.2 C 0.2,-3.2 5.4,-2.4 9.2,-6.8 C 12.6,-10.8 15.6,-16.2 18.8,-22.2 C 21.0,-26.4 19.6,-30.6 15.8,-30.6 C 12.0,-30.6 8.4,-26.6 5.2,-21.4 C 2.0,-16.2 -0.8,-12.0 -5.2,-9.4 C -7.4,-8.0 -7.2,-2.2 -4.2,-1.2 Z"
                fill={`url(#${gradId})`}
                opacity="0.45"
              />

              {/* Cylindrical top-edge specular ridge highlight along the thumb */}
              <path
                d="M 4.5,-6.2 C 8.8,-10.2 12.5,-15.8 15.6,-21.6"
                stroke={ridgeHighlight}
                strokeWidth="1.45"
                strokeLinecap="round"
                fill="none"
              />
              {/* Anatomical thumb IP (interphalangeal) knuckle crease & thenar fold */}
              <path
                d="M 9.2,-17.8 Q 11.4,-19.5 14.0,-19.2"
                stroke={creaseStroke}
                strokeWidth="0.88"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M -2.2,-7.6 Q 1.6,-9.8 5.2,-11.2"
                stroke={softCreaseStroke}
                strokeWidth="0.78"
                strokeLinecap="round"
                fill="none"
              />
              {/* Sculpted 3/4 thumbnail resting naturally on the outer-upper side of the thumb tip */}
              <ellipse
                cx="17.2"
                cy="-26.2"
                rx="1.85"
                ry="2.65"
                transform="rotate(-32 17.2 -26.2)"
                fill={nailFill}
                stroke={nailRim}
                strokeWidth="0.38"
              />
            </g>
          ) : (
            /* ==========================================================================
               LAYER 3 — CHOCOLATE BOX FRONT THUMB ("DEDÃO À FRENTE") + FRONT CUP LIP:
               Exact wrist-aligned horizontal space (+X = up, -Y = left, +Y = right).
               Single sculpted radial thumb pressing cleanly against the FRONT burgundy
               velvet wall (below the top gold rim so all 9 bonbons remain 100% visible!).
               ========================================================================== */
            <g>
              {/* Soft contact shadow cast by the front thumb onto the burgundy box wall */}
              <path
                d="M 0.2,-3.2 C 3.8,-6.8 7.2,-12.2 10.0,-18.0 C 11.6,-21.6 12.8,-25.2 10.8,-28.2 C 8.6,-30.8 4.6,-29.0 2.4,-24.8 C 0.2,-20.4 -2.0,-15.6 -5.2,-11.4 Z"
                transform="translate(-1.5 -1.0)"
                fill={propContactShadow}
              />

              {/* Seamless front lower-palm cradle lip blending continuously into the wrist */}
              <path
                d="M -8.8,1.8 C -10.8,-7.8 -10.6,-20.5 -8.4,-32.5 C -7.4,-37.0 -4.8,-38.2 -3.4,-35.6 C -4.4,-26.5 -4.4,-16.5 -3.0,-9.8 C -0.8,-4.8 3.6,-2.4 8.4,0.4 Q 0,3.4 -8.8,1.8 Z"
                fill={skinColor}
              />
              <path
                d="M -8.8,1.8 C -10.8,-7.8 -10.6,-20.5 -8.4,-32.5 C -7.4,-37.0 -4.8,-38.2 -3.4,-35.6 C -4.4,-26.5 -4.4,-16.5 -3.0,-9.8 C -0.8,-4.8 3.6,-2.4 8.4,0.4 Q 0,3.4 -8.8,1.8 Z"
                fill={`url(#${palmVolId})`}
                opacity="0.72"
              />
              <path
                d="M -8.8,1.8 C -10.8,-7.8 -10.6,-20.5 -8.4,-32.5"
                stroke={rimOutline}
                strokeWidth="0.72"
                strokeLinecap="round"
                fill="none"
              />

              {/* Single sculpted anatomical THUMB ("dedão") steadying the FRONT burgundy wall of the box */}
              <path
                d="M -4.6,-1.6 C -0.6,-3.8 3.8,-3.6 6.8,-7.8 C 9.2,-11.4 11.0,-16.8 12.4,-22.2 C 13.6,-26.2 11.6,-29.8 8.4,-29.2 C 5.0,-28.6 2.2,-24.6 0.2,-19.6 C -1.8,-14.6 -3.2,-11.2 -6.2,-8.8 C -8.0,-7.4 -7.4,-2.4 -4.6,-1.6 Z"
                fill={skinColor}
                stroke={rimOutline}
                strokeWidth="0.70"
                strokeLinejoin="round"
              />
              <path
                d="M -4.6,-1.6 C -0.6,-3.8 3.8,-3.6 6.8,-7.8 C 9.2,-11.4 11.0,-16.8 12.4,-22.2 C 13.6,-26.2 11.6,-29.8 8.4,-29.2 C 5.0,-28.6 2.2,-24.6 0.2,-19.6 C -1.8,-14.6 -3.2,-11.2 -6.2,-8.8 C -8.0,-7.4 -7.4,-2.4 -4.6,-1.6 Z"
                fill={`url(#${fingerGradId})`}
                opacity="0.76"
              />
              <path
                d="M -4.6,-1.6 C -0.6,-3.8 3.8,-3.6 6.8,-7.8 C 9.2,-11.4 11.0,-16.8 12.4,-22.2 C 13.6,-26.2 11.6,-29.8 8.4,-29.2 C 5.0,-28.6 2.2,-24.6 0.2,-19.6 C -1.8,-14.6 -3.2,-11.2 -6.2,-8.8 C -8.0,-7.4 -7.4,-2.4 -4.6,-1.6 Z"
                fill={`url(#${gradId})`}
                opacity="0.45"
              />

              {/* Cylindrical upper highlight & anatomical IP knuckle crease */}
              <path
                d="M 2.6,-6.8 C 5.8,-10.8 8.2,-16.0 10.0,-21.2"
                stroke={ridgeHighlight}
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M 4.4,-17.8 Q 6.4,-19.2 8.8,-18.8"
                stroke={creaseStroke}
                strokeWidth="0.86"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M -2.6,-7.8 Q 0.8,-9.8 3.8,-11.0"
                stroke={softCreaseStroke}
                strokeWidth="0.76"
                strokeLinecap="round"
                fill="none"
              />
              {/* Sculpted 3/4 thumbnail along the upper-distal edge of the thumb tip */}
              <ellipse
                cx="10.8"
                cy="-25.4"
                rx="1.75"
                ry="2.55"
                transform="rotate(-22 10.8 -25.4)"
                fill={nailFill}
                stroke={nailRim}
                strokeWidth="0.38"
              />
            </g>
          )}
        </g>
      </g>
    </g>
  );
};

export const HandForegroundOverlay = React.memo(HandForegroundOverlayComponent);

