export type WalkInSide = 'left' | 'right';

export interface WalkInHandPose {
  x: number;
  y: number;
  rotate: number;
  wristWave: number;
  scale: number;
  opacity: number;
  backView: number;
  curl: number;
  thumbAngle: number;
  thumbOppose: number;
  spread: number;
}

export interface WalkInTravelState {
  active: boolean;
  progress: number;
  dir: 1 | -1;
  /** 0 -> 1 horizontal travel from off-stage to center mark (completes smoothly at p = 0.58) */
  travelProgress: number;
  /** Instantaneous walking speed proxy (0..1.25) */
  walkSpeed: number;
  /** Gait amplitude (1 during steady walk, tapers gracefully into final planted pivot step) */
  gaitAmp: number;
  /** 0 -> 1 in-motion pivot anticipation right as Sofia plants her final step */
  turnInitT: number;
  /** Distance-locked stride phase in radians (0.00px foot slip at every screen/card size) */
  stridePhase: number;
  /** Horizontal stage offset in multiples of avatar container height H (0 at center mark) */
  stageOffsetH: number;
  /** Equivalent horizontal translate percentage for SportsSideView (viewBox aspect 312 / 476.5) */
  sideOffsetPct: number;
  /** Equivalent horizontal translate percentage for frontal Face (viewBox aspect 348 / 1020) */
  frontOffsetPct: number;
  /** Legacy vw offset kept at 0 so consumers use height-locked percentage travel */
  stageOffsetVw: number;
  /** Constant 1.0 true 1:1 scale so Sofia never pops or grows between side walk and frontal view */
  stageScale: number;
  /** Opacity of the true 90-degree lateral profile rig */
  sideOpacity: number;
  /** Gentle horizontal width factor (kept close to 1.0 to avoid flat cardboard squashing) */
  sideTurnScaleX: number;
  /** Subtle 3D Y-axis turn-in angle (degrees) as Sofia begins turning toward camera */
  sideTurnRotateY: number;
  /** Opacity of the frontal/3D-yaw Face rig during the matched-scale handoff */
  frontOpacity: number;
}

export interface WalkInFrame {
  active: boolean;
  progress: number;
  /** Full-body posture/leg blend (1 during turn, smoothly eases to 0 on settle) */
  blend: number;
  /** Horizontal stage translation as % of Face SVG width (exact ground-locked sync with side view) */
  stageOffsetPct: number;
  /** Legacy vw field (0) */
  stageOffsetVw: number;
  /** True 1:1 scale (1.0) matching frontal Sofia seamlessly */
  stageScale: number;
  /** Opacity of the frontal Face rig (0 during lateral approach, 0->1 during seamless handoff) */
  stageOpacity: number;
  /** Vertical bob / settle cushion */
  bodyOffsetY: number;
  /** Subtle lateral weight-transfer micro sway in SVG units */
  bodyOffsetX: number;
  /** Torso 3D yaw in degrees (+ = facing right, - = facing left) */
  torsoYaw: number;
  /** Pelvis/hip 3D yaw in degrees */
  hipYaw: number;
  shoulderTilt: number;
  shoulderShiftX: number;
  /** Head orientation & warm arrival expression */
  headYaw: number;
  headPitch: number;
  headTilt: number;
  gazeX: number;
  smileBoost: number;
  hairImpulse: number;
  /** Becomes true once Sofia is warmly facing the viewer */
  shouldWave: boolean;
  /** Lower-body pivot/settle offsets relative to neutral standing base */
  pelvisShiftX: number;
  leftHipOffsetY: number;
  rightHipOffsetY: number;
  leftKneeX: number;
  leftKneeY: number;
  rightKneeX: number;
  rightKneeY: number;
  leftKneeBend: number;
  rightKneeBend: number;
  leftAnkleX: number;
  leftAnkleY: number;
  rightAnkleX: number;
  rightAnkleY: number;
  leftHeelLift: number;
  rightHeelLift: number;
  leftToeLift: number;
  rightToeLift: number;
  leftFootTurn: number;
  rightFootTurn: number;
  leftFootScaleY: number;
  rightFootScaleY: number;
  /** Arm blend (tapers down before arrival wave) */
  armBlend: number;
  leftHand: WalkInHandPose;
  rightHand: WalkInHandPose;
}

export const WALK_IN_DURATION_MS = 4600;

/** Aspect ratios (viewBox width / viewBox height) used to convert height-locked travel into exact SVG % */
export const SIDE_WALK_VIEWBOX_ASPECT = 312 / 476.5;
export const FRONT_WALK_VIEWBOX_ASPECT = 348 / 1020;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const smootherstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / Math.max(1e-5, edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const easeOutQuart = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 4);

/**
 * Shared synchronized timeline used identically by both the lateral profile rig
 * (SportsSideView in walkInMode) and the frontal 3D-yaw Face rig during the step-and-turn pivot.
 *
 * Ground-Locked Kinematics (zero foot sliding at every viewport & landing-page card size):
 * - Stance foot sweeps 77 SVG units * 1.03 sideScale = 79.31 scaled units over 60% of 1 cycle
 * - With side viewBox height = 476.5, ground travel per full cycle = (79.31 / 476.5) / 0.60 = 0.2774 * H
 * - Over 2.75 full gait cycles (5.5 relaxed human steps in ~2.65s = ~124 steps/min),
 *   total horizontal travel = 2.75 * 0.2774 * H = 0.763 * H!
 *
 * Seamless Single-Arc Step-and-Turn Timeline (4.60s total):
 * - 0.00 -> 0.58: Natural ground-locked walk decelerating gracefully into the final planted step.
 * - 0.50 -> 0.61: In-motion pivot anticipation (subtle shoulder opening while finishing the step).
 * - 0.555 -> 0.615: Matched-scale 1:1 optical handoff in motion directly into 3D-yaw Face (±74°).
 * - 0.55 -> 0.89: Overlapping human pivot: Eyes -> Head (soft overshoot) -> Shoulders/Torso -> Hips & trailing foot.
 * - 0.80 -> 1.00: Warm welcoming wave_hello and effortless melt into live standing idle.
 */
export function computeWalkInTravel(
  elapsedMs: number,
  fromSide: WalkInSide = 'left'
): WalkInTravelState {
  const p = clamp(elapsedMs / WALK_IN_DURATION_MS, 0, 1);
  const dir: 1 | -1 = fromSide === 'left' ? 1 : -1;

  // Poised, unhurried human walking cadence (~100 steps/min) with graceful deceleration over the final step
  const travelEndP = 0.60;
  const rawT = clamp(p / travelEndP, 0, 1);
  const easeEnd = 1 - Math.pow(1 - rawT, 2.35);
  const travelProgress = lerp(rawT, easeEnd, smootherstep(0.52, 1.0, rawT));

  const eps = 0.004;
  const rawNext = clamp((p + eps) / travelEndP, 0, 1);
  const easeNext = 1 - Math.pow(1 - rawNext, 2.35);
  const travelNext = lerp(rawNext, easeNext, smootherstep(0.52, 1.0, rawNext));
  const walkSpeed =
    p >= travelEndP ? 0 : clamp(((travelNext - travelProgress) / eps) * travelEndP, 0, 1.25);

  // Smooth gait envelope: full graceful stride during approach, naturally shortening on final settling step
  const gaitAmp = clamp(
    smoothstep(0.0, 0.06, p) * (1 - smootherstep(0.49, 0.625, p)),
    0,
    1
  );

  // Distance-locked stride phase: 2.25 full cycles (4.5 graceful steps) matched 1:1 to stance sweep (36 SVG units * 2 / 0.58)
  // Lands naturally at double-support (front foot gently planted, rear foot ready to pivot) -> 0.00px foot slip!
  const totalCycles = 2.25;
  const stridePhase = travelProgress * totalCycles * Math.PI * 2 + 0.42;

  // Height-proportional travel distance (2.25 * 0.268 * H = 0.603 * H) converted to exact SVG element width %
  const totalTravelH = 0.603;
  const stageOffsetH = -dir * totalTravelH * (1 - travelProgress);
  const sideOffsetPct = (stageOffsetH / SIDE_WALK_VIEWBOX_ASPECT) * 100;
  const frontOffsetPct = (stageOffsetH / FRONT_WALK_VIEWBOX_ASPECT) * 100;

  // Constant true 1:1 scale across walk & frontal view (eliminates any size jump)
  const stageScale = 1.0;

  // Subtle in-motion turn initiation right before handoff (NO flat cardboard scaleX squish!)
  const turnInitT = smootherstep(0.51, 0.625, p);
  const sideTurnScaleX = lerp(1.0, 0.96, turnInitT);
  const sideTurnRotateY = -dir * lerp(0, 12, turnInitT);

  // Clean, brief 275ms matched-scale handoff right as Sofia steps into her pivot
  const entryFade = smoothstep(0.0, 0.08, p);
  const sideOpacity = entryFade * (1 - smootherstep(0.565, 0.625, p));
  const frontOpacity = smootherstep(0.560, 0.620, p);

  return {
    active: p < 1,
    progress: p,
    dir,
    travelProgress,
    walkSpeed,
    gaitAmp,
    turnInitT,
    stridePhase,
    stageOffsetH,
    sideOffsetPct,
    frontOffsetPct,
    stageOffsetVw: 0,
    stageScale,
    sideOpacity,
    sideTurnScaleX,
    sideTurnRotateY,
    frontOpacity,
  };
}

/**
 * Computes the frontal Face rig frame synchronized with the lateral walk-in.
 * Face enters at exact 1:1 height & head scale during the in-motion handoff (p = 0.55..0.61)
 * already posed at ±74° three-quarter profile, then executes a fluid sequential human pivot:
 * Eyes -> Head (soft follow-through) -> Shoulders/Torso -> Pelvis & Trailing Pivot Foot -> Wave.
 */
export function computeWalkInFrame(
  elapsedMs: number,
  fromSide: WalkInSide = 'left',
  isMale = false,
  useSideProfileWalk = true
): WalkInFrame {
  const tr = computeWalkInTravel(elapsedMs, fromSide);
  const { progress: p, dir } = tr;

  // Overall posture/leg blend fades out gently after she settles into front-facing poise
  const blend = 1 - smootherstep(0.88, 1.0, p);

  // Overlapping human turn choreography (no rigid stop-then-spin!):
  // Eyes lead -> Head glides first -> Shoulders & Torso follow -> Hips & trailing foot finish
  const headLinear = clamp((p - 0.545) / 0.235, 0, 1);
  const torsoLinear = clamp((p - 0.575) / 0.265, 0, 1);
  const hipLinear = clamp((p - 0.605) / 0.285, 0, 1);

  const headPivotT = easeOutQuart(headLinear);
  const torsoPivotT = smootherstep(0, 1, torsoLinear);
  const hipPivotT = smootherstep(0, 1, hipLinear);

  // Subtle organic head follow-through overshoot as she meets the viewer's gaze
  const headOvershoot =
    Math.sin(clamp((p - 0.74) / 0.16, 0, 1) * Math.PI) * -dir * 2.2;

  // Seamless handoff angles matching the side silhouette's open-shoulder pivot initiation
  const startHeadYaw = 74;
  const startTorsoYaw = 72;
  const startHipYaw = 66;

  const headYaw = dir * startHeadYaw * (1 - headPivotT) + headOvershoot;
  const torsoYaw = dir * startTorsoYaw * (1 - torsoPivotT);
  const hipYaw = dir * startHipYaw * (1 - hipPivotT);

  // Grounded pivot weight-transfer bell as the trailing foot lifts & swings square
  const pivotStepBell = Math.sin(clamp((p - 0.59) / 0.28, 0, 1) * Math.PI);
  const pivotSettleT = smootherstep(0.59, 0.89, p);

  // Eyes lead the turn naturally, locking onto the viewer before the head finishes turning
  const gazeLeadT = easeOutQuart(clamp((p - 0.535) / 0.165, 0, 1));
  const gazeX = -dir * 2.4 * (1 - gazeLeadT);

  // Soft natural head pitch + poised feminine arrival tilt
  const headPitch = lerp(1.0, 0.0, headPivotT) - pivotStepBell * 1.1;
  const headTilt =
    (isMale ? -1.0 : 3.2) * smootherstep(0.70, 0.86, p) * (1 - smootherstep(0.92, 1.0, p));

  // Soft grounded knee cushion & lateral weight shift onto the planted pivot foot
  const bodyOffsetY = pivotStepBell * 3.0;
  const bodyOffsetX = -dir * pivotStepBell * 2.6;
  const pelvisShiftX = dir * (1 - pivotSettleT) * 4.4;
  const leftHipOffsetY = (dir > 0 ? -1 : 1) * pivotStepBell * 2.2;
  const rightHipOffsetY = -leftHipOffsetY;
  const shoulderTilt = (dir > 0 ? 1 : -1) * pivotStepBell * 2.4;
  const shoulderShiftX = -dir * pivotStepBell * 2.1;

  // Trailing foot smoothly peels heel & sweeps gracefully around into balanced front stance
  const isLeftTrailing = dir > 0;
  const trailLift = pivotStepBell;
  const leftKneeX = isLeftTrailing ? -dir * (1 - pivotSettleT) * 14 : dir * (1 - pivotSettleT) * 8;
  const rightKneeX = !isLeftTrailing ? -dir * (1 - pivotSettleT) * 14 : dir * (1 - pivotSettleT) * 8;
  const leftKneeY = isLeftTrailing ? -trailLift * 13 : 1.6 * trailLift;
  const rightKneeY = !isLeftTrailing ? -trailLift * 13 : 1.6 * trailLift;
  const leftKneeBend = isLeftTrailing ? clamp(trailLift * 0.30, 0, 0.38) : clamp(trailLift * 0.08, 0, 0.18);
  const rightKneeBend = !isLeftTrailing ? clamp(trailLift * 0.30, 0, 0.38) : clamp(trailLift * 0.08, 0, 0.18);
  const leftAnkleX = isLeftTrailing ? -dir * (1 - pivotSettleT) * 20 : dir * (1 - pivotSettleT) * 10;
  const rightAnkleX = !isLeftTrailing ? -dir * (1 - pivotSettleT) * 20 : dir * (1 - pivotSettleT) * 10;
  const leftAnkleY = isLeftTrailing ? -trailLift * 11.5 : 0;
  const rightAnkleY = !isLeftTrailing ? -trailLift * 11.5 : 0;
  const leftHeelLift = isLeftTrailing ? trailLift * 0.42 : 0;
  const rightHeelLift = !isLeftTrailing ? trailLift * 0.42 : 0;

  const leftFootTurn = lerp(dir * 0.48, -0.24, hipPivotT);
  const rightFootTurn = lerp(dir * 0.48, 0.24, hipPivotT);
  const leftFootScaleY = 1 + (isLeftTrailing ? -0.04 : 0.04) * (1 - pivotSettleT);
  const rightFootScaleY = 1 + (!isLeftTrailing ? -0.04 : 0.04) * (1 - pivotSettleT);

  // Warm welcoming smile blooms right as her eyes meet the viewer
  const smileBoost =
    smootherstep(0.58, 0.77, p) * (1 - smootherstep(0.94, 1.0, p)) * 0.92;

  // Hair carries realistic rotational momentum trailing the head/shoulder pivot
  const turnSpeed = Math.sin(clamp((p - 0.56) / 0.29, 0, 1) * Math.PI);
  const hairImpulse = dir * turnSpeed * 9.0 * blend;

  const armBlend = 0;
  const neutralHand = (side: 'left' | 'right'): WalkInHandPose => ({
    x: side === 'left' ? 92 : 208,
    y: 548,
    rotate: side === 'left' ? -170 : 170,
    wristWave: 0,
    scale: 0.96,
    opacity: 0,
    backView: 0.92,
    curl: 0.28,
    thumbAngle: -28,
    thumbOppose: 0.24,
    spread: 1,
  });

  return {
    active: tr.active,
    progress: p,
    blend,
    stageOffsetPct: tr.frontOffsetPct,
    stageOffsetVw: 0,
    stageScale: tr.stageScale,
    stageOpacity: useSideProfileWalk ? tr.frontOpacity : smoothstep(0.0, 0.06, p),
    bodyOffsetY,
    bodyOffsetX,
    torsoYaw,
    hipYaw,
    shoulderTilt,
    shoulderShiftX,
    headYaw,
    headPitch,
    headTilt,
    gazeX,
    smileBoost,
    hairImpulse,
    shouldWave: p >= 0.80,
    pelvisShiftX,
    leftHipOffsetY,
    rightHipOffsetY,
    leftKneeX,
    leftKneeY,
    rightKneeX,
    rightKneeY,
    leftKneeBend,
    rightKneeBend,
    leftAnkleX,
    leftAnkleY,
    rightAnkleX,
    rightAnkleY,
    leftHeelLift,
    rightHeelLift,
    leftToeLift: 0,
    rightToeLift: 0,
    leftFootTurn,
    rightFootTurn,
    leftFootScaleY,
    rightFootScaleY,
    armBlend,
    leftHand: neutralHand('left'),
    rightHand: neutralHand('right'),
  };
}
