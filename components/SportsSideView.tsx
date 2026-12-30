import React, { useEffect, useId, useRef, useState } from 'react';
import type { AvatarConfig, FitnessLevel, SportsExerciseId } from '../types.ts';
import {
  DEFAULT_SPORTS_TRAINER_CONFIG,
  SPORTS_EXERCISE_MAP,
  buildWorkoutPlan,
  getExerciseDumbbellScale,
  getExerciseWeightLabel,
  headScaleToSideHeadScale,
} from '../utils/sportsRepertoire.ts';
import {
  computeWalkInTravel,
  WalkInSide,
} from '../utils/walkInAnimation.ts';
import { getSleeveCoverage } from './TorsoClothing';
import { resolveBottomStyle, resolveFootwearStyle } from './LowerBodyLegs';

interface SportsSideViewProps {
  config: AvatarConfig;
  resolvedExerciseId?: SportsExerciseId | null;
  sportsPhase?: 'awaiting-level' | 'prep' | 'active' | 'rest';
  setNumber?: number;
  totalSets?: number;
  repNumber?: number;
  targetReps?: number;
  intensity?: number;
  sportsSyncStartMsRef?: React.MutableRefObject<number>;
  className?: string;
  compact?: boolean;
  walkInMode?: boolean;
  walkInFromSide?: WalkInSide;
  walkInStartMsRef?: React.MutableRefObject<number>;
}

interface Pt {
  x: number;
  y: number;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const m = hex.trim().replace('#', '');
  if (m.length === 3) {
    return [
      parseInt(m[0] + m[0], 16),
      parseInt(m[1] + m[1], 16),
      parseInt(m[2] + m[2], 16),
    ];
  }
  if (m.length !== 6) return null;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return null;
  return [r, g, b];
}

function shadeHex(hex: string, delta: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb;
  return `rgb(${Math.round(clamp(r + delta, 0, 255))}, ${Math.round(clamp(g + delta, 0, 255))}, ${Math.round(clamp(b + delta, 0, 255))})`;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const a = parseHexRgb(hexA);
  const b = parseHexRgb(hexB);
  if (!a || !b) return hexA;
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

function rgbaHex(hex: string, alpha: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

/**
 * Exact 2-bone analytical IK in sagittal (side-profile) plane.
 * bendDir = +1 bends knee FORWARD (+X, facing right); -1 bends elbow BACKWARD (-X).
 */
function solve2BoneIK(
  root: Pt,
  target: Pt,
  L1: number,
  L2: number,
  bendDir: 1 | -1
): { joint: Pt; end: Pt } {
  const dx = target.x - root.x;
  const dy = target.y - root.y;
  const maxR = L1 + L2 - 1.5;
  const minR = Math.abs(L1 - L2) + 2;
  const rawD = Math.hypot(dx, dy);
  const d = clamp(rawD, minR, maxR);
  const inv = rawD > 0.001 ? 1 / rawD : 1;
  const ux = dx * inv;
  const uy = dy * inv;
  const end = { x: root.x + ux * d, y: root.y + uy * d };
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const px = uy * bendDir;
  const py = -ux * bendDir;
  return {
    joint: { x: root.x + ux * a + px * h, y: root.y + uy * a + py * h },
    end,
  };
}

/**
 * Builds a sculpted anatomical limb segment SVG path between p0 and p1
 * with smooth rounded caps and asymmetric muscle contour bulges.
 * frontBulge pushes out toward the limb's right/anterior normal (facing +X when pointing down);
 * backBulge pushes out toward the limb's left/posterior normal.
 */
function buildLimbGeometry(
  p0: Pt,
  p1: Pt,
  r0: number,
  r1: number,
  frontBulge: number,
  backBulge: number,
  bellyT = 0.36
): { path: string; highlightPath: string; shadowPath: string } {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  // Normal pointing toward +X (front) when limb points downward (ux=0, uy=1)
  const nx = uy;
  const ny = -ux;

  const f0 = { x: p0.x + nx * r0, y: p0.y + ny * r0 };
  const b0 = { x: p0.x - nx * r0, y: p0.y - ny * r0 };
  const f1 = { x: p1.x + nx * r1, y: p1.y + ny * r1 };
  const b1 = { x: p1.x - nx * r1, y: p1.y - ny * r1 };

  const fm1 = {
    x: p0.x + ux * len * bellyT + nx * (lerp(r0, r1, bellyT) + frontBulge),
    y: p0.y + uy * len * bellyT + ny * (lerp(r0, r1, bellyT) + frontBulge),
  };
  const fm2 = {
    x: p0.x + ux * len * 0.72 + nx * (lerp(r0, r1, 0.72) + frontBulge * 0.3),
    y: p0.y + uy * len * 0.72 + ny * (lerp(r0, r1, 0.72) + frontBulge * 0.3),
  };

  const bm1 = {
    x: p0.x + ux * len * (bellyT + 0.04) - nx * (lerp(r0, r1, bellyT + 0.04) + backBulge),
    y: p0.y + uy * len * (bellyT + 0.04) - ny * (lerp(r0, r1, bellyT + 0.04) + backBulge),
  };
  const bm2 = {
    x: p0.x + ux * len * 0.74 - nx * (lerp(r0, r1, 0.74) + backBulge * 0.25),
    y: p0.y + uy * len * 0.74 - ny * (lerp(r0, r1, 0.74) + backBulge * 0.25),
  };

  const cap0 = { x: p0.x - ux * (r0 * 0.88), y: p0.y - uy * (r0 * 0.88) };
  const cap1 = { x: p1.x + ux * (r1 * 0.82), y: p1.y + uy * (r1 * 0.82) };

  const f = (n: number) => n.toFixed(1);
  const path = [
    `M ${f(b0.x)},${f(b0.y)}`,
    `Q ${f(cap0.x - nx * r0 * 0.45)},${f(cap0.y - ny * r0 * 0.45)} ${f(cap0.x)},${f(cap0.y)}`,
    `Q ${f(cap0.x + nx * r0 * 0.45)},${f(cap0.y + ny * r0 * 0.45)} ${f(f0.x)},${f(f0.y)}`,
    `C ${f(fm1.x)},${f(fm1.y)} ${f(fm2.x)},${f(fm2.y)} ${f(f1.x)},${f(f1.y)}`,
    `Q ${f(cap1.x + nx * r1 * 0.45)},${f(cap1.y + ny * r1 * 0.45)} ${f(cap1.x)},${f(cap1.y)}`,
    `Q ${f(cap1.x - nx * r1 * 0.45)},${f(cap1.y - ny * r1 * 0.45)} ${f(b1.x)},${f(b1.y)}`,
    `C ${f(bm2.x)},${f(bm2.y)} ${f(bm1.x)},${f(bm1.y)} ${f(b0.x)},${f(b0.y)}`,
    'Z',
  ].join(' ');

  const hlStart = {
    x: p0.x + ux * len * 0.14 + nx * (r0 * 0.48),
    y: p0.y + uy * len * 0.14 + ny * (r0 * 0.48),
  };
  const hlMid = {
    x: p0.x + ux * len * 0.46 + nx * (lerp(r0, r1, 0.46) * 0.56 + frontBulge * 0.42),
    y: p0.y + uy * len * 0.46 + ny * (lerp(r0, r1, 0.46) * 0.56 + frontBulge * 0.42),
  };
  const hlEnd = {
    x: p0.x + ux * len * 0.84 + nx * (r1 * 0.36),
    y: p0.y + uy * len * 0.84 + ny * (r1 * 0.36),
  };
  const highlightPath = `M ${f(hlStart.x)},${f(hlStart.y)} Q ${f(hlMid.x)},${f(hlMid.y)} ${f(hlEnd.x)},${f(hlEnd.y)}`;

  const shStart = {
    x: p0.x + ux * len * 0.16 - nx * (r0 * 0.52),
    y: p0.y + uy * len * 0.16 - ny * (r0 * 0.52),
  };
  const shMid = {
    x: p0.x + ux * len * 0.48 - nx * (lerp(r0, r1, 0.48) * 0.58 + backBulge * 0.42),
    y: p0.y + uy * len * 0.48 - ny * (lerp(r0, r1, 0.48) * 0.58 + backBulge * 0.42),
  };
  const shEnd = {
    x: p0.x + ux * len * 0.84 - nx * (r1 * 0.38),
    y: p0.y + uy * len * 0.84 - ny * (r1 * 0.38),
  };
  const shadowPath = `M ${f(shStart.x)},${f(shStart.y)} Q ${f(shMid.x)},${f(shMid.y)} ${f(shEnd.x)},${f(shEnd.y)}`;

  return { path, highlightPath, shadowPath };
}

/**
 * Builds ONE single continuous anatomical leg silhouette from hip -> knee -> ankle.
 * Eliminates all segmented ball-jointed doll seams across the hip and knee:
 * - C1 tangent-continuous front contour over the patella (kneecap)
 * - Sculpted quadriceps, graceful tibial front, tapered ankle, Achilles hollow, calf belly & hamstring
 * - Open outer silhouette stroke (no harsh dome line cutting across the hip!)
 * - Soft bend-reactive popliteal crease behind the knee
 */
function buildUnifiedLegSilhouette(
  hip: Pt,
  knee: Pt,
  ankle: Pt,
  rHip: number,
  rKnee: number,
  rAnkle: number,
  opts: { isTailored: boolean; isMale: boolean }
): {
  fillPath: string;
  outlinePath: string;
  kneeCreasePath: string;
  kneeBend: number;
  highlightPath: string;
  shadowPath: string;
} {
  const f = (n: number) => n.toFixed(1);
  const { isTailored, isMale } = opts;

  const dx1 = knee.x - hip.x;
  const dy1 = knee.y - hip.y;
  const L1 = Math.max(1, Math.hypot(dx1, dy1));
  const u1x = dx1 / L1;
  const u1y = dy1 / L1;
  const n1x = u1y;
  const n1y = -u1x;

  const dx2 = ankle.x - knee.x;
  const dy2 = ankle.y - knee.y;
  const L2 = Math.max(1, Math.hypot(dx2, dy2));
  const u2x = dx2 / L2;
  const u2y = dy2 / L2;
  const n2x = u2y;
  const n2y = -u2x;

  const dot = clamp(u1x * u2x + u1y * u2y, -1, 1);
  const bendAngle = Math.acos(dot); // 0 straight -> ~1.0 rad flexed
  const bendNorm = clamp(bendAngle / 1.15, 0, 1);

  // Forward bisector normal (+X) and tangent vector through the knee joint
  const bLen = Math.hypot(n1x + n2x, n1y + n2y);
  const bnx = bLen > 0.001 ? (n1x + n2x) / bLen : n1x;
  const bny = bLen > 0.001 ? (n1y + n2y) / bLen : n1y;
  const tLen = Math.hypot(u1x + u2x, u1y + u2y);
  const tx = tLen > 0.001 ? (u1x + u2x) / tLen : u1x;
  const ty = tLen > 0.001 ? (u1y + u2y) / tLen : u1y;
  const miter = clamp(1 / Math.max(0.76, Math.cos(bendAngle * 0.5)), 1.0, 1.2);

  // Organic muscle/fabric drape bulges matching frontal LowerBodyLegs thigh & calf volume
  const quadBulge = isTailored ? (isMale ? 2.8 : 2.6) : (isMale ? 4.2 : 3.8);
  const hamBulge = isTailored ? (isMale ? 3.2 : 3.2) : (isMale ? 4.0 : 4.2);
  const calfBulge = isTailored ? (isMale ? 2.8 : 2.6) : (isMale ? 5.2 : 4.8);

  // Hip anchor points (cap sits invisibly inside pelvis so hip blends seamlessly!)
  const hipF = { x: hip.x + n1x * rHip, y: hip.y + n1y * rHip };
  const hipB = { x: hip.x - n1x * (rHip * 1.08), y: hip.y - n1y * (rHip * 1.08) };
  const hipCap = { x: hip.x - u1x * (rHip * 0.52), y: hip.y - u1y * (rHip * 0.52) };

  // Front contour: quadriceps -> smooth C1 patella -> tibial shin -> ankle front
  const q1 = {
    x: hip.x + u1x * (L1 * 0.32) + n1x * (lerp(rHip, rKnee, 0.32) + quadBulge),
    y: hip.y + u1y * (L1 * 0.32) + n1y * (lerp(rHip, rKnee, 0.32) + quadBulge),
  };
  const kneeF = {
    x: knee.x + bnx * (rKnee * (1.02 + 0.06 * bendNorm) * miter),
    y: knee.y + bny * (rKnee * (1.02 + 0.06 * bendNorm) * miter),
  };
  const kneeFIn = { x: kneeF.x - tx * (L1 * 0.16), y: kneeF.y - ty * (L1 * 0.16) };
  const kneeFOut = { x: kneeF.x + tx * (L2 * 0.14), y: kneeF.y + ty * (L2 * 0.14) };
  const shinF2 = {
    x: knee.x + u2x * (L2 * 0.68) + n2x * (lerp(rKnee, rAnkle, 0.68) - (isTailored ? 0.1 : 0.65)),
    y: knee.y + u2y * (L2 * 0.68) + n2y * (lerp(rKnee, rAnkle, 0.68) - (isTailored ? 0.1 : 0.65)),
  };
  const ankleF = { x: ankle.x + n2x * rAnkle, y: ankle.y + n2y * rAnkle };
  const ankleB = { x: ankle.x - n2x * (rAnkle * 1.02), y: ankle.y - n2y * (rAnkle * 1.02) };
  const ankleMid = {
    x: ankle.x + u2x * (isTailored ? 3.2 : 1.4),
    y: ankle.y + u2y * (isTailored ? 3.2 : 1.4),
  };

  // Back contour: ankle -> Achilles hollow -> gastrocnemius calf belly -> popliteal bend -> hamstring -> hip
  const achilles = {
    x: knee.x + u2x * (L2 * 0.78) - n2x * (lerp(rKnee, rAnkle, 0.78) - (isTailored ? 0.25 : 0.9)),
    y: knee.y + u2y * (L2 * 0.78) - n2y * (lerp(rKnee, rAnkle, 0.78) - (isTailored ? 0.25 : 0.9)),
  };
  const calfPeak = {
    x: knee.x + u2x * (L2 * 0.34) - n2x * (lerp(rKnee, rAnkle, 0.34) + calfBulge),
    y: knee.y + u2y * (L2 * 0.34) - n2y * (lerp(rKnee, rAnkle, 0.34) + calfBulge),
  };
  const kneeB = {
    x: knee.x - bnx * (rKnee * (0.94 - 0.13 * bendNorm)),
    y: knee.y - bny * (rKnee * (0.94 - 0.13 * bendNorm)),
  };
  const kneeBOut = { x: kneeB.x + tx * (L2 * 0.11), y: kneeB.y + ty * (L2 * 0.11) };
  const kneeBIn = { x: kneeB.x - tx * (L1 * 0.13), y: kneeB.y - ty * (L1 * 0.13) };
  const ham1 = {
    x: hip.x + u1x * (L1 * 0.34) - n1x * (lerp(rHip, rKnee, 0.34) + hamBulge),
    y: hip.y + u1y * (L1 * 0.34) - n1y * (lerp(rHip, rKnee, 0.34) + hamBulge),
  };

  const frontCurve = `C ${f(q1.x)},${f(q1.y)} ${f(kneeFIn.x)},${f(kneeFIn.y)} ${f(kneeF.x)},${f(kneeF.y)} C ${f(kneeFOut.x)},${f(kneeFOut.y)} ${f(shinF2.x)},${f(shinF2.y)} ${f(ankleF.x)},${f(ankleF.y)}`;
  const backCurve = `C ${f(achilles.x)},${f(achilles.y)} ${f(calfPeak.x)},${f(calfPeak.y)} ${f(kneeBOut.x)},${f(kneeBOut.y)} Q ${f(kneeB.x)},${f(kneeB.y)} ${f(kneeBIn.x)},${f(kneeBIn.y)} C ${f(ham1.x)},${f(ham1.y)} ${f(hipB.x + u1x * 8)},${f(hipB.y + u1y * 8)} ${f(hipB.x)},${f(hipB.y)}`;

  const fillPath = [
    `M ${f(hipB.x)},${f(hipB.y)}`,
    `Q ${f(hipCap.x)},${f(hipCap.y)} ${f(hipF.x)},${f(hipF.y)}`,
    frontCurve,
    `Q ${f(ankleMid.x)},${f(ankleMid.y)} ${f(ankleB.x)},${f(ankleB.y)}`,
    backCurve,
    'Z',
  ].join(' ');

  // Open silhouette contour: NO hard dark cap line cutting across the hip joint!
  const outlinePath = [
    `M ${f(hipF.x)},${f(hipF.y)}`,
    frontCurve,
    isTailored ? `Q ${f(ankleMid.x)},${f(ankleMid.y)} ${f(ankleB.x)},${f(ankleB.y)}` : `M ${f(ankleB.x)},${f(ankleB.y)}`,
    backCurve,
  ].join(' ');

  // Delicate popliteal fold crease behind the knee (scales gently with bendAngle)
  const creaseIn = {
    x: kneeB.x + bnx * (rKnee * (0.48 + 0.24 * bendNorm)) - tx * 2.2,
    y: kneeB.y + bny * (rKnee * (0.48 + 0.24 * bendNorm)) - ty * 2.2,
  };
  const creaseCtrl = {
    x: (kneeB.x + creaseIn.x) * 0.5 + tx * 2.4,
    y: (kneeB.y + creaseIn.y) * 0.5 + ty * 2.4,
  };
  const kneeCreasePath = `M ${f(kneeB.x)},${f(kneeB.y)} Q ${f(creaseCtrl.x)},${f(creaseCtrl.y)} ${f(creaseIn.x)},${f(creaseIn.y)}`;

  // Continuous front light & rear depth strokes flowing unbroken down the entire leg
  const hl0 = { x: hip.x + u1x * (L1 * 0.16) + n1x * (rHip * 0.44), y: hip.y + u1y * (L1 * 0.16) + n1y * (rHip * 0.44) };
  const hlK = { x: knee.x + bnx * (rKnee * 0.52), y: knee.y + bny * (rKnee * 0.52) };
  const hl1 = { x: knee.x + u2x * (L2 * 0.78) + n2x * (rAnkle * 0.48), y: knee.y + u2y * (L2 * 0.78) + n2y * (rAnkle * 0.48) };
  const highlightPath = `M ${f(hl0.x)},${f(hl0.y)} Q ${f(hlK.x)},${f(hlK.y)} ${f(hl1.x)},${f(hl1.y)}`;

  const sh0 = { x: hip.x + u1x * (L1 * 0.20) - n1x * (rHip * 0.52), y: hip.y + u1y * (L1 * 0.20) - n1y * (rHip * 0.52) };
  const shK = { x: knee.x - bnx * (rKnee * 0.44), y: knee.y - bny * (rKnee * 0.44) };
  const sh1 = { x: knee.x + u2x * (L2 * 0.72) - n2x * (rAnkle * 0.52), y: knee.y + u2y * (L2 * 0.72) - n2y * (rAnkle * 0.52) };
  const shadowPath = `M ${f(sh0.x)},${f(sh0.y)} Q ${f(shK.x)},${f(shK.y)} ${f(sh1.x)},${f(sh1.y)}`;

  return { fillPath, outlinePath, kneeCreasePath, kneeBend: bendNorm, highlightPath, shadowPath };
}

/**
 * Builds ONE single continuous anatomical arm (or long sleeve) silhouette from shoulder -> elbow -> wrist/cuff.
 * Eliminates all doll-like overlapping elbow rings and harsh shoulder-socket ovals:
 * - Smooth deltoid -> biceps -> subtle antecubital inner-elbow fold -> forearm -> slender wrist
 * - Continuous outer triceps -> rounded olecranon elbow bend -> ulna contour
 * - Open shoulder outline so the near arm & sleeve flow organically out of the blazer/torso
 */
function buildUnifiedArmSilhouette(
  sh: Pt,
  el: Pt,
  wrist: Pt,
  rSh: number,
  rEl: number,
  rWrist: number,
  stopFrac = 1.0,
  opts: { isSleeve?: boolean; isMale?: boolean } = {}
): {
  fillPath: string;
  outlinePath: string;
  elbowCreasePath: string;
  elbowBend: number;
  highlightPath: string;
  endPt: Pt;
  endF: Pt;
  endB: Pt;
  dir: Pt;
  normal: Pt;
} {
  const f = (n: number) => n.toFixed(1);
  const { isSleeve = false, isMale = false } = opts;

  const dx1 = el.x - sh.x;
  const dy1 = el.y - sh.y;
  const L1 = Math.max(1, Math.hypot(dx1, dy1));
  const u1x = dx1 / L1;
  const u1y = dy1 / L1;
  const n1x = u1y;
  const n1y = -u1x;

  const fullDx2 = wrist.x - el.x;
  const fullDy2 = wrist.y - el.y;
  const endPt = { x: el.x + fullDx2 * stopFrac, y: el.y + fullDy2 * stopFrac };
  const dx2 = endPt.x - el.x;
  const dy2 = endPt.y - el.y;
  const L2 = Math.max(1, Math.hypot(dx2, dy2));
  const u2x = dx2 / L2;
  const u2y = dy2 / L2;
  const n2x = u2y;
  const n2y = -u2x;

  const dot = clamp(u1x * u2x + u1y * u2y, -1, 1);
  const bendAngle = Math.acos(dot);
  const bendNorm = clamp(bendAngle / 1.15, 0, 1);

  // Detect which normal side is the INNER elbow crease (cross product u1 x u2)
  // In SVG (Y down), u1=(0,1) down, u2=(0.4,0.9) forward (+X): cross = u1x*u2y - u1y*u2x = -0.4 < 0 -> front (+n) is INNER crease!
  const cross = u1x * u2y - u1y * u2x;
  const frontIsInner = cross <= 0;

  const bLen = Math.hypot(n1x + n2x, n1y + n2y);
  const bnx = bLen > 0.001 ? (n1x + n2x) / bLen : n1x;
  const bny = bLen > 0.001 ? (n1y + n2y) / bLen : n1y;
  const tLen = Math.hypot(u1x + u2x, u1y + u2y);
  const tx = tLen > 0.001 ? (u1x + u2x) / tLen : u1x;
  const ty = tLen > 0.001 ? (u1y + u2y) / tLen : u1y;
  const miter = clamp(1 / Math.max(0.78, Math.cos(bendAngle * 0.5)), 1.0, 1.18);

  const bicepsBulge = isSleeve ? 1.0 : (isMale ? 2.2 : 1.3);
  const tricepsBulge = isSleeve ? 1.1 : (isMale ? 2.1 : 1.4);
  const foreFBulge = isSleeve ? 0.8 : (isMale ? 1.8 : 1.1);
  const foreBBulge = isSleeve ? 0.9 : (isMale ? 1.4 : 0.9);

  const shF = { x: sh.x + n1x * rSh, y: sh.y + n1y * rSh };
  const shB = { x: sh.x - n1x * (rSh * 1.04), y: sh.y - n1y * (rSh * 1.04) };
  const shCap = { x: sh.x - u1x * (rSh * 0.78), y: sh.y - u1y * (rSh * 0.78) };

  // Start the visible front stroke slightly below the front armhole so shoulder blends invisibly into torso/blazer!
  const shFStrokeStart = {
    x: sh.x + u1x * (L1 * 0.22) + n1x * (lerp(rSh, rEl, 0.22) + bicepsBulge * 0.45),
    y: sh.y + u1y * (L1 * 0.22) + n1y * (lerp(rSh, rEl, 0.22) + bicepsBulge * 0.45),
  };

  const rElF = frontIsInner ? rEl * (0.94 - 0.11 * bendNorm) : rEl * (1.03 + 0.07 * bendNorm) * miter;
  const rElB = frontIsInner ? rEl * (1.03 + 0.07 * bendNorm) * miter : rEl * (0.94 - 0.11 * bendNorm);

  const elF = { x: el.x + bnx * rElF, y: el.y + bny * rElF };
  const elB = { x: el.x - bnx * rElB, y: el.y - bny * rElB };

  const bic = {
    x: sh.x + u1x * (L1 * 0.46) + n1x * (lerp(rSh, rEl, 0.46) + bicepsBulge),
    y: sh.y + u1y * (L1 * 0.46) + n1y * (lerp(rSh, rEl, 0.46) + bicepsBulge),
  };
  const tri = {
    x: sh.x + u1x * (L1 * 0.44) - n1x * (lerp(rSh, rEl, 0.44) + tricepsBulge),
    y: sh.y + u1y * (L1 * 0.44) - n1y * (lerp(rSh, rEl, 0.44) + tricepsBulge),
  };
  const foreF = {
    x: el.x + u2x * (L2 * 0.36) + n2x * (lerp(rEl, rWrist, 0.36) + foreFBulge),
    y: el.y + u2y * (L2 * 0.36) + n2y * (lerp(rEl, rWrist, 0.36) + foreFBulge),
  };
  const foreB = {
    x: el.x + u2x * (L2 * 0.38) - n2x * (lerp(rEl, rWrist, 0.38) + foreBBulge),
    y: el.y + u2y * (L2 * 0.38) - n2y * (lerp(rEl, rWrist, 0.38) + foreBBulge),
  };

  const endF = { x: endPt.x + n2x * rWrist, y: endPt.y + n2y * rWrist };
  const endB = { x: endPt.x - n2x * rWrist, y: endPt.y - n2y * rWrist };
  const endCap = { x: endPt.x + u2x * (isSleeve ? 1.4 : 2.2), y: endPt.y + u2y * (isSleeve ? 1.4 : 2.2) };

  const elFIn = { x: elF.x - tx * (L1 * 0.14), y: elF.y - ty * (L1 * 0.14) };
  const elFOut = { x: elF.x + tx * (L2 * 0.14), y: elF.y + ty * (L2 * 0.14) };
  const elBOut = { x: elB.x + tx * (L2 * 0.15), y: elB.y + ty * (L2 * 0.15) };
  const elBIn = { x: elB.x - tx * (L1 * 0.16), y: elB.y - ty * (L1 * 0.16) };

  const fillPath = [
    `M ${f(shB.x)},${f(shB.y)}`,
    `Q ${f(shCap.x - n1x * rSh * 0.42)},${f(shCap.y - n1y * rSh * 0.42)} ${f(shCap.x)},${f(shCap.y)}`,
    `Q ${f(shCap.x + n1x * rSh * 0.42)},${f(shCap.y + n1y * rSh * 0.42)} ${f(shF.x)},${f(shF.y)}`,
    `C ${f(bic.x)},${f(bic.y)} ${f(elFIn.x)},${f(elFIn.y)} ${f(elF.x)},${f(elF.y)}`,
    `C ${f(elFOut.x)},${f(elFOut.y)} ${f(foreF.x)},${f(foreF.y)} ${f(endF.x)},${f(endF.y)}`,
    `Q ${f(endCap.x)},${f(endCap.y)} ${f(endB.x)},${f(endB.y)}`,
    `C ${f(foreB.x)},${f(foreB.y)} ${f(elBOut.x)},${f(elBOut.y)} ${f(elB.x)},${f(elB.y)}`,
    `C ${f(elBIn.x)},${f(elBIn.y)} ${f(tri.x)},${f(tri.y)} ${f(shB.x)},${f(shB.y)}`,
    'Z',
  ].join(' ');

  // Open organic contour stroke: leaves the shoulder dome open so arm merges naturally into blazer/shoulder!
  const outlinePath = [
    `M ${f(shFStrokeStart.x)},${f(shFStrokeStart.y)}`,
    `Q ${f(bic.x)},${f(bic.y)} ${f(elF.x)},${f(elF.y)}`,
    `C ${f(elFOut.x)},${f(elFOut.y)} ${f(foreF.x)},${f(foreF.y)} ${f(endF.x)},${f(endF.y)}`,
    isSleeve ? `Q ${f(endCap.x)},${f(endCap.y)} ${f(endB.x)},${f(endB.y)}` : `M ${f(endB.x)},${f(endB.y)}`,
    `C ${f(foreB.x)},${f(foreB.y)} ${f(elBOut.x)},${f(elBOut.y)} ${f(elB.x)},${f(elB.y)}`,
    `C ${f(elBIn.x)},${f(elBIn.y)} ${f(tri.x)},${f(tri.y)} ${f(shB.x)},${f(shB.y)}`,
  ].join(' ');

  // Delicate inner-elbow fabric/skin crease
  const innerEl = frontIsInner ? elF : elB;
  const inwardDirX = frontIsInner ? -bnx : bnx;
  const inwardDirY = frontIsInner ? -bny : bny;
  const crEnd = {
    x: innerEl.x + inwardDirX * (rEl * (0.55 + 0.22 * bendNorm)) + tx * 1.4,
    y: innerEl.y + inwardDirY * (rEl * (0.55 + 0.22 * bendNorm)) + ty * 1.4,
  };
  const elbowCreasePath = `M ${f(innerEl.x)},${f(innerEl.y)} Q ${f((innerEl.x + crEnd.x) * 0.5 - tx * 1.6)},${f((innerEl.y + crEnd.y) * 0.5 - ty * 1.6)} ${f(crEnd.x)},${f(crEnd.y)}`;

  // Continuous front light sheen flowing unbroken along deltoid -> forearm
  const hl0 = { x: sh.x + u1x * (L1 * 0.16) + n1x * (rSh * 0.42), y: sh.y + u1y * (L1 * 0.16) + n1y * (rSh * 0.42) };
  const hlE = { x: el.x + bnx * (rEl * 0.32), y: el.y + bny * (rEl * 0.32) };
  const hl1 = { x: el.x + u2x * (L2 * 0.78) + n2x * (rWrist * 0.40), y: el.y + u2y * (L2 * 0.78) + n2y * (rWrist * 0.40) };
  const highlightPath = `M ${f(hl0.x)},${f(hl0.y)} Q ${f(hlE.x)},${f(hlE.y)} ${f(hl1.x)},${f(hl1.y)}`;

  return {
    fillPath,
    outlinePath,
    elbowCreasePath,
    elbowBend: bendNorm,
    highlightPath,
    endPt,
    endF,
    endB,
    dir: { x: u2x, y: u2y },
    normal: { x: n2x, y: n2y },
  };
}

interface SidePose {
  hip: Pt;
  torsoAngleDeg: number; // + = leaning forward (+X, facing right)
  headPitchDeg: number;
  nearFoot: Pt;
  farFoot: Pt;
  nearHeelLift: number; // 0..1
  farHeelLift: number; // 0..1
  nearHand: Pt;
  farHand: Pt;
  nearElbowFwd: boolean;
  farElbowFwd: boolean;
  nearArmBendOverride?: 1 | -1;
  farArmBendOverride?: 1 | -1;
  armLengthScale?: number; // 0.3..1.0 lateral foreshortening when arms sweep straight out sideways
  nearShoulderOffset: Pt;
  farShoulderOffset: Pt;
  airGap: number;
  phaseLabel: string;
  fistMode?: boolean;
  hairBounce?: number;
  torsoTwist?: number; // -1..1 apparent thoracic rotation for side-view twist cues
  breath?: number; // -1..1 subtle respiratory chest expansion
  nearWristLagDeg?: number;
  farWristLagDeg?: number;
  nearFingerWave?: number; // -1..1 secondary inertial trail for loose swaying fingers
  farFingerWave?: number;
  blinkAmount?: number; // 0..1 natural eyelid blink during walk-in
}

const FLOOR_Y = 491;
// Matched 1:1 to Face.tsx full-body proportions (Front viewBox 1114 -> Side viewBox 574 at default avatarHeight 0.95)
const THIGH_L = 114;
const SHIN_L = 98;
const TORSO_L = 104;
const UPPER_ARM_L = 63;
const FORE_ARM_L = 61;
const BASE_HIP_Y = FLOOR_Y - (THIGH_L + SHIN_L) - 12; // 267 (exact ankle flush with FLOOR_Y - 12)

function computeSidePose(
  exId: SportsExerciseId,
  elapsedSec: number,
  tempoScale: number,
  intensity = 0.55
): SidePose {
  const def = SPORTS_EXERCISE_MAP[exId] ?? SPORTS_EXERCISE_MAP.squat;
  const speed = clamp(tempoScale, 0.55, 1.65);
  const cycle = Math.max(0.75, def.cycleSec / speed);
  const ph = (((elapsedSec % cycle) + cycle) % cycle) / cycle;
  const wave = Math.sin(ph * Math.PI * 2);
  const posWave = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);
  const sideFlip = wave >= 0 ? 1 : -1;

  const base: SidePose = {
    hip: { x: 168, y: BASE_HIP_Y },
    torsoAngleDeg: 2,
    headPitchDeg: 0,
    nearFoot: { x: 172, y: FLOOR_Y - 12 },
    farFoot: { x: 164, y: FLOOR_Y - 12 },
    nearHeelLift: 0,
    farHeelLift: 0,
    nearHand: { x: 174, y: BASE_HIP_Y + 24 },
    farHand: { x: 168, y: BASE_HIP_Y + 22 },
    nearElbowFwd: false,
    farElbowFwd: false,
    nearShoulderOffset: { x: 0, y: 0 },
    farShoulderOffset: { x: 0, y: 0 },
    airGap: 0,
    phaseLabel: 'Postura neutra',
    fistMode: Boolean(def.usesDumbbells),
    hairBounce: wave * 2.5,
    torsoTwist: 0,
  };

  switch (exId) {
    case 'squat': {
      const d = Math.pow(posWave, 1.08);
      base.hip = { x: 168 - d * 44, y: BASE_HIP_Y + d * 68 };
      base.torsoAngleDeg = 4 + d * 26;
      base.headPitchDeg = -d * 14;
      base.nearFoot = { x: 178, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      const tRad = (base.torsoAngleDeg * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      const fwdReach = UPPER_ARM_L + FORE_ARM_L - 10;
      base.nearHand = { x: lerp(174, shX + fwdReach, d), y: lerp(BASE_HIP_Y + 6, shY + 12, d) };
      base.farHand = { x: lerp(170, shX + fwdReach - 4, d), y: lerp(BASE_HIP_Y + 4, shY + 10, d) };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = d * 12;
      base.phaseLabel = d > 0.72 ? 'Quadril atrás · Paralelo' : ph < 0.5 ? 'Descendo' : 'Empurre o chão';
      break;
    }

    case 'dumbbell-squat': {
      const d = Math.pow(posWave, 1.08);
      base.hip = { x: 165 - d * 40, y: BASE_HIP_Y + 10 + d * 58 };
      base.torsoAngleDeg = 5 + d * 22;
      base.headPitchDeg = -d * 12;
      base.nearFoot = { x: 180, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      const tRad = (base.torsoAngleDeg * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      // High front-rack position: dumbbells held cleanly at shoulder height with elbows tucked down (bendDir=-1)
      base.nearHand = { x: shX + 20, y: shY + 4 };
      base.farHand = { x: shX + 26, y: shY + 1 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = d * 11;
      base.phaseLabel = d > 0.72 ? 'Coluna reta c/ peso' : ph < 0.5 ? 'Descendo' : 'Subindo firme';
      break;
    }

    case 'lunge': {
      const d = Math.abs(wave);
      const nearIsFront = sideFlip > 0;
      base.hip = { x: 168, y: BASE_HIP_Y + d * 56 };
      base.torsoAngleDeg = 4 + d * 5;
      base.nearFoot = nearIsFront
        ? { x: 170 + d * 68, y: FLOOR_Y - 12 }
        : { x: 166 - d * 74, y: FLOOR_Y - 12 };
      base.farFoot = nearIsFront
        ? { x: 166 - d * 74, y: FLOOR_Y - 12 }
        : { x: 170 + d * 68, y: FLOOR_Y - 12 };
      base.nearHeelLift = nearIsFront ? 0 : d * 0.92;
      base.farHeelLift = nearIsFront ? d * 0.92 : 0;
      base.nearHand = { x: 174 + (nearIsFront ? -d * 28 : d * 32), y: base.hip.y - 10 + (nearIsFront ? 10 : -8) };
      base.farHand = { x: 168 + (nearIsFront ? d * 32 : -d * 28), y: base.hip.y - 10 + (nearIsFront ? -8 : 10) };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = d * 9;
      base.phaseLabel = d > 0.55 ? '90° nos dois joelhos' : 'Alternando base';
      break;
    }

    case 'jumping-jacks': {
      const open = posWave;
      const theta = open * Math.PI;
      const wideSweep = Math.sin(theta);
      const air = open * 20 + wideSweep * 14;
      base.airGap = air;
      base.hip = { x: 168, y: BASE_HIP_Y - air };
      base.torsoAngleDeg = 2 - open * 2;
      base.nearFoot = { x: 172 + open * 15, y: FLOOR_Y - 12 - air };
      base.farFoot = { x: 164 - open * 15, y: FLOOR_Y - 12 - air };
      base.nearHeelLift = open * 0.55;
      base.farHeelLift = open * 0.55;
      const shY = base.hip.y - TORSO_L + 8;
      // Arms travel out laterally (perpendicular to side view), so foreshorten arm length smoothly at T-pose
      // and keep both arms on the SAME continuous bendDir (-1) with zero flip/break at open = 0.5.
      const armAng = lerp(Math.PI * 0.5, -Math.PI * 0.5, open);
      const armScale = 1 - wideSweep * 0.70;
      const reach = (UPPER_ARM_L + FORE_ARM_L - 3) * armScale;
      const fwdCurve = wideSweep * 14;
      base.armLengthScale = armScale;
      base.nearHand = { x: 168 + fwdCurve, y: shY + Math.sin(armAng) * reach };
      base.farHand = { x: 174 + fwdCurve * 0.9, y: shY + Math.sin(armAng) * reach + 1.5 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = wideSweep * 18 + open * 6;
      base.phaseLabel = open > 0.76 ? 'Palmas no alto!' : open < 0.20 ? 'Fecha junto' : 'Abrindo braços!';
      break;
    }

    case 'overhead-press': {
      const press = posWave;
      base.hip = { x: 164, y: BASE_HIP_Y + 10 };
      base.nearFoot = { x: 178, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      base.torsoAngleDeg = 4;
      const tRad = (4 * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      const reach = UPPER_ARM_L + FORE_ARM_L - 4;
      base.headPitchDeg = -press * 5;
      base.nearHand = { x: shX + (1 - press) * 18, y: lerp(shY - 6, shY - reach, press) };
      base.farHand = { x: shX + 6 + (1 - press) * 16, y: lerp(shY - 4, shY - reach + 3, press) };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = Math.sin(ph * Math.PI * 2) * 5.5;
      base.phaseLabel = press > 0.7 ? 'Alinhado acima da cabeça' : 'Empurro vertical';
      break;
    }

    case 'lateral-raise': {
      const lift = posWave;
      base.hip = { x: 164, y: BASE_HIP_Y + 10 };
      base.nearFoot = { x: 178, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      const tRad = (5 * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      base.torsoAngleDeg = 5;
      // Arms abduct sideways in the scapular plane (slightly forward), so foreshorten smoothly
      // and lock bendDir (-1) to prevent the elbow from snapping backward into a sharp "V".
      const armScale = lerp(1.0, 0.34, Math.sin(lift * Math.PI * 0.5));
      const reach = (UPPER_ARM_L + FORE_ARM_L - 6) * armScale;
      const armAng = lerp(Math.PI * 0.5, 0.08, lift);
      base.armLengthScale = armScale;
      base.nearHand = { x: shX + Math.cos(armAng) * reach + lift * 4, y: shY + Math.sin(armAng) * reach };
      base.farHand = { x: shX + 5 + Math.cos(armAng) * reach + lift * 4, y: shY + Math.sin(armAng) * reach - 1 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = Math.sin(ph * Math.PI * 2) * 5.0;
      base.phaseLabel = lift > 0.72 ? 'Linha dos ombros' : 'Elevação lateral';
      break;
    }

    case 'front-raise': {
      const nearLift = Math.pow(Math.max(0, wave), 0.85);
      const farLift = Math.pow(Math.max(0, -wave), 0.85);
      base.hip = { x: 164, y: BASE_HIP_Y + 10 };
      base.nearFoot = { x: 178, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      const tRad = (5 * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      const reach = UPPER_ARM_L + FORE_ARM_L - 6;
      const nAng = lerp(Math.PI * 0.44, 0.06, nearLift);
      const fAng = lerp(Math.PI * 0.44, 0.06, farLift);
      base.torsoAngleDeg = 5;
      base.nearHand = { x: shX + Math.cos(nAng) * reach, y: shY + Math.sin(nAng) * reach };
      base.farHand = { x: shX + 6 + Math.cos(fAng) * reach, y: shY + Math.sin(fAng) * reach };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = (nearLift - farLift) * 5.0;
      base.phaseLabel = nearLift > 0.25 || farLift > 0.25 ? 'Braço reto à frente' : 'Tronco imóvel';
      break;
    }

    case 'bicep-curl': {
      const nearCurl = Math.max(0, wave);
      const farCurl = Math.max(0, -wave);
      base.hip = { x: 164, y: BASE_HIP_Y + 10 };
      base.nearFoot = { x: 178, y: FLOOR_Y - 12 };
      base.farFoot = { x: 166, y: FLOOR_Y - 12 };
      base.torsoAngleDeg = 4;
      const tRad = (4 * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      const elY = shY + UPPER_ARM_L;
      const nAng = lerp(Math.PI * 0.5, -Math.PI * 0.34, nearCurl);
      const fAng = lerp(Math.PI * 0.5, -Math.PI * 0.34, farCurl);
      base.nearHand = { x: shX + Math.cos(nAng) * FORE_ARM_L, y: elY + Math.sin(nAng) * FORE_ARM_L };
      base.farHand = { x: shX + 6 + Math.cos(fAng) * FORE_ARM_L, y: elY + Math.sin(fAng) * FORE_ARM_L };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = (nearCurl - farCurl) * 4.5;
      base.phaseLabel = nearCurl > 0.25 || farCurl > 0.25 ? 'Cotovelo fixo no tronco' : 'Descida controlada';
      break;
    }

    case 'high-knees': {
      const nearUp = Math.max(0, wave);
      const farUp = Math.max(0, -wave);
      const air = Math.abs(wave) * 16;
      base.airGap = air;
      base.hip = { x: 168, y: BASE_HIP_Y - air };
      base.torsoAngleDeg = 8;
      base.nearFoot = nearUp > 0.02
        ? { x: 172 + nearUp * 78, y: FLOOR_Y - 12 - air - nearUp * 112 }
        : { x: 170 - farUp * 10, y: FLOOR_Y - 12 - air };
      base.farFoot = farUp > 0.02
        ? { x: 167 + farUp * 78, y: FLOOR_Y - 12 - air - farUp * 112 }
        : { x: 166 - nearUp * 10, y: FLOOR_Y - 12 - air };
      base.nearHeelLift = nearUp * 0.8 + 0.15;
      base.farHeelLift = farUp * 0.8 + 0.15;
      const tRad = (8 * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      base.nearHand = { x: shX + (farUp - nearUp) * 44, y: shY + 52 - farUp * 20 };
      base.farHand = { x: shX + 5 + (nearUp - farUp) * 44, y: shY + 52 - nearUp * 20 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = Math.abs(wave) * 18;
      base.phaseLabel = 'Joelho a 90° · Tronco alto';
      break;
    }

    case 'boxing-guard': {
      const jab = Math.pow(Math.max(0, Math.sin(ph * Math.PI * 2)), 1.35);
      const cross = Math.pow(Math.max(0, Math.sin((ph + 0.5) * Math.PI * 2)), 1.35);
      const bounce = Math.abs(Math.sin(ph * Math.PI * 4)) * 4.5;
      base.hip = { x: 152, y: BASE_HIP_Y + 18 - bounce };
      base.torsoAngleDeg = 10 + (jab + cross) * 8;
      const tRad = (base.torsoAngleDeg * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      base.nearFoot = { x: 184, y: FLOOR_Y - 12 };
      base.farFoot = { x: 126, y: FLOOR_Y - 12 };
      base.farHeelLift = 0.45 + cross * 0.35;
      // Relaxed lowered shoulders driving forward into long, snapping straight jabs/crosses
      base.nearShoulderOffset = { x: jab * 11, y: 8 - jab * 2 };
      base.farShoulderOffset = { x: cross * 11, y: 8 - cross * 2 };
      const reach = UPPER_ARM_L + FORE_ARM_L - 2.5;
      base.nearHand = {
        x: lerp(shX + 20, shX + 11 + reach * 0.99, jab),
        y: lerp(shY + 18, shY + 10, jab),
      };
      base.farHand = {
        x: lerp(shX + 14, shX + 11 + reach * 0.99, cross),
        y: lerp(shY + 16, shY + 9, cross),
      };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.fistMode = true;
      base.torsoTwist = (jab - cross) * 0.62;
      base.hairBounce = (jab + cross) * 10;
      base.phaseLabel = jab > 0.32 ? 'Jab longo!' : cross > 0.32 ? 'Direto longo!' : 'Guarda relaxada';
      break;
    }

    case 'calf-raise': {
      const rise = Math.pow(posWave, 0.85);
      // Pin the rotated outsole toe tip (29.0, 12.6) strictly flush with FLOOR_Y = 491
      const rotRad = (rise * 36 * Math.PI) / 180;
      const toeFloorDy = 29.0 * Math.sin(rotRad) + 12.6 * Math.cos(rotRad);
      const ankleY = FLOOR_Y - toeFloorDy;
      const ankleLift = Math.max(0, (FLOOR_Y - 12.6) - ankleY);
      base.hip = { x: 168, y: BASE_HIP_Y - ankleLift };
      base.nearFoot = { x: 174, y: ankleY };
      base.farFoot = { x: 166, y: ankleY };
      base.nearHeelLift = rise * 1.0;
      base.farHeelLift = rise * 1.0;
      base.nearHand = { x: 174, y: base.hip.y + 6 };
      base.farHand = { x: 170, y: base.hip.y + 4 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = rise * 6.5;
      base.phaseLabel = rise > 0.7 ? 'Calcanhar bem alto!' : 'Subindo na ponta';
      break;
    }

    case 'shoulder-rolls': {
      // Avatar faces right (+X): far = LEFT shoulder, near = RIGHT shoulder.
      // Sync 1:1 with front view: LEFT shoulder rolls first half, RIGHT shoulder rolls second half.
      const leftActive = ph < 0.5;
      const fP = leftActive ? clamp(ph * 2, 0, 1) : 0;
      const nP = !leftActive ? clamp((ph - 0.5) * 2, 0, 1) : 0;
      const fX = leftActive ? Math.sin(fP * Math.PI * 2) : 0;
      const fLift = leftActive ? (1 - Math.cos(fP * Math.PI * 2)) * 0.5 : 0;
      const nX = !leftActive ? Math.sin(nP * Math.PI * 2) : 0;
      const nLift = !leftActive ? (1 - Math.cos(nP * Math.PI * 2)) * 0.5 : 0;
      base.nearShoulderOffset = { x: nX * 10, y: -nLift * 12 };
      base.farShoulderOffset = { x: fX * 10, y: -fLift * 12 };
      base.torsoTwist = (nX - fX) * 0.35;
      base.nearHand = { x: 172 + nX * 10, y: base.hip.y + 6 - nLift * 16 };
      base.farHand = { x: 168 + fX * 10, y: base.hip.y + 4 - fLift * 16 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = (nX - fX) * 5;
      base.phaseLabel = leftActive ? 'Rolando ombro esquerdo' : 'Rolando ombro direito';
      break;
    }

    case 'trunk-twist': {
      const tw = Math.sin(ph * Math.PI * 2);
      base.torsoAngleDeg = tw * 5;
      base.torsoTwist = tw;
      const tRad = (base.torsoAngleDeg * Math.PI) / 180;
      const shX = base.hip.x + Math.sin(tRad) * (TORSO_L - 8);
      const shY = base.hip.y - Math.cos(tRad) * (TORSO_L - 8);
      base.nearShoulderOffset = { x: tw * 18, y: Math.abs(tw) * 1.5 };
      base.farShoulderOffset = { x: -tw * 18, y: -Math.abs(tw) * 1.0 };
      // Guard hands swing smoothly along a waist/chest arc with elbows tucked low (bendDir=-1, zero flip/break)
      base.nearHand = { x: shX + 26 + tw * 34, y: shY + 48 + tw * 2 };
      base.farHand = { x: shX + 22 - tw * 30, y: shY + 45 - tw * 2 };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = -tw * 16;
      base.phaseLabel = tw > 0.25 ? 'Tronco à frente →' : tw < -0.25 ? '← Tronco girando' : 'Centro firme';
      break;
    }

    case 'side-stretch': {
      // Avatar faces right (+X): far arm = anatomical LEFT, near arm = anatomical RIGHT.
      // Matches front view cycle exactly (wave > 0 raises LEFT arm, wave < 0 raises RIGHT arm).
      const farUp = Math.pow(Math.max(0, wave), 0.78);
      const nearUp = Math.pow(Math.max(0, -wave), 0.78);
      const shX = base.hip.x;
      const shY = base.hip.y - (TORSO_L - 8);
      const reach = UPPER_ARM_L + FORE_ARM_L - 4;
      const nAng = lerp(Math.PI * 0.5, -Math.PI * 0.5, nearUp);
      const fAng = lerp(Math.PI * 0.5, -Math.PI * 0.5, farUp);
      base.torsoAngleDeg = 0;
      // Smooth forward-to-overhead arc keeps arm extended past the shoulder socket with zero flip
      base.nearHand = {
        x: shX + Math.cos(nAng) * reach * 0.90,
        y: shY + Math.sin(nAng) * reach,
      };
      base.farHand = {
        x: shX + 5 + Math.cos(fAng) * reach * 0.90,
        y: shY + Math.sin(fAng) * reach,
      };
      base.nearElbowFwd = false;
      base.farElbowFwd = false;
      base.nearArmBendOverride = -1;
      base.farArmBendOverride = -1;
      base.hairBounce = (farUp - nearUp) * 6.5;
      base.phaseLabel = farUp > 0.25 ? 'Braço esquerdo reto ↑' : nearUp > 0.25 ? 'Braço direito reto ↑' : 'Alternando braços';
      break;
    }
  }

  // Intensity-driven organic breathing & living micro-movements:
  // Higher workout intensity => visibly faster & deeper chest/ribcage rise, shoulder heave,
  // head breath nod, and subtle grounded balance/weight shifting between both legs.
  const effInt = clamp(intensity, 0.22, 1.0);
  const breathFreq = 1.85 + effInt * 2.45; // ~0.30 Hz calm -> ~0.68 Hz intense cardio
  const breathAmp = 1.0 + effInt * 1.45;
  const breath = Math.sin(elapsedSec * breathFreq);
  const breathLift = breath * 2.1 * breathAmp;
  const swayFreq = 0.88 + effInt * 0.42;
  const swayAmp = 0.9 + effInt * 0.72;
  const swayX = (Math.sin(elapsedSec * swayFreq) * 2.1 + Math.sin(elapsedSec * 1.92) * 0.6) * swayAmp;
  const swayY = Math.cos(elapsedSec * 1.32) * 1.15 * swayAmp;
  const isGrounded = base.airGap < 2;
  base.breath = breath;
  if (isGrounded) {
    base.hip.x += swayX;
    base.hip.y += swayY + breathLift * 0.30;
    base.torsoAngleDeg += Math.sin(elapsedSec * swayFreq) * (0.9 + effInt * 0.65) + breath * (0.55 + effInt * 1.05);
    base.nearHeelLift = clamp(base.nearHeelLift + Math.max(0, Math.sin(elapsedSec * swayFreq)) * (0.04 + effInt * 0.04), 0, 1);
    base.farHeelLift = clamp(base.farHeelLift + Math.max(0, -Math.sin(elapsedSec * swayFreq)) * (0.04 + effInt * 0.04), 0, 1);
  }
  base.headPitchDeg -= breath * (0.9 + effInt * 1.5);
  base.nearShoulderOffset.y -= breathLift * 0.82;
  base.farShoulderOffset.y -= breathLift * 0.82;
  base.nearHand.x += Math.sin(elapsedSec * 1.18) * (1.0 + effInt * 1.2);
  base.nearHand.y -= breathLift * 0.65;
  base.farHand.x += Math.sin(elapsedSec * 1.18 + 0.6) * (0.9 + effInt * 1.0);
  base.farHand.y -= breathLift * 0.65;

  return base;
}

function computeRestSidePose(
  elapsedSec: number,
  phase: 'awaiting-level' | 'prep' | 'rest',
  intensity = 0.35
): SidePose {
  const effInt = clamp(intensity, 0.24, 0.96);
  const breathFreq = phase === 'rest' ? 2.1 + effInt * 2.2 : 1.75 + effInt * 0.85;
  const breathAmp = phase === 'rest' ? 1.15 + effInt * 1.55 : 0.95 + effInt * 0.65;
  const breath = Math.sin(elapsedSec * breathFreq);
  const breathLift = breath * 2.2 * breathAmp;
  const swayFreq = phase === 'rest' ? 1.02 + effInt * 0.35 : 0.88;
  const swayAmp = phase === 'rest' ? 1.05 + effInt * 0.72 : 0.92;
  const swayX = (Math.sin(elapsedSec * swayFreq) * 2.4 + Math.sin(elapsedSec * 2.1) * 0.6) * swayAmp;
  const swayY = Math.cos(elapsedSec * 1.45) * 1.25 * swayAmp;
  const armSway = Math.sin(elapsedSec * 1.12) * (2.0 + effInt * 2.6);

  // Calm natural standing rest on side view: arms hang relaxed beside hips (no forward pointing)
  const phaseLabel =
    phase === 'awaiting-level'
      ? 'Escolha seu nível'
      : phase === 'prep'
        ? 'Preparando posição...'
        : 'Recuperando o fôlego';

  const hipX = 166 + swayX;
  const hipY = BASE_HIP_Y + 3 + swayY + breath * (0.5 + effInt * 0.9);
  const torsoDeg =
    2.2 + Math.sin(elapsedSec * swayFreq) * (1.2 + effInt * 0.9) + breath * (0.6 + effInt * 1.25);

  const nearHandX = 172 + armSway;
  const nearHandY = hipY + 24 - breathLift * 0.65;
  const farHandX = 166 - armSway * 0.7;
  const farHandY = hipY + 22 - breathLift * 0.65;

  return {
    hip: { x: hipX, y: hipY },
    torsoAngleDeg: torsoDeg,
    headPitchDeg: -breath * (1.0 + effInt * 1.75) + Math.sin(elapsedSec * 0.68) * 1.0,
    nearFoot: { x: 176, y: FLOOR_Y - 12 },
    farFoot: { x: 166, y: FLOOR_Y - 12 },
    nearHeelLift: Math.max(0, Math.sin(elapsedSec * swayFreq)) * (0.045 + effInt * 0.045),
    farHeelLift: Math.max(0, -Math.sin(elapsedSec * swayFreq)) * (0.045 + effInt * 0.045),
    nearHand: { x: nearHandX, y: nearHandY },
    farHand: { x: farHandX, y: farHandY },
    nearElbowFwd: false,
    farElbowFwd: false,
    nearArmBendOverride: -1,
    farArmBendOverride: -1,
    nearShoulderOffset: { x: Math.sin(elapsedSec * 0.72) * 0.9, y: -breathLift * 0.85 },
    farShoulderOffset: { x: Math.sin(elapsedSec * 0.72) * 0.9, y: -breathLift * 0.85 },
    airGap: 0,
    phaseLabel,
    fistMode: false,
    hairBounce: Math.sin(elapsedSec * 1.38) * (2.2 + effInt * 2.2),
    torsoTwist: Math.sin(elapsedSec * 0.64) * (0.05 + effInt * 0.04),
    breath,
  };
}

/**
 * Silky, fluid human sagittal-plane walking gait for Sofia's stage entrance.
 * Features:
 * - C1 Cubic Hermite horizontal swing spline matching ground velocity at BOTH toe-off & heel-strike (zero ankle jerk!)
 * - C2 vertical swing bell (zero lift-off & touchdown velocity — eliminates mechanical upward piston snap!)
 * - Exact ground-locked stride matched 1:1 to computeWalkInTravel (0.00px foot slip at every viewport/card size)
 * - 3-stage phase-lagged coupled pendulum arm swing (shoulder -> elbow +0.58rad -> wrist +0.95rad)
 * - Pure C-infinity harmonic hip/pelvis/spine waves + vestibular head float & soft periodic eye blink
 */
function computeWalkInSidePose(
  elapsedMs: number,
  fromSide: WalkInSide,
  isMale: boolean
): SidePose {
  const tr = computeWalkInTravel(elapsedMs, fromSide);
  const { gaitAmp, stridePhase, walkSpeed, turnInitT } = tr;

  const wrap01 = (v: number) => ((v % 1) + 1) % 1;
  const smooth01 = (t: number) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  const smoother01 = (t: number) => {
    const c = clamp(t, 0, 1);
    return c * c * c * (c * (c * 6 - 15) + 10);
  };
  // C1 Cubic Hermite interpolation on [0, 1] matching exact endpoint positions & velocities
  const hermite = (s: number, p0: number, p1: number, m0: number, m1: number) => {
    const s2 = s * s;
    const s3 = s2 * s;
    return (
      (2 * s3 - 3 * s2 + 1) * p0 +
      (s3 - 2 * s2 + s) * m0 +
      (-2 * s3 + 3 * s2) * p1 +
      (s3 - s2) * m1
    );
  };

  const cycleU = wrap01(stridePhase / (Math.PI * 2));
  const oppU = wrap01(cycleU + 0.5);

  // Pure C-infinity harmonic hip trajectory: effortless double-frequency rise over mid-stance & gentle cushion
  const hipWave2 = Math.cos(stridePhase * 2 - 0.38);
  const hipHarmonic4 = Math.sin(stridePhase * 4 - 0.65);
  const hipX = 168 + Math.sin(stridePhase - 0.42) * 2.2 * gaitAmp;
  const hipY =
    BASE_HIP_Y +
    5.8 +
    (-hipWave2 * 3.1 + hipHarmonic4 * 0.5) * gaitAmp;

  // Exact ground-locked stride half-length matched 1:1 to totalTravelH = 0.603 over 2.25 cycles & 0.58 stance ratio
  const STANCE_RATIO = 0.58;
  const SWING_RATIO = 1 - STANCE_RATIO;
  const strideHalfX = (isMale ? 36.5 : 34.2) * gaitAmp;
  const swingFoldY = (isMale ? 19.5 : 20.5) * gaitAmp;

  // Exact ankle height so rotated shoe sole stays strictly flush with FLOOR_Y = 491
  const groundedAnkleY = (heelLift: number) => {
    const rotRad = (heelLift * 36 * Math.PI) / 180;
    if (rotRad > 0.001) {
      // Push-off: pin forefoot/toe (28.5, 12.6) strictly flush with FLOOR_Y
      return FLOOR_Y - (28.5 * Math.sin(rotRad) + 12.6 * Math.cos(rotRad));
    }
    if (rotRad < -0.001) {
      // Heel-strike dorsiflexion: pin heel corner (-11.8, 12.6) strictly flush with FLOOR_Y
      return FLOOR_Y - (-11.8 * Math.sin(rotRad) + 12.6 * Math.cos(rotRad));
    }
    return FLOOR_Y - 12.6;
  };

  const solveHumanFoot = (u: number, restX: number) => {
    let footOffsetX = 0;
    let clearanceY = 0;
    let heelLift = 0;

    if (u < STANCE_RATIO) {
      // STANCE PHASE (58%): continuous linear ground sweep matched 1:1 to horizontal travel speed
      const st = u / STANCE_RATIO;
      footOffsetX = lerp(strideHalfX, -strideHalfX, st);
      clearanceY = 0;

      if (u < 0.105) {
        // Soft cushioned heel-strike roll onto flat sole
        const k = 1 - smoother01(u / 0.105);
        heelLift = -0.22 * k * gaitAmp;
      } else if (u > 0.37) {
        // Graceful terminal stance push-off rolling smoothly over the ball of the foot
        const po = smoother01((u - 0.37) / (STANCE_RATIO - 0.37));
        heelLift = po * 0.56 * gaitAmp;
      }
    } else {
      // SWING PHASE (42%): C1 Cubic Hermite horizontal glide + C2 smooth vertical lift bell
      const sw = (u - STANCE_RATIO) / SWING_RATIO;
      // End tangents m0=-1.18, m1=-1.32 closely match stance velocity (-1.45) -> seamless toe-off follow-through & natural paw-back!
      const normX = hermite(sw, -1, 1, -1.18, -1.32);
      footOffsetX = normX * strideHalfX;

      // C2 vertical clearance: zero slope at BOTH lift-off (sw=0) and touchdown (sw=1) -> silky zero-snap arc!
      const smoothBell = Math.pow(Math.sin(sw * Math.PI), 1.65) * (1.24 - 0.48 * sw);
      clearanceY = smoothBell * swingFoldY;

      if (sw < 0.30) {
        // Trailing plantarflexion relaxing smoothly after toe-off
        heelLift = lerp(0.56, 0.14, smoother01(sw / 0.30)) * gaitAmp;
      } else if (sw < 0.72) {
        // Relaxed neutral ankle gliding effortlessly through mid-swing
        heelLift = lerp(0.14, -0.05, smoother01((sw - 0.30) / 0.42)) * gaitAmp;
      } else {
        // Gentle dorsiflexion preparing for whisper-soft heel-strike
        heelLift = lerp(-0.05, -0.22, smoother01((sw - 0.72) / 0.28)) * gaitAmp;
      }
    }

    // C1 smooth settling onto poised arrival stance (zero stopping twitch)
    const x = lerp(restX, hipX + footOffsetX, smooth01(gaitAmp));
    const y = groundedAnkleY(heelLift) - clearanceY;
    return { pt: { x, y }, heelLift };
  };

  // Poised arrival rest positions: front foot slightly ahead (+6), trailing foot back (-6) ready to pivot
  const nearFootRes = solveHumanFoot(cycleU, 174);
  const farFootRes = solveHumanFoot(oppU, 162);

  // Poised upright human posture with smooth spinal wave
  const torsoAngleDeg =
    lerp(0.5, isMale ? 2.4 : 1.85, gaitAmp) +
    Math.sin(stridePhase * 2 - 0.85) * 0.85 * gaitAmp;
  const torsoRad = (torsoAngleDeg * Math.PI) / 180;
  const shX = hipX + Math.sin(torsoRad) * (TORSO_L - 8);
  const shY = hipY - Math.cos(torsoRad) * (TORSO_L - 8);

  // 4-stage coupled pendulum FK arm swing: shoulder (0) -> elbow (+0.58rad) -> wrist (+1.04rad) -> loose fingers (+1.42rad)
  const nearArmPhase = stridePhase - 0.36;
  const farArmPhase = nearArmPhase + Math.PI;
  const microRelaxWave = Math.sin(elapsedMs * 0.0028) * 0.07;

  const solveCoupledPendulumArm = (
    phase: number,
    shBaseX: number,
    shBaseY: number
  ): { hand: Pt; shSwing: number; wristLagDeg: number; fingerWave: number } => {
    const shSwing = -Math.cos(phase) * gaitAmp; // +1 forward (+X), -1 back (-X)
    const shDeg = shSwing * (isMale ? 15.5 : 13.8) + 1.2;
    // Stage 2: Elbow flexion lags shoulder by 0.58 rad for organic drag-and-overlap
    const elbowWave = -Math.cos(phase - 0.58) * 0.5 + 0.5;
    const elbowFlexDeg = lerp(14, lerp(12.0, 26.8, elbowWave), gaitAmp);
    const uRad = (shDeg * Math.PI) / 180;
    const fRad = ((shDeg + elbowFlexDeg) * Math.PI) / 180;
    const elbowX = shBaseX + Math.sin(uRad) * UPPER_ARM_L;
    const elbowY = shBaseY + Math.cos(uRad) * UPPER_ARM_L;
    // Stage 3: Fluid inertial wrist sway lagging elbow by 0.46 rad (1.04 rad behind shoulder) + gentle relaxed droop
    const wristSwing = Math.sin(phase - 1.04) * gaitAmp;
    const wristLagDeg =
      wristSwing * (isMale ? 19.0 : 22.5) +
      Math.sin(phase * 2 - 1.45) * 2.4 * gaitAmp +
      (isMale ? 2.8 : 4.2) * (0.4 + 0.6 * gaitAmp);
    // Stage 4: Loose fingers lag wrist by another 0.38 rad (1.42 rad behind shoulder) so tips trail smoothly on every stride
    const fingerWave = clamp(
      Math.sin(phase - 1.42) * gaitAmp +
        Math.sin(phase * 2 - 2.1) * 0.14 * gaitAmp +
        microRelaxWave,
      -1.15,
      1.15
    );
    return {
      hand: {
        x: elbowX + Math.sin(fRad) * FORE_ARM_L,
        y: elbowY + Math.cos(fRad) * FORE_ARM_L,
      },
      shSwing,
      wristLagDeg,
      fingerWave,
    };
  };

  const nearArm = solveCoupledPendulumArm(nearArmPhase, shX, shY);
  const farArm = solveCoupledPendulumArm(farArmPhase, shX + 3, shY - 1);

  // Natural counter-rotation of upper torso opposite to pelvis + subtle shoulder opening into arrival turn
  const torsoTwist =
    Math.cos(nearArmPhase) * (isMale ? 0.24 : 0.34) * gaitAmp - turnInitT * 0.44;

  // Vestibular head stabilization with soft phase-lagged secondary float
  const headPitchDeg =
    -torsoAngleDeg * 0.58 - 0.5 + Math.sin(stridePhase * 2 - 1.55) * 0.95 * gaitAmp;

  // Natural periodic eye blink while walking (brief 155ms blink)
  const blinkElapsed = ((elapsedMs + 1450) % 2600) / 2600;
  const blinkWindow = clamp((blinkElapsed - 0.94) / 0.06, 0, 1);
  const blinkAmount = blinkWindow > 0 && blinkWindow < 1 ? Math.sin(blinkWindow * Math.PI) : 0;

  return {
    hip: { x: hipX, y: hipY },
    torsoAngleDeg,
    headPitchDeg,
    nearFoot: nearFootRes.pt,
    farFoot: farFootRes.pt,
    nearHeelLift: nearFootRes.heelLift,
    farHeelLift: farFootRes.heelLift,
    nearHand: nearArm.hand,
    farHand: farArm.hand,
    nearElbowFwd: false,
    farElbowFwd: false,
    nearArmBendOverride: -1,
    farArmBendOverride: -1,
    nearShoulderOffset: {
      x: nearArm.shSwing * 3.6 - turnInitT * 4.2,
      y: -hipWave2 * 1.15 * gaitAmp,
    },
    farShoulderOffset: {
      x: farArm.shSwing * 3.6 + turnInitT * 4.2,
      y: -hipWave2 * 0.95 * gaitAmp,
    },
    airGap: 0,
    phaseLabel: 'Entrando em cena',
    fistMode: false,
    hairBounce: (-walkSpeed * 7.2 + Math.sin(stridePhase * 2 - 0.85) * 3.4) * gaitAmp - turnInitT * 4.5,
    torsoTwist,
    breath: Math.sin(elapsedMs * 0.0024) * 0.28,
    nearWristLagDeg: nearArm.wristLagDeg,
    farWristLagDeg: farArm.wristLagDeg,
    nearFingerWave: nearArm.fingerWave,
    farFingerWave: farArm.fingerWave,
    blinkAmount,
  };
}

const SportsSideView: React.FC<SportsSideViewProps> = ({
  config,
  resolvedExerciseId,
  sportsPhase = 'active',
  setNumber,
  totalSets,
  repNumber,
  targetReps,
  intensity = 0.48,
  sportsSyncStartMsRef,
  className = '',
  compact = false,
  walkInMode = false,
  walkInFromSide = 'left',
  walkInStartMsRef,
}) => {
  const uid = useId().replace(/:/g, '');
  const stCfg = { ...DEFAULT_SPORTS_TRAINER_CONFIG, ...(config.sportsTrainerConfig ?? {}) };
  const startedAtRef = useRef<number>(0);
  const autoIdxRef = useRef<number>(0);
  const autoSwitchRef = useRef<number>(0);
  const lastKeyRef = useRef<string>('');
  const resolvedPropRef = useRef<SportsExerciseId | null | undefined>(resolvedExerciseId);
  resolvedPropRef.current = resolvedExerciseId;
  const hairSpringRef = useRef({
    angle: 0,
    vel: 0,
    prevHipY: BASE_HIP_Y,
    prevHipX: 168,
    prevHandY: BASE_HIP_Y + 4,
    prevTorsoDeg: 0,
    prevTwist: 0,
    lastNow: 0,
  });
  const [tick, setTick] = useState<{ elapsed: number; exId: SportsExerciseId; hairDynDeg: number }>({
    elapsed: 0,
    exId:
      resolvedExerciseId && resolvedExerciseId in SPORTS_EXERCISE_MAP
        ? resolvedExerciseId
        : stCfg.activeExercise && stCfg.activeExercise !== 'auto' && stCfg.activeExercise !== 'rest'
          ? stCfg.activeExercise
          : 'jumping-jacks',
    hairDynDeg: 0,
  });

  const phasePropRef = useRef<'awaiting-level' | 'prep' | 'active' | 'rest'>(sportsPhase);
  phasePropRef.current = sportsPhase;
  const syncStartPropRef = useRef<React.MutableRefObject<number> | undefined>(sportsSyncStartMsRef);
  syncStartPropRef.current = sportsSyncStartMsRef;
  const walkModeRef = useRef(walkInMode);
  walkModeRef.current = walkInMode;
  const walkSideRef = useRef<WalkInSide>(walkInFromSide);
  walkSideRef.current = walkInFromSide;
  const walkStartPropRef = useRef<React.MutableRefObject<number> | undefined>(walkInStartMsRef);
  walkStartPropRef.current = walkInStartMsRef;

  useEffect(() => {
    let raf = 0;
    let lastEmit = 0;
    const isActiveExercise =
      stCfg.isSimulating !== false &&
      stCfg.activeExercise !== 'rest' &&
      sportsPhase === 'active';
    const key = `${walkInMode ? 'walk' : 'sports'}|${walkInFromSide}|${stCfg.level}|${stCfg.goal}|${stCfg.activeExercise}|${resolvedExerciseId ?? ''}|${sportsPhase}`;
    if (lastKeyRef.current !== key) {
      lastKeyRef.current = key;
      const extEpoch = walkInMode
        ? walkStartPropRef.current?.current
        : syncStartPropRef.current?.current;
      startedAtRef.current =
        (walkInMode || sportsPhase === 'active') && extEpoch && extEpoch > 0
          ? extEpoch
          : performance.now();
      autoIdxRef.current = 0;
      autoSwitchRef.current = performance.now();
    }

    const step = (now: number) => {
      if (now - lastEmit >= 14) {
        lastEmit = now;
        const isWalk = walkModeRef.current;
        let resolved: SportsExerciseId = 'jumping-jacks';
        if (!isWalk) {
          const propEx = resolvedPropRef.current;
          if (propEx && propEx in SPORTS_EXERCISE_MAP) {
            resolved = propEx;
          } else if (stCfg.activeExercise === 'auto') {
            const plan = buildWorkoutPlan(stCfg.level, stCfg.goal);
            if (plan.exercises.length > 0) {
              if (isActiveExercise && now - autoSwitchRef.current >= 8500) {
                autoIdxRef.current = (autoIdxRef.current + 1) % plan.exercises.length;
                autoSwitchRef.current = now;
              }
              resolved = plan.exercises[autoIdxRef.current % plan.exercises.length].exercise.id;
            }
          } else if (stCfg.activeExercise && stCfg.activeExercise in SPORTS_EXERCISE_MAP) {
            resolved = stCfg.activeExercise as SportsExerciseId;
          }
        }
        const curPhase = phasePropRef.current;
        const extEpoch = isWalk
          ? walkStartPropRef.current?.current
          : syncStartPropRef.current?.current;
        const elapsed =
          (isWalk || curPhase === 'active') && extEpoch && extEpoch > 0
            ? Math.max(0, (now - extEpoch) / 1000)
            : Math.max(0, (now - startedAtRef.current) / 1000);
        const pNow = isWalk
          ? computeWalkInSidePose(elapsed * 1000, walkSideRef.current, config.gender === 'male')
          : curPhase !== 'active' || stCfg.activeExercise === 'rest' || stCfg.isSimulating === false
            ? computeRestSidePose(elapsed, curPhase === 'prep' ? 'prep' : 'rest')
            : computeSidePose(resolved, elapsed, stCfg.tempoScale ?? 1.0);
        const hs = hairSpringRef.current;
        const dt = hs.lastNow > 0 ? clamp((now - hs.lastNow) / 1000, 0.004, 0.05) : 0.02;
        hs.lastNow = now;
        const avgHandY = (pNow.nearHand.y + pNow.farHand.y) * 0.5;
        const vHipY = (pNow.hip.y - hs.prevHipY) / dt;
        const vHipX = (pNow.hip.x - hs.prevHipX) / dt;
        const vHandY = (avgHandY - hs.prevHandY) / dt;
        const vTorso = (pNow.torsoAngleDeg - hs.prevTorsoDeg) / dt;
        const vTwist = ((pNow.torsoTwist ?? 0) - hs.prevTwist) / dt;
        hs.prevHipY = pNow.hip.y;
        hs.prevHipX = pNow.hip.x;
        hs.prevHandY = avgHandY;
        hs.prevTorsoDeg = pNow.torsoAngleDeg;
        hs.prevTwist = pNow.torsoTwist ?? 0;

        // Livelier spring driven by body bounce, arm recoil velocity (visible even on upright lifts!), torso & twist
        const targetAngle = clamp(
          vHipY * 0.088 -
            vHipX * 0.045 +
            vHandY * 0.022 +
            vTorso * 0.22 -
            vTwist * 8.4 +
            Math.sin(elapsed * 3.8) * (isWalk || curPhase === 'active' ? 3.2 : 1.5),
          -32,
          36
        );
        const stiffness = 72;
        const damping = 5.6;
        const acc = stiffness * (targetAngle - hs.angle) - damping * hs.vel;
        hs.vel += acc * dt;
        hs.angle = clamp(hs.angle + hs.vel * dt, -34, 38);

        setTick({ elapsed, exId: resolved, hairDynDeg: hs.angle });
      }
      // Keep gentle living animation running even in prep/rest/pause (breathing & balance sway!)
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [config.gender, resolvedExerciseId, sportsPhase, stCfg.activeExercise, stCfg.goal, stCfg.isSimulating, stCfg.level, stCfg.tempoScale, walkInFromSide, walkInMode]);

  const isMale = config.gender === 'male';
  const def = SPORTS_EXERCISE_MAP[tick.exId] ?? SPORTS_EXERCISE_MAP.squat;
  const isRestPose =
    !walkInMode &&
    (sportsPhase !== 'active' ||
      stCfg.activeExercise === 'rest' ||
      stCfg.isSimulating === false);
  const effIntensity = clamp(intensity, 0.24, 1.0);
  const walkTravel = walkInMode
    ? computeWalkInTravel(tick.elapsed * 1000, walkInFromSide)
    : null;
  const pose = walkInMode
    ? computeWalkInSidePose(tick.elapsed * 1000, walkInFromSide, isMale)
    : isRestPose
      ? computeRestSidePose(
          tick.elapsed,
          sportsPhase === 'awaiting-level' ? 'awaiting-level' : sportsPhase === 'prep' ? 'prep' : 'rest',
          effIntensity
        )
      : computeSidePose(tick.exId, tick.elapsed, stCfg.tempoScale ?? 1.0, effIntensity);
  const breathScale = 1 + (pose.breath ?? 0) * (walkInMode ? 0.016 : 0.022 + effIntensity * 0.036);
  const mouthBreathOpen = walkInMode
    ? 0
    : clamp(((pose.breath ?? 0) + 0.18) * (effIntensity >= 0.42 ? (effIntensity - 0.30) * 1.45 : 0), 0, 1);
  const weightLabel = walkInMode || isRestPose ? null : getExerciseWeightLabel(tick.exId, stCfg.level as FitnessLevel);
  const dbScale = clamp(getExerciseDumbbellScale(tick.exId, stCfg.level as FitnessLevel) * 1.0, 0.94, 1.52);
  const usesDumbbells = !walkInMode && !isRestPose && Boolean(def.usesDumbbells);

  const torsoRad = (pose.torsoAngleDeg * Math.PI) / 180;
  // Shoulder socket sits anatomically over upper ribcage matched to TORSO_L = 104
  const shoulderBase: Pt = {
    x: pose.hip.x + Math.sin(torsoRad) * (TORSO_L - 8),
    y: pose.hip.y - Math.cos(torsoRad) * (TORSO_L - 8),
  };
  const nearSh: Pt = {
    x: shoulderBase.x + pose.nearShoulderOffset.x - Math.cos(torsoRad) * 2,
    y: shoulderBase.y + pose.nearShoulderOffset.y - Math.sin(torsoRad) * 2,
  };
  const farSh: Pt = {
    x: shoulderBase.x + pose.farShoulderOffset.x + Math.cos(torsoRad) * 5,
    y: shoulderBase.y + pose.farShoulderOffset.y + Math.sin(torsoRad) * 2.5 - 1,
  };
  const neckBase: Pt = {
    x: pose.hip.x + Math.sin(torsoRad) * TORSO_L,
    y: pose.hip.y - Math.cos(torsoRad) * TORSO_L,
  };
  const headAngleDeg = pose.torsoAngleDeg * 0.68 + pose.headPitchDeg;
  const headRad = (headAngleDeg * Math.PI) / 180;
  const sideHeadRealT = clamp((1 - clamp(config.headScale ?? 1, 0.60, 1.12)) / 0.36, 0, 1);
  const sideNeckLen = 17 - sideHeadRealT * 4.8; // 17px at Toon -> 12.2px at 100% Real (matches frontal 1:7.5 neck ratio)
  const sideNeckScaleX = 1 - sideHeadRealT * 0.10;
  const sideNeckScaleY = sideNeckLen / 17;
  const neckTop: Pt = {
    x: neckBase.x + Math.sin(torsoRad * 0.85) * sideNeckLen,
    y: neckBase.y - Math.cos(torsoRad * 0.85) * sideNeckLen,
  };
  const headCenter: Pt = {
    x: neckTop.x + Math.sin(headRad) * 17,
    y: neckTop.y - Math.cos(headRad) * 17,
  };

  // Leg 2-bone IK (knees always bend FORWARD = +1!)
  const nearLegIK = solve2BoneIK(pose.hip, pose.nearFoot, THIGH_L, SHIN_L, 1);
  const farLegIK = solve2BoneIK({ x: pose.hip.x - 5, y: pose.hip.y - 2 }, pose.farFoot, THIGH_L, SHIN_L, 1);

  // Arm 2-bone IK: allow continuous bendDir override (e.g. jumping-jacks & boxing-guard) to prevent mid-motion elbow flips
  const armLenScale = clamp(pose.armLengthScale ?? 1, 0.28, 1.0);
  const effUpperArmL = UPPER_ARM_L * armLenScale;
  const effForeArmL = FORE_ARM_L * armLenScale;
  const nearArmBend: 1 | -1 =
    pose.nearArmBendOverride ??
    (pose.nearHand.y < nearSh.y ? (pose.nearElbowFwd ? -1 : 1) : (pose.nearElbowFwd ? 1 : -1));
  const farArmBend: 1 | -1 =
    pose.farArmBendOverride ??
    (pose.farHand.y < farSh.y ? (pose.farElbowFwd ? -1 : 1) : (pose.farElbowFwd ? 1 : -1));
  const nearArmIK = solve2BoneIK(nearSh, pose.nearHand, effUpperArmL, effForeArmL, nearArmBend);
  const farArmIK = solve2BoneIK(farSh, pose.farHand, effUpperArmL, effForeArmL, farArmBend);

  // Rich color palette matched to avatar config
  const skin = config.skinColor || '#E8B89A';
  const skinLit = shadeHex(skin, 20);
  const skinMid = skin;
  const skinShade = shadeHex(skin, -28);
  const skinDeep = shadeHex(skin, -54);
  const skinOutline = mixHex(skin, '#3B1E14', 0.56);
  const blushColor = mixHex(skin, '#DC6B64', 0.34);

  const clothingStyle = config.clothingStyle || (isMale ? 'sport-tee' : 'sport-top');
  const sleeveCoverage = getSleeveCoverage(clothingStyle);
  const resolvedBottom = resolveBottomStyle(config.bottomStyle, clothingStyle, !isMale);
  const resolvedFootwear = resolveFootwearStyle(config.footwearStyle, clothingStyle, resolvedBottom);

  const isFloralDress = clothingStyle === 'floral-dress';
  const isGothDress = clothingStyle === 'dark-goth-dress';
  const isPunkDress = clothingStyle === 'punk-newwave-dress';
  const isDress = isFloralDress || isGothDress || isPunkDress;
  const isBlazer = clothingStyle === 'blazer' || clothingStyle === 'suit-tie';
  const isJacket =
    clothingStyle === 'jacket' ||
    clothingStyle === 'track-jacket' ||
    clothingStyle === 'cardigan';
  const isOuterwear = isBlazer || isJacket;
  const isTurtleneck = clothingStyle === 'turtleneck';
  const isHoodie = clothingStyle === 'hoodie';
  const isDressShirt = clothingStyle === 'dress-shirt' || clothingStyle === 'polo';
  const isSportTop = !isMale && (clothingStyle === 'sport-top' || clothingStyle === 'sweetheart-top');
  const isSleeveless = sleeveCoverage === 'sleeveless';
  const isOffShoulder = sleeveCoverage === 'off-shoulder';
  const isLongSleeve = sleeveCoverage === 'long';
  const isAthleticOutfit =
    !walkInMode ||
    clothingStyle === 'sport-top' ||
    clothingStyle === 'sport-tee' ||
    clothingStyle === 'track-jacket' ||
    resolvedBottom === 'legging';
  const isShortsBottom =
    !isDress && (resolvedBottom === 'sport-shorts' || (!walkInMode && isMale));
  const hasTightsLegs = isGothDress;
  const hasBareLegs = isFloralDress || isPunkDress;
  const isTailoredPants = !isDress && !isShortsBottom && (resolvedBottom === 'tailored' || resolvedBottom === 'jeans');
  const clothingAccessory = config.clothingAccessory || 'none';

  const shirt = config.shirtColor || '#0D9488';
  const shirtLit = shadeHex(shirt, 28);
  const shirtShade = shadeHex(shirt, -26);
  const shirtDeep = shadeHex(shirt, -52);
  const shirtOutline = mixHex(shirt, '#020617', 0.62);

  // Secondary top/inner blouse color matched 1:1 to TorsoClothing.tsx
  const shirtSec = config.shirtSecondaryColor || '#F1F5F9';
  const shirtSecLit = shadeHex(shirtSec, 16);
  const shirtSecShade = shadeHex(shirtSec, -22);
  const shirtSecOutline = mixHex(shirtSec, '#0F172A', 0.45);

  // Exact default bottom hex matched 1:1 to LowerBodyLegs.tsx
  const defaultBottomHex =
    resolvedBottom === 'legging'
      ? '#1D2430'
      : resolvedBottom === 'sport-shorts'
        ? '#1E293B'
        : resolvedBottom === 'tailored'
          ? '#262E3D'
          : '#2A3F5F';
  const pants = config.pantsColor || defaultBottomHex;
  const pantsLit = shadeHex(pants, isAthleticOutfit ? 44 : 26);
  const pantsShade = shadeHex(pants, -12);
  const pantsDeep = shadeHex(pants, -32);
  const pantsOutline = mixHex(pants, '#020617', 0.68);

  const hair = config.hairColor || '#2C1E1A';
  const hairLit = shadeHex(hair, 38);
  const hairDark = shadeHex(hair, -28);
  const eyeIris = config.irisColor || '#4B3621';
  const eyebrowColor = config.eyebrowColor || hairDark;
  const lipTone = config.lipColor || mixHex(skin, '#B85C54', 0.52);
  const lipLine = mixHex(lipTone, '#3D1A18', 0.55);

  const hairStyleId = config.hairStyle || 'default';
  const isPonytail = !isMale && hairStyleId === 'ponytail';
  const isBun = !isMale && hairStyleId === 'bun';
  const isHalfUp = !isMale && hairStyleId === 'half-up';
  // True short bob only; shoulder-length & flowing styles use exact Face.tsx-calibrated length mapping below
  const isBob = !isMale && hairStyleId === 'bob';
  const isCurly = hairStyleId === 'curly' || hairStyleId === 'curly-fade';
  const isBraids = !isMale && hairStyleId === 'braids';
  const isPixie = !isMale && hairStyleId === 'pixie';
  const isWavy = !isMale && (hairStyleId === 'wavy-loose' || hairStyleId === 'wavy-full');
  const hasBangs = !isMale && (hairStyleId === 'bangs' || hairStyleId === 'curtain-bangs');
  const isMaleBuzz = isMale && (hairStyleId === 'buzz-cut' || hairStyleId === 'military-cut');
  const isMaleSlick = isMale && (hairStyleId === 'slick-back-man' || hairStyleId === 'swept-back' || hairStyleId === 'pompadour');
  const isMaleSpiky = isMale && hairStyleId === 'spiky';
  const isLongFlowing =
    !isMale && !isPonytail && !isBun && !isHalfUp && !isBob && !isBraids && !isPixie && !isCurly;

  // Exact 1:1 hair length alignment to Face.tsx hairStyles (calibrated to exact 1:1 walkInMode head scale)
  const hairLenScale = walkInMode ? 0.80 : 1.0;
  const sideHairMetrics: Record<string, { backY: number; frontY: number; backWidth: number }> = {
    bob: { backY: 31 * hairLenScale, frontY: 22 * hairLenScale, backWidth: 25 },
    bangs: { backY: 33 * hairLenScale, frontY: 22 * hairLenScale, backWidth: 25 },
    'layered-wisps': { backY: 36 * hairLenScale, frontY: 25 * hairLenScale, backWidth: 26 },
    'side-part': { backY: 39.5 * hairLenScale, frontY: 30.5 * hairLenScale, backWidth: 26.5 },
    default: { backY: 40.5 * hairLenScale, frontY: 27 * hairLenScale, backWidth: 26.5 },
    'side-swept': { backY: 42.5 * hairLenScale, frontY: 30 * hairLenScale, backWidth: 27 },
    'curtain-bangs': { backY: 45 * hairLenScale, frontY: 32 * hairLenScale, backWidth: 27.5 },
    'wavy-full': { backY: 47 * hairLenScale, frontY: 36 * hairLenScale, backWidth: 30 },
    'wavy-loose': { backY: 48 * hairLenScale, frontY: 34 * hairLenScale, backWidth: 29 },
    'half-up': { backY: 48 * hairLenScale, frontY: 29 * hairLenScale, backWidth: 27 },
    loose: { backY: 49 * hairLenScale, frontY: 31 * hairLenScale, backWidth: 28 },
    'long-straight': { backY: 52.5 * hairLenScale, frontY: 40 * hairLenScale, backWidth: 26.5 },
    braids: { backY: 52 * hairLenScale, frontY: 24 * hairLenScale, backWidth: 25 },
    ponytail: { backY: 38 * hairLenScale, frontY: 20 * hairLenScale, backWidth: 25 },
  };
  const activeHairLen = sideHairMetrics[hairStyleId] ?? {
    backY: 40.5 * hairLenScale,
    frontY: 28 * hairLenScale,
    backWidth: 27,
  };

  const hasBeard = isMale && config.facialHairStyle && config.facialHairStyle !== 'none';
  const beardColor = config.facialHairColor || hairDark;

  const activeAvatarHeight = clamp(config.avatarHeight ?? (isMale ? 1.05 : 0.95), 0.84, 1.15);
  const activeHeadScale = clamp(config.headScale ?? 1, 0.60, 1.12);
  // Exact 1:1 height & head proportion alignment to Face.tsx:
  // In walkInMode (viewBox '12 22 312 476.5'), sole=98.43%, chin=27.14%, skull crown=9.31% matching Face.tsx to <0.1%!
  const sideScale = walkInMode
    ? clamp(1.084 * activeAvatarHeight, 0.90, 1.28)
    : clamp(1.09 * (activeAvatarHeight / 0.95), 0.96, 1.32);
  const sideHeadScale = walkInMode
    ? clamp(1.45 * activeHeadScale, 0.85, 1.68)
    : clamp(headScaleToSideHeadScale(config.headScale), 0.96, 1.58);
  const sideHeadScaleX = walkInMode
    ? clamp(1.34 * activeHeadScale, 0.78, 1.56)
    : sideHeadScale;
  const sideHeadScaleY = walkInMode
    ? clamp(1.56 * activeHeadScale, 0.92, 1.82)
    : sideHeadScale;

  // Graceful feminine S-curve torso silhouette matched 1:1 to TORSO_L = 104 (smooth lumbar hollow flowing into glute curve)
  const bustExtra = !isMale ? clamp((config.bustSize ?? 0.35) - 0.35, -0.35, 0.55) * 6.0 : 0;
  const fBustPeakX = (18.4 + bustExtra).toFixed(1);
  const fBustTopX = (15.4 + bustExtra * 0.65).toFixed(1);
  const fBustLowX = (17.4 + bustExtra * 0.65).toFixed(1);
  const femaleTorsoPath = `M -14.8,-7 C -10.4,-22 -8.6,-42 -13.6,-68 C -15.6,-83 -11.4,-96.5 -4.6,-103.5 L 5.6,-103.5 C 8.2,-96.2 10.6,-86.8 12.6,-79.5 C ${fBustTopX},-74.5 ${fBustPeakX},-67.2 ${fBustLowX},-58.8 C 15.6,-51.2 12.2,-43.5 11.4,-33.5 C 10.8,-23.5 12.8,-14.5 14.4,-7 C 5.0,-3.5 -5.2,-3.5 -14.8,-7 Z`;
  const twistVal = clamp(pose.torsoTwist ?? 0, -1, 1);
  const twistShift = twistVal * 8.5;
  const twistWidthScale = 1 + Math.abs(twistVal) * 0.14;

  // Refined painterly contour ink (softer in walkInMode to match frontal Face.tsx, crisp in gym mode)
  const limbStrokeW = walkInMode ? 0.88 : 1.15;
  const softSkinStroke = walkInMode ? rgbaHex(skinOutline, 0.72) : skinOutline;
  const softShirtStroke = walkInMode ? rgbaHex(shirtOutline, 0.78) : shirtOutline;
  const softPantsStroke = walkInMode ? rgbaHex(pantsOutline, 0.78) : pantsOutline;

  // True 1:1 leg & arm proportions matched directly to frontal LowerBodyLegs.tsx (viewBox ratio 1020 / 476.5 * 1.03 = 2.205)
  const bodyLegScale = (() => {
    const bt = config.bodyType || (isMale ? 'balanced' : 'sculptural');
    if (isMale) {
      if (bt === 'slim') return 0.91;
      if (bt === 'muscular' || bt === 'broad') return 1.09;
      if (bt === 'curvy') return 1.11;
      if (bt === 'athletic') return 1.04;
      return 1.0;
    }
    if (bt === 'slim') return 0.89;
    if (bt === 'curvy') return 1.14;
    if (bt === 'broad') return 1.09;
    if (bt === 'muscular') return 1.05;
    if (bt === 'athletic' || bt === 'balanced') return 0.99;
    return 1.04; // sculptural (default Sofia)
  })();
  const armSlim = walkInMode ? 0.96 : 1.0;
  const legWalkScale = walkInMode ? bodyLegScale : 1.0;
  const trouserDrape = walkInMode && isTailoredPants ? 1.55 : 0;
  const thighR0 = (walkInMode ? (isMale ? 16.0 : 15.4) : (isMale ? 14.6 : 13.8)) * legWalkScale + trouserDrape * 0.45;
  const thighR1 = (walkInMode ? (isMale ? 10.2 : 9.6) : (isMale ? 9.2 : 8.4)) * legWalkScale + trouserDrape * 0.65;
  const shinR0 = (walkInMode ? (isMale ? 10.2 : 9.5) : (isMale ? 9.0 : 8.2)) * legWalkScale + trouserDrape * 0.72;
  const shinR1 = (walkInMode ? (isMale ? 6.2 : 5.7) : (isMale ? 5.5 : 4.9)) * legWalkScale + trouserDrape * 1.05;
  const upperArmR0 = (isMale ? 7.8 : 6.4) * armSlim;
  const upperArmR1 = (isMale ? 5.8 : 4.8) * armSlim;
  const foreArmR0 = (isMale ? 5.8 : 4.8) * armSlim;
  const foreArmR1 = (isMale ? 4.2 : 3.6) * armSlim;

  const shadowScale = clamp(1 - pose.airGap * 0.008, 0.5, 1.0);
  // Livelier combined spring-damper physics + direct exercise impulse for expressive hair motion!
  const hairBounceDeg = clamp(tick.hairDynDeg + (pose.hairBounce ?? 0) * 0.55, -34, 38);

  // Sculpted anatomical hip/glute curve matched to bodyType (continuous lumbar -> rounded glute crest -> sub-gluteal tuck)
  const gluteExtra = !isMale ? clamp((bodyLegScale - 1.0) * 18, -3.2, 5.2) : 0;
  const glutePeakX = (-24.6 - gluteExtra).toFixed(1);
  const gluteHighX = (-23.6 - gluteExtra * 0.85).toFixed(1);
  const gluteLowX = (-21.8 - gluteExtra * 0.65).toFixed(1);
  const gluteTuckX = (-15.8 - gluteExtra * 0.25).toFixed(1);
  const femalePelvisFillPath = `M -13.6,-21 C -15.6,-15 ${gluteHighX},-9.5 ${glutePeakX},1.5 C ${glutePeakX},10.2 ${gluteLowX},17.2 ${gluteTuckX},21.2 C -8.5,23.2 4.5,22.2 14.6,15.6 C 17.6,10.2 18.2,2.4 17.2,-6.8 C 16.4,-13.0 15.2,-17.8 13.8,-21.0 C 4.8,-22.2 -4.8,-22.2 -13.6,-21 Z`;
  const femalePelvisOutlinePath = `M -13.6,-20.5 C -15.6,-14.8 ${gluteHighX},-9.5 ${glutePeakX},1.5 C ${glutePeakX},10.2 ${gluteLowX},17.2 ${gluteTuckX},21.2 M 13.8,-20.5 C 15.2,-17.5 16.4,-13.0 17.2,-6.8 C 18.2,2.4 17.6,10.2 14.8,15.2`;
  const malePelvisFillPath = 'M -15.6,-21 C -18.5,-15 -21.8,-9 -21.4,1.0 C -20.8,10.2 -17.5,17.2 -11.5,20.5 C -4.0,22.2 6.8,21.4 15.8,15.2 C 18.8,9.8 19.4,1.6 18.4,-7.5 C 17.6,-13.5 16.4,-18.0 15.2,-21.0 C 5.5,-22.5 -5.5,-22.5 -15.6,-21 Z';
  const malePelvisOutlinePath = 'M -15.6,-20.5 C -18.5,-14.8 -21.8,-9 -21.4,1.0 C -20.8,10.2 -17.5,17.2 -11.5,20.5 M 15.2,-20.5 C 16.4,-17.8 17.6,-13.5 18.4,-7.5 C 19.4,1.6 18.8,9.8 16.0,14.8';

  const renderHand = (
    wrist: Pt,
    elbow: Pt,
    isFar: boolean,
    isFist: boolean,
    wristLagDeg = 0,
    fingerWave = 0
  ) => {
    const angDeg = (Math.atan2(wrist.y - elbow.y, wrist.x - elbow.x) * 180) / Math.PI + wristLagDeg;
    const hScale = walkInMode ? (isMale ? 1.16 : 1.07) : isMale ? 1.14 : 1.0;
    const fill = isFar ? `url(#${uid}-skinFarGrad)` : `url(#${uid}-skinGrad)`;
    const deepFill = isFar ? skinDeep : skinShade;
    const crease = isFar ? skinDeep : skinOutline;
    const fStroke = walkInMode ? softSkinStroke : skinOutline;

    // Build an organic, loose 2-segment finger curving gently toward the anterior palm (-Y) with dynamic sway
    const buildLooseFinger = (
      bx: number,
      by: number,
      len1: number,
      len2: number,
      r0: number,
      r1: number,
      r2: number,
      baseDeg: number,
      tipDeg: number
    ) => {
      const a1 = (baseDeg * Math.PI) / 180;
      const a2 = ((baseDeg + tipDeg) * Math.PI) / 180;
      const u1x = Math.cos(a1);
      const u1y = Math.sin(a1);
      const n1x = -u1y;
      const n1y = u1x;
      const mx = bx + u1x * len1;
      const my = by + u1y * len1;

      const u2x = Math.cos(a2);
      const u2y = Math.sin(a2);
      const n2x = -u2y;
      const n2y = u2x;
      const tx = mx + u2x * len2;
      const ty = my + u2y * len2;

      const bnx = n1x + n2x;
      const bny = n1y + n2y;
      const bLen = Math.max(0.001, Math.hypot(bnx, bny));
      const mnX = bnx / bLen;
      const mnY = bny / bLen;

      const p0a = { x: bx - n1x * r0, y: by - n1y * r0 };
      const p0b = { x: bx + n1x * r0, y: by + n1y * r0 };
      const p1a = { x: mx - mnX * r1, y: my - mnY * r1 };
      const p1b = { x: mx + mnX * r1, y: my + mnY * r1 };
      const p2a = { x: tx - n2x * r2, y: ty - n2y * r2 };
      const p2b = { x: tx + n2x * r2, y: ty + n2y * r2 };
      const tipCap = { x: tx + u2x * (r2 * 1.42), y: ty + u2y * (r2 * 1.42) };
      const f = (v: number) => v.toFixed(1);

      const path = [
        `M ${f(p0a.x)},${f(p0a.y)}`,
        `Q ${f((p0a.x + p1a.x) * 0.5)},${f((p0a.y + p1a.y) * 0.5)} ${f(p1a.x)},${f(p1a.y)}`,
        `Q ${f((p1a.x + p2a.x) * 0.5)},${f((p1a.y + p2a.y) * 0.5)} ${f(p2a.x)},${f(p2a.y)}`,
        `Q ${f(tipCap.x)},${f(tipCap.y)} ${f(p2b.x)},${f(p2b.y)}`,
        `Q ${f((p1b.x + p2b.x) * 0.5)},${f((p1b.y + p2b.y) * 0.5)} ${f(p1b.x)},${f(p1b.y)}`,
        `Q ${f((p0b.x + p1b.x) * 0.5)},${f((p0b.y + p1b.y) * 0.5)} ${f(p0b.x)},${f(p0b.y)}`,
        'Z',
      ].join(' ');

      const pipCrease = `M ${f(mx - mnX * (r1 * 0.72))},${f(my - mnY * (r1 * 0.72))} L ${f(mx + mnX * (r1 * 0.72))},${f(my + mnY * (r1 * 0.72))}`;
      const nailStart = { x: tx - u2x * (r2 * 1.2) + n2x * (r2 * 0.42), y: ty - u2y * (r2 * 1.2) + n2y * (r2 * 0.42) };
      const nailEnd = { x: tx + u2x * (r2 * 0.85) + n2x * (r2 * 0.12), y: ty + u2y * (r2 * 0.85) + n2y * (r2 * 0.12) };
      const nailPath = `M ${f(nailStart.x)},${f(nailStart.y)} L ${f(nailEnd.x)},${f(nailEnd.y)}`;

      return { path, pipCrease, nailPath };
    };

    // Loose physiological walking finger cascade: index loosest -> pinky softest curl, trailing smoothly with fingerWave!
    // In hand-local coords, negative angles curl forward/inward (-Y), positive angles open backward (+Y) on forward swing.
    const wTrail = walkInMode ? fingerWave : 0;
    const relaxBase = walkInMode ? 1.0 : 0.45;
    const pinkyFinger = buildLooseFinger(
      10.4,
      3.8,
      5.8,
      4.5,
      1.35,
      1.18,
      0.92,
      -12 * relaxBase - wTrail * 16.5,
      -26 * relaxBase - wTrail * 12.0
    );
    const ringFinger = buildLooseFinger(
      11.2,
      2.1,
      6.9,
      5.5,
      1.48,
      1.28,
      0.98,
      -9 * relaxBase - wTrail * 14.0,
      -22 * relaxBase - wTrail * 10.5
    );
    const middleFinger = buildLooseFinger(
      11.5,
      0.1,
      7.8,
      6.2,
      1.56,
      1.34,
      1.02,
      -6 * relaxBase - wTrail * 11.5,
      -17 * relaxBase - wTrail * 9.0
    );
    const indexFinger = buildLooseFinger(
      10.8,
      -2.2,
      7.1,
      5.6,
      1.52,
      1.30,
      1.00,
      -3 * relaxBase - wTrail * 9.0,
      -12 * relaxBase - wTrail * 7.2
    );
    // Relaxed anatomical thumb resting slightly apart along the anterior radial edge with subtle secondary sway
    const thumbRotDeg = -wTrail * 5.2;

    return (
      <g
        transform={`translate(${wrist.x.toFixed(1)} ${wrist.y.toFixed(1)}) rotate(${angDeg.toFixed(1)}) scale(${hScale.toFixed(2)})`}
      >
        {isFist ? (
          <>
            {/* Wrist bridge blending seamlessly from forearm cuff into athletic metacarpal back */}
            <path
              d="M -4.8,-3.5 C -1.8,-4.2 1.8,-5.8 6.8,-6.2 C 11.2,-6.6 15.2,-5.4 16.4,-3.2 C 17.6,-1.0 17.6,2.8 16.2,5.0 C 14.8,7.0 10.6,7.6 5.8,7.2 C 1.2,6.8 -2.0,5.2 -4.8,3.6 Z"
              fill={fill}
              stroke={skinOutline}
              strokeWidth="0.98"
              strokeLinejoin="round"
            />
            {/* Palmar hollow AO beneath curled phalanges */}
            <path
              d="M 5.2,-5.2 C 9.2,-5.8 13.8,-4.8 15.2,-2.2 C 15.8,0.4 15.4,3.4 14.2,5.2 C 11.8,6.6 7.8,6.6 5.0,5.6 Z"
              fill={skinDeep}
              opacity="0.22"
            />
            {/* 4 distinct stacked curled fingers (index top -> pinky bottom) with knuckle domes */}
            {[
              { y0: -5.6, y1: -2.2, xTip: 17.6, h: -4.0 },
              { y0: -2.5, y1: 1.0, xTip: 18.2, h: -0.8 },
              { y0: 0.8, y1: 4.1, xTip: 17.4, h: 2.4 },
              { y0: 3.8, y1: 6.7, xTip: 15.4, h: 5.2 },
            ].map((fg, i) => {
              const my = (fg.y0 + fg.y1) * 0.5;
              return (
                <g key={`fist-fg-${i}`}>
                  <path
                    d={`M 7.8,${fg.y0.toFixed(1)} C 12.6,${(fg.y0 - 0.5).toFixed(1)} ${fg.xTip.toFixed(1)},${(fg.y0 + 0.3).toFixed(1)} ${fg.xTip.toFixed(1)},${my.toFixed(1)} C ${fg.xTip.toFixed(1)},${(fg.y1 - 0.2).toFixed(1)} 12.6,${(fg.y1 + 0.5).toFixed(1)} 7.8,${fg.y1.toFixed(1)} C 6.6,${(my + 0.8).toFixed(1)} 6.6,${(my - 0.8).toFixed(1)} 7.8,${fg.y0.toFixed(1)} Z`}
                    fill={fill}
                    stroke={crease}
                    strokeWidth="0.72"
                    strokeLinejoin="round"
                  />
                  {/* Proximal/middle knuckle crease */}
                  <path
                    d={`M 12.4,${(fg.y0 + 0.6).toFixed(1)} Q 13.0,${my.toFixed(1)} 12.2,${(fg.y1 - 0.6).toFixed(1)}`}
                    fill="none"
                    stroke={crease}
                    strokeWidth="0.62"
                    opacity="0.52"
                    strokeLinecap="round"
                  />
                  {/* Subtle knuckle ridge highlight */}
                  <path
                    d={`M 9.0,${fg.h.toFixed(1)} L ${(fg.xTip - 2.6).toFixed(1)},${(fg.h + 0.1).toFixed(1)}`}
                    fill="none"
                    stroke="rgba(255,255,255,0.34)"
                    strokeWidth="0.92"
                    strokeLinecap="round"
                  />
                </g>
              );
            })}
            {/* Cast shadow beneath locking thumb onto curled index & middle fingers */}
            <path
              d="M -0.4,-2.8 C 2.4,-5.0 5.4,-5.2 7.8,-4.2 C 9.8,-3.3 11.6,-1.9 11.4,-0.2 C 11.1,1.3 8.8,1.8 6.4,0.8 C 4.2,-0.1 2.0,-0.8 0.2,-1.6 Z"
              fill={skinDeep}
              transform="translate(0.5 1.3)"
              opacity="0.32"
            />
            {/* Articulated 2-segment radial thumb tucked snugly across index/middle knuckles */}
            <path
              d="M -2.2,-2.6 C -0.4,-4.8 2.2,-5.8 4.4,-5.2 C 5.8,-4.8 6.8,-4.6 8.2,-4.0 C 10.2,-3.1 11.8,-1.8 11.4,-0.1 C 11.0,1.4 8.6,1.6 6.4,0.6 C 4.6,-0.2 3.2,-0.9 1.6,-1.4 C -0.2,-1.8 -1.8,-1.6 -2.2,-2.6 Z"
              fill={fill}
              stroke={skinOutline}
              strokeWidth="0.92"
              strokeLinejoin="round"
            />
            {/* Subtle thumb MCP bend + IP joint crease & warm dorsal highlight */}
            <path
              d="M 1.2,-4.4 Q 1.9,-2.9 1.2,-1.5 M 5.8,-4.5 Q 6.4,-2.2 5.4,-0.2"
              fill="none"
              stroke={crease}
              strokeWidth="0.60"
              opacity="0.50"
              strokeLinecap="round"
            />
            <path
              d="M 0.8,-3.8 Q 3.8,-4.7 6.2,-3.7 M 7.2,-3.3 Q 9.4,-2.4 10.4,-0.9"
              fill="none"
              stroke="rgba(255,255,255,0.36)"
              strokeWidth="0.95"
              strokeLinecap="round"
            />
            {/* Hypothenar heel crease */}
            <path
              d="M -2.2,2.4 Q 2.6,4.8 6.8,4.4"
              fill="none"
              stroke={skinDeep}
              strokeWidth="0.72"
              opacity="0.45"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            {/* Loose, independently swaying articulated fingers (pinky -> ring -> middle) layered behind palm */}
            <path
              d={pinkyFinger.path}
              fill={deepFill}
              stroke={fStroke}
              strokeWidth="0.72"
              strokeLinejoin="round"
              opacity="0.92"
            />
            <path
              d={ringFinger.path}
              fill={fill}
              stroke={fStroke}
              strokeWidth="0.76"
              strokeLinejoin="round"
            />
            <path
              d={middleFinger.path}
              fill={fill}
              stroke={fStroke}
              strokeWidth="0.78"
              strokeLinejoin="round"
            />
            {/* Seamless wrist -> metacarpal palm body with OPEN wrist edge (zero hard line across wrist!) */}
            <path
              d="M -5.4,-3.5 C -1.8,-4.5 2.8,-5.2 6.6,-4.8 C 9.4,-4.5 11.6,-3.8 12.6,-2.5 C 13.4,-1.2 13.4,2.4 12.0,4.5 C 10.2,6.4 6.2,6.5 2.0,5.8 C -1.4,5.1 -3.6,4.2 -5.4,3.5 Z"
              fill={fill}
            />
            <path
              d="M -4.2,-3.6 C -1.2,-4.4 2.8,-5.2 6.6,-4.8 C 9.4,-4.5 11.6,-3.8 12.6,-2.5 C 13.4,-1.2 13.4,2.4 12.0,4.5 C 10.2,6.4 6.2,6.5 2.0,5.8 C -1.2,5.2 -3.2,4.3 -4.4,3.6"
              fill="none"
              stroke={fStroke}
              strokeWidth={walkInMode ? '0.80' : '0.94'}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Foreground loose index finger with organic curve & dynamic trail */}
            <path
              d={indexFinger.path}
              fill={fill}
              stroke={fStroke}
              strokeWidth="0.80"
              strokeLinejoin="round"
            />
            {/* Subtle PIP knuckle creases & delicate dorsal nail catchlights along the loose fingertips */}
            <path
              d={`${indexFinger.pipCrease} ${middleFinger.pipCrease} ${ringFinger.pipCrease}`}
              fill="none"
              stroke={crease}
              strokeWidth="0.52"
              opacity="0.40"
              strokeLinecap="round"
            />
            <path
              d={`${indexFinger.nailPath} ${middleFinger.nailPath} ${ringFinger.nailPath}`}
              fill="none"
              stroke="rgba(255,245,240,0.68)"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
            {/* Soft palmar hollow shade & curved life-line crease defining palm depth */}
            <path
              d="M 1.2,0.2 C 4.8,-0.6 8.2,0.6 9.8,3.2"
              fill="none"
              stroke={skinDeep}
              strokeWidth="0.78"
              opacity="0.38"
              strokeLinecap="round"
            />
            <ellipse
              cx="6.4"
              cy="2.2"
              rx="3.6"
              ry="1.9"
              fill={skinDeep}
              opacity="0.12"
            />
            {/* Relaxed loose anatomical thumb with subtle secondary sway */}
            <g transform={`rotate(${thumbRotDeg.toFixed(2)} 1.0 -3.2)`}>
              <path
                d="M -1.6,-3.0 C 0.2,-5.0 2.4,-6.9 4.5,-7.1 C 5.8,-7.2 7.0,-6.6 8.4,-6.5 C 10.2,-6.3 12.2,-6.0 13.2,-5.0 C 13.9,-4.3 13.4,-3.0 12.1,-2.8 C 10.4,-2.5 8.6,-3.0 7.0,-3.3 C 5.7,-3.5 4.8,-2.8 3.6,-1.8"
                fill={fill}
                stroke={fStroke}
                strokeWidth="0.82"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Soft first web-space shadow separating relaxed thumb from index */}
              <path
                d="M 5.6,-3.4 C 7.2,-3.6 8.8,-3.5 10.2,-2.9"
                fill="none"
                stroke={skinDeep}
                strokeWidth="0.75"
                opacity="0.40"
                strokeLinecap="round"
              />
              {/* Articulated MCP/IP creases & distal thumbnail */}
              <path
                d="M 3.0,-5.4 Q 4.0,-4.0 3.6,-2.7 M 7.8,-6.0 Q 8.3,-4.6 7.6,-3.3"
                fill="none"
                stroke={crease}
                strokeWidth="0.54"
                opacity="0.44"
                strokeLinecap="round"
              />
              <path
                d="M 11.0,-5.5 C 12.3,-5.4 13.1,-4.8 13.0,-4.0"
                fill="none"
                stroke="rgba(255,245,240,0.70)"
                strokeWidth="0.86"
                strokeLinecap="round"
              />
            </g>
            {/* Subtle dorsal wrist/hand rim highlight */}
            <path
              d="M 0.8,-4.2 Q 3.6,-5.6 6.8,-5.2 M 2.4,4.2 Q 6.4,5.4 10.2,4.4"
              fill="none"
              stroke="rgba(255,255,255,0.26)"
              strokeWidth="0.88"
              strokeLinecap="round"
            />
          </>
        )}
      </g>
    );
  };

  const renderShoe = (ankle: Pt, heelLift: number, isFar: boolean) => {
    const rot = heelLift * 36;
    const fw = walkInMode ? resolvedFootwear : 'sneakers';
    const isClassicDressShoe = fw === 'classic';
    const isBoot = fw === 'boots';
    const isBarefoot = fw === 'barefoot';
    const upperFill = isClassicDressShoe || isBoot
      ? isFar
        ? '#18181B'
        : '#27272A'
      : isFar
        ? '#94A3B8'
        : `url(#${uid}-shoeUpperGrad)`;
    const soleFill = isFar ? '#1E293B' : '#0F172A';
    const accent = isAthleticOutfit
      ? isFar
        ? 'rgba(20,184,166,0.58)'
        : '#2DD4BF'
      : isFar
        ? 'rgba(148,163,184,0.45)'
        : 'rgba(100,116,139,0.55)';
    return (
      <g transform={`translate(${ankle.x.toFixed(1)} ${ankle.y.toFixed(1)}) rotate(${rot.toFixed(1)})`}>
        {isBarefoot ? (
          <>
            {/* Sculpted anatomical bare side-profile foot */}
            <path
              d="M -10,-2.5 C -11,3.5 -11.5,9.5 -10.5,12.2 L 26.8,12.4 C 28.5,11.6 28.4,8.6 25.0,6.6 C 18.8,3.6 12.2,1.0 6.5,-2.8 C 3.2,-1.6 -3.5,-1.8 -10,-2.5 Z"
              fill={isFar ? `url(#${uid}-skinFarGrad)` : `url(#${uid}-skinGrad)`}
              stroke={skinOutline}
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            <path
              d="M 11,2.2 Q 20,5.2 25.6,9.2"
              fill="none"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.0"
              strokeLinecap="round"
            />
          </>
        ) : isBoot ? (
          <>
            {/* Structured ankle boot matching goth/punk/boot footwear */}
            <path
              d="M -9.2,-18.5 L 7.8,-17.8 L 8.2,-3.2 C 12.2,-1.0 16.5,0.4 22.0,1.4 C 27.6,2.4 30.0,5.8 29.4,9.2 L -12.4,9.2 C -12.8,4.0 -11.2,-6.5 -9.2,-18.5 Z"
              fill={upperFill}
              stroke="#09090B"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            <path
              d="M 4.5,-13.0 L 7.8,-12.5 M 4.8,-8.8 L 8.2,-8.2 M 5.2,-4.6 L 8.6,-4.0"
              stroke="rgba(226,232,240,0.42)"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <path
              d="M -12.8,8.6 L 30.0,8.8 C 30.8,10.2 30.2,12.4 28.8,12.6 L -12.0,12.6 C -13.2,12.2 -13.4,10.0 -12.8,8.6 Z"
              fill="#09090B"
            />
          </>
        ) : isClassicDressShoe ? (
          <>
            {/* Sleek tailored loafer / classic studio pump matched 1:1 to LowerBodyLegs classic footwear */}
            <path
              d="M -11,-1.5 C -12,-1.5 -12.6,5.0 -12.2,9.2 L 29.2,9.4 C 30.2,5.6 26.8,2.2 20.5,1.2 C 14.5,0.3 9.5,-1.6 6.2,-3.0 C 3.4,-1.4 -2.2,-1.0 -11,-1.5 Z"
              fill={upperFill}
              stroke="#09090B"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M 12,1.6 Q 22,2.8 27.6,6.8"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.15"
              strokeLinecap="round"
            />
            <path
              d="M -12.6,8.8 L 29.8,9.0 C 30.4,10.2 29.6,12.2 28.4,12.5 L -11.8,12.5 C -13.0,12.2 -13.2,10.0 -12.6,8.8 Z"
              fill="#09090B"
            />
          </>
        ) : (
          <>
            {/* Ankle sock collar */}
            <path
              d="M -7,-4 L 6,-4 L 7,1 L -8,1 Z"
              fill={isFar ? '#475569' : '#CBD5E1'}
              stroke="#0F172A"
              strokeWidth="0.9"
            />
            {/* Sculpted athletic / casual sneaker upper */}
            <path
              d="M -11,-1.5 C -12,-1.5 -13,4.5 -12.5,8.5 L 30,8.8 C 31.2,4.5 27.6,1.2 21.5,0.4 C 15.2,-0.5 10.6,-2.2 6.8,-3.5 C 4.2,-2.2 -1.5,-1.2 -11,-1.5 Z"
              fill={upperFill}
              stroke="#0F172A"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Heel stabilizer cup */}
            <path
              d="M -12,1.5 Q -6,2.2 -4,8.6 L -12.4,8.5 Z"
              fill={isFar ? '#334155' : '#1E293B'}
              opacity="0.88"
            />
            {/* Toe box highlight */}
            <path
              d="M 16,1.0 Q 25,2.0 28.5,6.2"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Sculpted cushioning midsole + rubber outsole */}
            <path
              d="M -13.2,8.2 L 30.8,8.5 C 32.0,9.5 31.8,11.6 30.2,12.2 L -12.6,12.2 C -14.0,11.6 -14.2,9.2 -13.2,8.2 Z"
              fill={isFar ? '#CBD5E1' : '#F8FAFC'}
              stroke="#0F172A"
              strokeWidth="1.1"
            />
            <path
              d="M -12.4,10.6 L 30.4,10.8 C 30.8,11.8 30.0,12.6 29.0,12.6 L -11.8,12.6 C -13.0,12.4 -13.0,11.3 -12.4,10.6 Z"
              fill={soleFill}
            />
            {/* Laces & side accent */}
            <path d="M 8.2,-1.8 L 11.4,0.8 M 11.8,-0.8 L 14.8,1.5 M 15.0,0.2 L 17.6,2.2" stroke="#334155" strokeWidth="1.15" strokeLinecap="round" />
            <path d="M -3,4.2 Q 8,2.2 19,5.4" fill="none" stroke={accent} strokeWidth="2.1" strokeLinecap="round" />
          </>
        )}
      </g>
    );
  };

  const renderDumbbell = (hand: Pt, elbow: Pt, isFar: boolean) => {
    const angDeg = (Math.atan2(hand.y - elbow.y, hand.x - elbow.x) * 180) / Math.PI;
    const hScale = isMale ? 1.14 : 1.0;
    const skinFill = isFar ? `url(#${uid}-skinFarGrad)` : `url(#${uid}-skinGrad)`;
    const crease = isFar ? skinDeep : skinOutline;
    const plateStroke = isFar ? 'rgba(20,184,166,0.68)' : '#2DD4BF';
    const plateFill = isFar ? '#0F172A' : `url(#${uid}-dbGrad)`;
    const s = dbScale;
    const shaftHalf = 14.5 + clamp((s - 1) * 3.5, 0, 2.5);
    const hexPts = '-9.8,-5.7 -5.7,-9.8 5.7,-9.8 9.8,-5.7 9.8,5.7 5.7,9.8 -5.7,9.8 -9.8,5.7';
    const hexInPts = '-6.9,-4.0 -4.0,-6.9 4.0,-6.9 6.9,-4.0 6.9,4.0 4.0,6.9 -4.0,6.9 -6.9,4.0';
    return (
      <g
        transform={`translate(${hand.x.toFixed(1)} ${hand.y.toFixed(1)}) rotate(${angDeg.toFixed(1)})`}
      >
        {/* LAYER 1 (BEHIND HAND): Rear rubber hex plate + steel grip shaft in clear 3D perspective */}
        <g transform={`translate(7.5 0) rotate(-14) scale(${s.toFixed(2)})`}>
          {/* Far/upper rubber hex plate clearly peeking above the index edge of the fist */}
          <g transform={`translate(-1.8 ${(-shaftHalf).toFixed(1)}) scale(0.92)`}>
            <polygon points={hexPts} fill="#020617" transform="translate(-0.8 1.0)" opacity="0.65" />
            <polygon points={hexPts} fill={plateFill} stroke="#020617" strokeWidth="1.35" />
            <polygon points={hexInPts} fill="none" stroke={plateStroke} strokeWidth="1.4" opacity="0.88" />
            <circle cx="0" cy="0" r="2.8" fill={isFar ? '#64748B' : '#CBD5E1'} stroke="#0F172A" strokeWidth="0.8" />
          </g>
          {/* Knurled chrome handle shaft running cleanly through the gripping hand */}
          <rect
            x="-3.6"
            y={(-shaftHalf).toFixed(1)}
            width="7.2"
            height={(shaftHalf * 2).toFixed(1)}
            rx="2.6"
            fill={isFar ? '#64748B' : '#CBD5E1'}
            stroke="#0F172A"
            strokeWidth="0.95"
          />
          <line x1="-1.3" y1={(-shaftHalf + 2).toFixed(1)} x2="-1.3" y2={(shaftHalf - 2).toFixed(1)} stroke="rgba(255,255,255,0.58)" strokeWidth="0.95" />
          <line x1="1.6" y1={(-shaftHalf + 2).toFixed(1)} x2="1.6" y2={(shaftHalf - 2).toFixed(1)} stroke="rgba(15,23,42,0.40)" strokeWidth="0.9" />
          {/* Anodized teal locking collars framing both sides of the palm */}
          <rect x="-5.4" y={(-shaftHalf + 4.4).toFixed(1)} width="10.8" height="2.6" rx="0.9" fill="#14B8A6" stroke="#0F766E" strokeWidth="0.55" />
          <rect x="-5.4" y={(shaftHalf - 7.0).toFixed(1)} width="10.8" height="2.6" rx="0.9" fill="#14B8A6" stroke="#0F766E" strokeWidth="0.55" />
        </g>

        {/* LAYER 2 (MIDDLE): Seamless anatomical hand tightly wrapped around the dumbbell handle */}
        <g transform={`scale(${hScale.toFixed(2)})`}>
          {/* Wrist & rounded metacarpal palm silhouette */}
          <path
            d="M -5.4,-3.6 C -2.2,-5.0 3.0,-6.8 8.8,-6.6 C 13.4,-6.4 16.0,-4.0 16.0,0.0 C 16.0,4.2 13.4,7.0 8.6,7.4 C 3.2,7.8 -1.8,5.6 -5.2,3.6 Z"
            fill={skinFill}
            stroke={skinOutline}
            strokeWidth="0.98"
            strokeLinejoin="round"
          />
          {/* Contact occlusion shadow tucked beneath finger wrap */}
          <path
            d="M 4.4,-5.4 C 7.8,-6.0 12.6,-5.2 14.0,-3.0 L 13.8,4.4 C 12.0,6.4 7.0,6.6 4.2,5.6 Z"
            fill={skinDeep}
            opacity="0.24"
          />
          {/* 4 sculpted organic tapered fingers curving cleanly over the shaft */}
          {[
            { y0: -6.0, y1: -2.4, xTip: 13.6, h: -4.2 },
            { y0: -2.6, y1: 1.0, xTip: 14.6, h: -0.8 },
            { y0: 0.8, y1: 4.3, xTip: 13.6, h: 2.5 },
            { y0: 4.0, y1: 7.0, xTip: 11.4, h: 5.5 },
          ].map((fg, i) => {
            const my = (fg.y0 + fg.y1) * 0.5;
            return (
              <g key={`db-fg-${i}`}>
                <path
                  d={`M 4.2,${fg.y0.toFixed(1)} C 9.4,${(fg.y0 - 0.5).toFixed(1)} ${fg.xTip.toFixed(1)},${(fg.y0 + 0.3).toFixed(1)} ${fg.xTip.toFixed(1)},${my.toFixed(1)} C ${fg.xTip.toFixed(1)},${(fg.y1 - 0.2).toFixed(1)} 9.4,${(fg.y1 + 0.5).toFixed(1)} 4.2,${fg.y1.toFixed(1)} C 3.2,${(my + 0.8).toFixed(1)} 3.2,${(my - 0.8).toFixed(1)} 4.2,${fg.y0.toFixed(1)} Z`}
                  fill={skinFill}
                  stroke={crease}
                  strokeWidth="0.72"
                  strokeLinejoin="round"
                />
                <path
                  d={`M 6.8,${fg.h.toFixed(1)} L ${(fg.xTip - 2.2).toFixed(1)},${(fg.h + 0.1).toFixed(1)}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.38)"
                  strokeWidth="0.92"
                  strokeLinecap="round"
                />
                <path
                  d={`M 9.6,${(fg.y0 + 0.6).toFixed(1)} Q 10.2,${my.toFixed(1)} 9.4,${(fg.y1 - 0.6).toFixed(1)}`}
                  fill="none"
                  stroke={crease}
                  strokeWidth="0.58"
                  opacity="0.50"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
          {/* Shadow cast under locking radial thumb onto knuckles */}
          <path
            d="M -1.0,-2.8 C 2.0,-5.0 5.0,-5.2 7.4,-4.2 C 9.4,-3.4 11.0,-2.1 10.8,-0.5 C 10.5,1.0 8.2,1.5 6.0,0.5 C 3.8,-0.3 1.6,-1.0 0.0,-1.6 Z"
            fill={skinDeep}
            transform="translate(0.5 1.3)"
            opacity="0.30"
          />
          {/* Articulated 2-segment thenar pad & locking thumb wrapping snugly across bar */}
          <path
            d="M -2.2,-2.6 C -0.4,-4.8 2.2,-5.8 4.4,-5.2 C 5.8,-4.8 6.8,-4.6 8.2,-4.0 C 10.2,-3.1 11.4,-1.8 11.0,-0.2 C 10.6,1.2 8.2,1.4 6.0,0.5 C 4.2,-0.3 2.8,-0.9 1.2,-1.4 C -0.4,-1.8 -1.8,-1.6 -2.2,-2.6 Z"
            fill={skinFill}
            stroke={skinOutline}
            strokeWidth="0.92"
            strokeLinejoin="round"
          />
          <path
            d="M 0.8,-3.8 Q 3.8,-4.7 6.0,-3.7 M 7.0,-3.3 Q 9.0,-2.5 10.0,-1.0"
            fill="none"
            stroke="rgba(255,255,255,0.38)"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
          <path
            d="M 1.4,-4.3 Q 2.0,-2.9 1.3,-1.5 M 5.6,-4.5 Q 6.2,-2.2 5.2,-0.2 M -2.8,-1.8 Q -1.6,0.6 -2.6,3.2"
            fill="none"
            stroke={skinDeep}
            strokeWidth="0.66"
            opacity="0.46"
            strokeLinecap="round"
          />
        </g>

        {/* LAYER 3 (IN FRONT OF HAND): Near rubber hex plate clearly visible below the pinky edge — never swallowed by the hand! */}
        <g transform={`translate(7.5 0) rotate(-14) scale(${s.toFixed(2)})`}>
          <g transform={`translate(1.8 ${shaftHalf.toFixed(1)}) scale(1.0)`}>
            <polygon points={hexPts} fill="#020617" transform="translate(1.1 1.2)" opacity="0.58" />
            <polygon points={hexPts} fill={plateFill} stroke="#020617" strokeWidth="1.35" />
            <polygon points={hexInPts} fill="none" stroke={plateStroke} strokeWidth="1.5" />
            <circle cx="0" cy="0" r="3.0" fill={isFar ? '#64748B' : '#E2E8F0'} stroke="#0F172A" strokeWidth="0.85" />
            <circle cx="-0.9" cy="-0.9" r="1.05" fill="rgba(255,255,255,0.82)" />
          </g>
        </g>
      </g>
    );
  };

  // Precompute ONE-PIECE seamless anatomical leg & arm silhouettes (eliminates all ball-jointed doll seams!)
  const legKneeR = (thighR1 + shinR0) * 0.5;
  const farLegUni = buildUnifiedLegSilhouette(
    { x: pose.hip.x - 5, y: pose.hip.y - 2 },
    farLegIK.joint,
    farLegIK.end,
    thighR0,
    legKneeR,
    shinR1,
    { isTailored: isTailoredPants && !hasBareLegs && !isShortsBottom, isMale }
  );
  const nearLegUni = buildUnifiedLegSilhouette(
    pose.hip,
    nearLegIK.joint,
    nearLegIK.end,
    thighR0 + 0.5,
    legKneeR + 0.3,
    shinR1 + 0.2,
    { isTailored: isTailoredPants && !hasBareLegs && !isShortsBottom, isMale }
  );

  const armElbowR = (upperArmR1 + foreArmR0) * 0.5;
  const farArmUni = buildUnifiedArmSilhouette(
    farSh,
    farArmIK.joint,
    farArmIK.end,
    upperArmR0,
    armElbowR,
    foreArmR1,
    1.0,
    { isSleeve: false, isMale }
  );
  const nearArmUni = buildUnifiedArmSilhouette(
    nearSh,
    nearArmIK.joint,
    nearArmIK.end,
    upperArmR0 + 0.4,
    armElbowR + 0.2,
    foreArmR1,
    1.0,
    { isSleeve: false, isMale }
  );

  // Seamless ONE-PIECE full long sleeve (shoulder -> elbow -> tailored wrist cuff, ZERO elbow joint ring!)
  const renderUnifiedLongSleeve = (sh: Pt, el: Pt, wrist: Pt, isFar: boolean) => {
    if (!isLongSleeve) return null;
    const extraBulk = isOuterwear ? 1.45 : isHoodie ? 1.8 : 0.75;
    const cuffFrac = isBlazer ? 0.87 : 0.90;
    const sleeve = buildUnifiedArmSilhouette(
      sh,
      el,
      wrist,
      upperArmR0 + (isMale ? 1.6 : 1.1) + extraBulk * 0.55,
      armElbowR + (isMale ? 1.3 : 1.0) + extraBulk * 0.6,
      foreArmR1 + 0.85 + extraBulk * 0.55,
      cuffFrac,
      { isSleeve: true, isMale }
    );
    const { endPt, endF, endB, dir, normal, elbowCreasePath, elbowBend } = sleeve;
    const rWrist = Math.hypot(endF.x - endPt.x, endF.y - endPt.y);
    const shirtCuffPt: Pt = { x: endPt.x + dir.x * 3.0, y: endPt.y + dir.y * 3.0 };

    return (
      <g>
        {/* Crisp inner white/secondary shirt cuff peeking from tailored blazer/suit sleeve */}
        {isBlazer && (
          <line
            x1={(shirtCuffPt.x - normal.x * (rWrist - 0.8)).toFixed(1)}
            y1={(shirtCuffPt.y - normal.y * (rWrist - 0.8)).toFixed(1)}
            x2={(shirtCuffPt.x + normal.x * (rWrist - 0.8)).toFixed(1)}
            y2={(shirtCuffPt.y + normal.y * (rWrist - 0.8)).toFixed(1)}
            stroke={isFar ? shirtSecShade : shirtSec}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        )}
        {/* Single unbroken fabric silhouette from shoulder to wrist cuff */}
        <path
          d={sleeve.fillPath}
          fill={isFar ? `url(#${uid}-shirtFarGrad)` : `url(#${uid}-shirtGrad)`}
        />
        {/* Open organic outer contour (leaves shoulder dome unstroked so sleeve melts seamlessly into blazer shoulder!) */}
        <path
          d={sleeve.outlinePath}
          fill="none"
          stroke={softShirtStroke}
          strokeWidth={isFar ? (limbStrokeW * 0.9).toFixed(2) : limbStrokeW.toFixed(2)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Subtle bend-reactive fabric fold inside inner elbow */}
        <path
          d={elbowCreasePath}
          fill="none"
          stroke={shirtDeep}
          strokeWidth="1.2"
          opacity={(0.12 + elbowBend * 0.34).toFixed(2)}
          strokeLinecap="round"
        />
        {/* Clean tailored wrist cuff hem + whisper cast shadow onto wrist */}
        <line
          x1={endB.x.toFixed(1)}
          y1={endB.y.toFixed(1)}
          x2={endF.x.toFixed(1)}
          y2={endF.y.toFixed(1)}
          stroke={shirtDeep}
          strokeWidth={isHoodie || isTurtleneck ? '2.8' : '1.9'}
          strokeLinecap="round"
        />
        <line
          x1={(endB.x + dir.x * 1.8).toFixed(1)}
          y1={(endB.y + dir.y * 1.8).toFixed(1)}
          x2={(endF.x + dir.x * 1.8).toFixed(1)}
          y2={(endF.y + dir.y * 1.8).toFixed(1)}
          stroke={skinDeep}
          strokeWidth="1.6"
          opacity="0.24"
          strokeLinecap="round"
        />
        {!isFar && (
          <>
            <path
              d={sleeve.highlightPath}
              fill="none"
              stroke="rgba(255,255,255,0.18)"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            {isBlazer && (
              <circle
                cx={(endPt.x - dir.x * 5.2 - normal.x * 1.4).toFixed(1)}
                cy={(endPt.y - dir.y * 5.2 - normal.y * 1.4).toFixed(1)}
                r="1.3"
                fill={shirtDeep}
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="0.45"
              />
            )}
          </>
        )}
      </g>
    );
  };

  // Short / off-shoulder sleeve cap with OPEN shoulder contour (never cuts a hard dark circle across shoulder!)
  const renderShortSleeveCap = (sh: Pt, el: Pt, isFar: boolean) => {
    if (isSleeveless || isLongSleeve) return null;
    const ux = el.x - sh.x;
    const uy = el.y - sh.y;
    const len = Math.max(1, Math.hypot(ux, uy));
    const dirX = ux / len;
    const dirY = uy / len;
    const nx = uy / len;
    const ny = -ux / len;

    const startOffset = isOffShoulder ? 11 : 0;
    const startPt: Pt = { x: sh.x + dirX * startOffset, y: sh.y + dirY * startOffset };
    const sleeveLen = isOffShoulder ? 25 : 22;
    const endPt: Pt = { x: sh.x + dirX * sleeveLen, y: sh.y + dirY * sleeveLen };
    const rTop = upperArmR0 + (isMale ? 1.8 : 1.3);
    const rCuff = upperArmR0 + (isMale ? 1.1 : 0.8);
    const cap = buildLimbGeometry(startPt, endPt, rTop, rCuff, 1.2, 1.2, 0.45);
    return (
      <g>
        <path
          d={cap.path}
          fill={isFar ? `url(#${uid}-shirtFarGrad)` : `url(#${uid}-shirtGrad)`}
        />
        {/* Open side & hem edges only — no harsh oval across the deltoid socket */}
        <path
          d={`M ${(startPt.x + nx * rTop + dirX * 6).toFixed(1)},${(startPt.y + ny * rTop + dirY * 6).toFixed(1)} L ${(endPt.x + nx * rCuff).toFixed(1)},${(endPt.y + ny * rCuff).toFixed(1)} L ${(endPt.x - nx * rCuff).toFixed(1)},${(endPt.y - ny * rCuff).toFixed(1)} L ${(startPt.x - nx * rTop + dirX * 4).toFixed(1)},${(startPt.y - ny * rTop + dirY * 4).toFixed(1)}`}
          fill="none"
          stroke={softShirtStroke}
          strokeWidth={limbStrokeW.toFixed(2)}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1={(endPt.x - nx * (rCuff - 0.5) + dirX * 2.0).toFixed(1)}
          y1={(endPt.y - ny * (rCuff - 0.5) + dirY * 2.0).toFixed(1)}
          x2={(endPt.x + nx * (rCuff - 0.5) + dirX * 2.0).toFixed(1)}
          y2={(endPt.y + ny * (rCuff - 0.5) + dirY * 2.0).toFixed(1)}
          stroke={skinDeep}
          strokeWidth="1.9"
          opacity="0.28"
          strokeLinecap="round"
        />
        {!isFar && (
          <path
            d={cap.highlightPath}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        )}
      </g>
    );
  };

  // Sport-shorts upper thigh overlay when resolvedBottom === 'sport-shorts'
  const renderShortsOverlay = (hipPt: Pt, kneePt: Pt, isFar: boolean) => {
    if (!isShortsBottom) return null;
    const ux = kneePt.x - hipPt.x;
    const uy = kneePt.y - hipPt.y;
    const len = Math.max(1, Math.hypot(ux, uy));
    const nx = uy / len;
    const ny = -ux / len;
    const frac = 0.52;
    const endPt: Pt = { x: hipPt.x + ux * frac, y: hipPt.y + uy * frac };
    const r0 = thighR0 + 1.4;
    const r1 = lerp(thighR0, thighR1, frac) + 1.3;
    const geo = buildLimbGeometry(hipPt, endPt, r0, r1, 2.4, 2.4, 0.42);
    return (
      <g>
        <path
          d={geo.path}
          fill={isFar ? `url(#${uid}-pantsFarGrad)` : `url(#${uid}-pantsGrad)`}
        />
        <line
          x1={(endPt.x - nx * r1).toFixed(1)}
          y1={(endPt.y - ny * r1).toFixed(1)}
          x2={(endPt.x + nx * r1).toFixed(1)}
          y2={(endPt.y + ny * r1).toFixed(1)}
          stroke={pantsDeep}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    );
  };

  const walkWrapperStyle: React.CSSProperties | undefined = walkTravel
    ? {
        flexShrink: 0,
        aspectRatio: '312 / 476.5',
        transformOrigin: '50% 100%',
        transform: `perspective(1100px) translate3d(${walkTravel.sideOffsetPct.toFixed(3)}%, 0px, 0px) rotateY(${walkTravel.sideTurnRotateY.toFixed(2)}deg) scale(${(walkTravel.stageScale * walkTravel.sideTurnScaleX * walkTravel.dir).toFixed(4)}, ${walkTravel.stageScale.toFixed(4)})`,
        opacity: walkTravel.sideOpacity,
        willChange: 'transform, opacity',
      }
    : undefined;

  return (
    <div
      style={walkWrapperStyle}
      className={`relative flex flex-col items-center justify-end select-none ${walkInMode ? 'shrink-0' : ''} ${className}`}
    >
      <svg
        viewBox={walkInMode ? '12 22 312 476.5' : '30 -51 312 547'}
        style={walkInMode ? { overflow: 'visible' } : undefined}
        className={walkInMode ? 'h-full w-full' : 'h-full max-h-full w-auto'}
        role="img"
        aria-label={walkInMode ? 'Sofia entrando andando de perfil' : `Vista lateral: ${def.name}`}
      >
        <defs>
          {/* Key light from upper-front-right (+X, -Y) giving rich 3D volume */}
          <linearGradient id={`${uid}-skinGrad`} x1="1" y1="0" x2="0" y2="0.6">
            <stop offset="0%" stopColor={skinLit} />
            <stop offset="48%" stopColor={skinMid} />
            <stop offset="100%" stopColor={skinShade} />
          </linearGradient>
          <linearGradient id={`${uid}-skinFarGrad`} x1="1" y1="0" x2="0" y2="0.8">
            <stop offset="0%" stopColor={skinShade} />
            <stop offset="100%" stopColor={skinDeep} />
          </linearGradient>
          <radialGradient id={`${uid}-headSkinGrad`} cx="68%" cy="38%" r="64%">
            <stop offset="0%" stopColor={skinLit} />
            <stop offset="56%" stopColor={skinMid} />
            <stop offset="100%" stopColor={skinShade} />
          </radialGradient>
          <radialGradient id={`${uid}-cheekBlush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={rgbaHex(blushColor, 0.42)} />
            <stop offset="100%" stopColor={rgbaHex(blushColor, 0)} />
          </radialGradient>

          <linearGradient id={`${uid}-shirtGrad`} x1="1" y1="0.1" x2="0" y2="0.9">
            <stop offset="0%" stopColor={shirtLit} />
            <stop offset="50%" stopColor={shirt} />
            <stop offset="100%" stopColor={shirtShade} />
          </linearGradient>
          <linearGradient id={`${uid}-shirtFarGrad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={shirtShade} />
            <stop offset="100%" stopColor={shirtDeep} />
          </linearGradient>
          <linearGradient id={`${uid}-shirtSecGrad`} x1="1" y1="0" x2="0" y2="0.9">
            <stop offset="0%" stopColor={shirtSecLit} />
            <stop offset="55%" stopColor={shirtSec} />
            <stop offset="100%" stopColor={shirtSecShade} />
          </linearGradient>

          <linearGradient id={`${uid}-pantsGrad`} x1="1" y1="0" x2="0" y2="0.8">
            <stop offset="0%" stopColor={pantsLit} />
            <stop offset="52%" stopColor={pants} />
            <stop offset="100%" stopColor={pantsShade} />
          </linearGradient>
          <linearGradient id={`${uid}-pantsFarGrad`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={pantsShade} />
            <stop offset="100%" stopColor={pantsDeep} />
          </linearGradient>
          <linearGradient id={`${uid}-tightsGrad`} x1="1" y1="0" x2="0" y2="0.8">
            <stop offset="0%" stopColor="#3F3F46" />
            <stop offset="55%" stopColor="#18181B" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
          <linearGradient id={`${uid}-tightsFarGrad`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>

          <linearGradient id={`${uid}-hairGrad`} x1="0.7" y1="0" x2="0.1" y2="1">
            <stop offset="0%" stopColor={hairLit} />
            <stop offset="46%" stopColor={hair} />
            <stop offset="100%" stopColor={hairDark} />
          </linearGradient>

          <linearGradient id={`${uid}-shoeUpperGrad`} x1="0.8" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>

          <linearGradient id={`${uid}-dbGrad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          <linearGradient id={`${uid}-bgMat`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(15,23,42,0)" />
            <stop offset="100%" stopColor="rgba(20,184,166,0.16)" />
          </linearGradient>

          {/* Continuous smoothed female torso clipPath so cropped sport-top sits 100% flush with natural collarbone slope */}
          <clipPath id={`${uid}-femaleTorsoClip`}>
            <path d={femaleTorsoPath} />
          </clipPath>
        </defs>

        {/* Subtle biomechanical vertical plumb line (sports mode only) */}
        {!walkInMode && (
          <line
            x1="172"
            y1="26"
            x2="172"
            y2={FLOOR_Y}
            stroke="rgba(45,212,191,0.20)"
            strokeWidth="1.3"
            strokeDasharray="5 6"
          />
        )}

        {/* Grounded gym floor mat (sports mode only) + clean layered floor contact shadow */}
        {!walkInMode && (
          <>
            <rect x="28" y={FLOOR_Y - 1} width="284" height="10" rx="5" fill="#0F172A" stroke="#14B8A6" strokeWidth="1.1" opacity="0.72" />
            <line x1="34" y1={FLOOR_Y + 0.5} x2="306" y2={FLOOR_Y + 0.5} stroke="rgba(45,212,191,0.58)" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="28" y={FLOOR_Y} width="284" height="12" rx="4" fill={`url(#${uid}-bgMat)`} opacity="0.65" />
          </>
        )}
        <ellipse
          cx={pose.hip.x + 2}
          cy={FLOOR_Y + 3}
          rx={(walkInMode ? 54 : 68) * shadowScale}
          ry={(walkInMode ? 6.8 : 8.6) * shadowScale}
          fill={walkInMode ? 'rgba(2,6,23,0.44)' : 'rgba(0,0,0,0.62)'}
        />
        <ellipse
          cx={pose.hip.x + 2}
          cy={FLOOR_Y + 2}
          rx={(walkInMode ? 36 : 44) * shadowScale}
          ry={(walkInMode ? 3.8 : 4.8) * shadowScale}
          fill={walkInMode ? 'rgba(2,6,23,0.52)' : 'rgba(2,6,23,0.72)'}
        />

        {/* Scale athlete cleanly from grounded floor line so head-to-foot matches Face.tsx */}
        <g transform={`translate(170 ${FLOOR_Y}) scale(${sideScale.toFixed(4)}) translate(-170 ${-FLOOR_Y})`}>

        {/* FAR ARM (seamless unified silhouette behind torso/head, zero joint rings) */}
        <g opacity="0.88">
          <path d={farArmUni.fillPath} fill={`url(#${uid}-skinFarGrad)`} />
          {!isLongSleeve && (
            <>
              <path
                d={farArmUni.outlinePath}
                fill="none"
                stroke={softSkinStroke}
                strokeWidth={(limbStrokeW * 0.92).toFixed(2)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={farArmUni.elbowCreasePath}
                fill="none"
                stroke={skinDeep}
                strokeWidth="1.0"
                opacity={(0.12 + farArmUni.elbowBend * 0.30).toFixed(2)}
                strokeLinecap="round"
              />
              {renderShortSleeveCap(farSh, farArmIK.joint, true)}
            </>
          )}
          {renderUnifiedLongSleeve(farSh, farArmIK.joint, farArmIK.end, true)}
          {usesDumbbells
            ? renderDumbbell(farArmIK.end, farArmIK.joint, true)
            : renderHand(
                farArmIK.end,
                farArmIK.joint,
                true,
                Boolean(pose.fistMode),
                pose.farWristLagDeg ?? 0,
                pose.farFingerWave ?? 0
              )}
        </g>

        {/* FAR LEG (seamless ONE-PIECE silhouette from hip to ankle — zero knee capsule ring!) */}
        <g>
          <path
            d={farLegUni.fillPath}
            fill={
              hasBareLegs || isShortsBottom
                ? `url(#${uid}-skinFarGrad)`
                : hasTightsLegs
                  ? `url(#${uid}-tightsFarGrad)`
                  : `url(#${uid}-pantsFarGrad)`
            }
          />
          <path
            d={farLegUni.outlinePath}
            fill="none"
            stroke={hasBareLegs || isShortsBottom ? softSkinStroke : hasTightsLegs ? '#09090B' : softPantsStroke}
            strokeWidth={(limbStrokeW * 0.95).toFixed(2)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={farLegUni.kneeCreasePath}
            fill="none"
            stroke={hasBareLegs || isShortsBottom ? skinDeep : pantsDeep}
            strokeWidth="1.15"
            opacity={(0.10 + farLegUni.kneeBend * 0.32).toFixed(2)}
            strokeLinecap="round"
          />
          {renderShortsOverlay({ x: pose.hip.x - 5, y: pose.hip.y - 2 }, farLegIK.joint, true)}
          {isAthleticOutfit && !hasBareLegs && (
            <path
              d={farLegUni.highlightPath}
              fill="none"
              stroke="rgba(186,230,253,0.20)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          )}
          {renderShoe(farLegIK.end, pose.farHeelLift, true)}
        </g>

        {/* SCULPTED ANATOMICAL TORSO (1:1 TORSO_L = 104 matched to Face.tsx & TorsoClothing.tsx) */}
        <g transform={`translate(${pose.hip.x.toFixed(1)} ${pose.hip.y.toFixed(1)}) rotate(${pose.torsoAngleDeg.toFixed(1)})`}>
          {/* Sculpted anatomical pelvis & hip silhouette (continuous lumbar -> rounded glute crest -> open sub-gluteal tuck) */}
          <path
            d={isMale ? malePelvisFillPath : femalePelvisFillPath}
            fill={isDress ? `url(#${uid}-shirtGrad)` : `url(#${uid}-pantsGrad)`}
          />
          <path
            d={isMale ? malePelvisOutlinePath : femalePelvisOutlinePath}
            fill="none"
            stroke={isDress ? softShirtStroke : softPantsStroke}
            strokeWidth={limbStrokeW.toFixed(2)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Deep posterior glute & lumbar cast shadow sculpting 3D hip roundness */}
          <path
            d={
              isMale
                ? 'M -19.8,1.0 C -19.2,10.2 -15.0,17.2 -7.2,19.2 C -12.6,13.6 -14.8,5.2 -14.2,-4.6 C -13.6,-11.5 -10.4,-17.2 -5.2,-20.2 C -14.6,-18.5 -20.5,-9.5 -19.8,1.0 Z'
                : `M ${(-22.8 - gluteExtra * 0.9).toFixed(1)},1.5 C ${(-22.2 - gluteExtra * 0.8).toFixed(1)},10.8 ${(-18.2 - gluteExtra * 0.5).toFixed(1)},17.6 -10.5,19.8 C -15.4,14.2 -17.0,5.8 -16.2,-4.2 C -15.4,-11.0 -12.2,-17.0 -7.2,-20.2 C -16.0,-18.0 ${(-23.4 - gluteExtra * 0.9).toFixed(1)},-8.5 ${(-22.8 - gluteExtra * 0.9).toFixed(1)},1.5 Z`
            }
            fill={isDress ? shirtDeep : pantsDeep}
            opacity="0.38"
          />
          {/* Subtle gluteal highlight & anterior hip specular sheen */}
          <path
            d={
              isMale
                ? 'M -19.5,-3 C -20.2,6 -16.5,14 -9.5,18.2'
                : `M ${(-22.4 - gluteExtra * 0.85).toFixed(1)},-4.5 C ${(-23.2 - gluteExtra * 0.88).toFixed(1)},4.8 ${(-20.4 - gluteExtra * 0.65).toFixed(1)},13.5 ${(-14.2 - gluteExtra * 0.25).toFixed(1)},18.6`
            }
            fill="none"
            stroke={isAthleticOutfit ? 'rgba(186,230,253,0.40)' : 'rgba(255,255,255,0.16)'}
            strokeWidth={isAthleticOutfit ? '1.45' : '1.1'}
            strokeLinecap="round"
          />
          <path
            d="M 13.6,-13.5 C 16.6,-6.2 16.8,3.0 14.0,11.2"
            fill="none"
            stroke={isAthleticOutfit ? 'rgba(153,246,228,0.34)' : 'rgba(255,255,255,0.14)'}
            strokeWidth={isAthleticOutfit ? '1.3' : '1.05'}
            strokeLinecap="round"
          />

          {isSportTop ? (
            <g transform={`scale(${(twistWidthScale * breathScale).toFixed(3)} 1)`}>
              {/* One seamless continuous female torso silhouette (TORSO_L = 104, smooth collarbone!) */}
              <path d={femaleTorsoPath} fill={`url(#${uid}-skinGrad)`} />
              {/* Tailored athletic cropped sport-top clipped strictly inside the continuous torso silhouette */}
              <g clipPath={`url(#${uid}-femaleTorsoClip)`}>
                {/* Subtle posterior shadow along bare lower back & midriff */}
                <path
                  d="M -11,-13 C -8,-29 -7,-44 -11,-59"
                  fill="none"
                  stroke={skinDeep}
                  strokeWidth="3.4"
                  opacity="0.34"
                  strokeLinecap="round"
                />
                {/* Soft waist/oblique muscle contour line */}
                <path
                  d={`M ${(5 + twistShift * 0.45).toFixed(1)},-46 C ${(7 + twistShift * 0.45).toFixed(1)},-34 ${(6 + twistShift * 0.45).toFixed(1)},-21 ${(5 + twistShift * 0.45).toFixed(1)},-11`}
                  fill="none"
                  stroke={skinShade}
                  strokeWidth="1.25"
                  opacity="0.44"
                  strokeLinecap="round"
                />
                {/* Soft drop shadow cast by top elastic band onto bare ribcage */}
                <path
                  d="M -18,-49 Q 3,-47 26,-50"
                  fill="none"
                  stroke={skinDeep}
                  strokeWidth="2.9"
                  opacity="0.34"
                  strokeLinecap="round"
                />
                {/* Sleek athletic sports bra cut: diagonal back armhole -> natural bust -> slim shoulder strap */}
                <path
                  d="M -23,-51 L -23,-70 C -15,-70 -8,-75 -6.5,-88 L -6.5,-108 L 4,-108 L 5,-89 C 8,-83 15,-80 26,-80 L 29,-51 Z"
                  fill={`url(#${uid}-shirtGrad)`}
                  stroke={shirtOutline}
                  strokeWidth="1.0"
                />
                {/* Wide fitted elastic underband */}
                <path d="M -21,-56 L 28,-56 L 28,-50 L -21,-50 Z" fill={shirtDeep} opacity="0.56" />
                <path
                  d="M -18,-53.5 Q 3,-52.5 24,-53.5"
                  fill="none"
                  stroke="rgba(255,255,255,0.24)"
                  strokeWidth="0.9"
                />
                {/* Neckline trim seam */}
                <path
                  d="M -18,-70 C -11,-70 -7,-75 -6.5,-88 L -6.5,-106"
                  fill="none"
                  stroke={shirtOutline}
                  strokeWidth="1.05"
                />
                <path
                  d="M 4,-106 L 5,-89 C 8,-83 15,-80 24,-80"
                  fill="none"
                  stroke={shirtOutline}
                  strokeWidth="1.05"
                />
                {/* Bust lit highlight + dynamic ribcage seam showing trunk twist! */}
                <path
                  d={`M ${(10 + twistShift * 0.45).toFixed(1)},-76 C ${(14 + twistShift * 0.45).toFixed(1)},-71 ${(16.5 + twistShift * 0.45).toFixed(1)},-65 ${(15 + twistShift * 0.45).toFixed(1)},-59`}
                  fill="none"
                  stroke="rgba(255,255,255,0.34)"
                  strokeWidth="2.0"
                  strokeLinecap="round"
                />
                {Math.abs(twistVal) > 0.12 && (
                  <path
                    d={`M ${(twistShift * 0.9).toFixed(1)},-101 C ${(twistShift * 1.1).toFixed(1)},-76 ${(twistShift * 0.6).toFixed(1)},-52 ${(twistShift * 0.15).toFixed(1)},-10`}
                    fill="none"
                    stroke="rgba(255,255,255,0.26)"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}
                <path
                  d="M -11,-54 C -13,-60 -13,-65 -11,-69"
                  fill="none"
                  stroke={shirtDeep}
                  strokeWidth="2.5"
                  opacity="0.44"
                  strokeLinecap="round"
                />
              </g>
              {/* Single crisp outer torso silhouette contour over both skin and top */}
              <path
                d={femaleTorsoPath}
                fill="none"
                stroke={softSkinStroke}
                strokeWidth={limbStrokeW.toFixed(2)}
                strokeLinejoin="round"
              />
            </g>
          ) : (
            <g transform={`scale(${twistWidthScale.toFixed(3)} 1)`}>
              {/* Full Torso Silhouette matched 1:1 to TorsoClothing (blazer / suit / jacket / cardigan / dress / tee / hoodie / turtleneck) */}
              <path
                d={
                  isMale
                    ? 'M -16,-8 C -15,-29 -13,-49 -18,-72 C -20,-85 -15,-99 -5,-104 L 7,-104 C 11,-96 15,-86 16.5,-76 C 19.5,-68 20.5,-60 18,-49 C 15.5,-36 14,-23 15.5,-8 C 6.5,-4 -6.5,-4 -16,-8 Z'
                    : femaleTorsoPath
                }
                fill={`url(#${uid}-shirtGrad)`}
                stroke={softShirtStroke}
                strokeWidth={limbStrokeW.toFixed(2)}
                strokeLinejoin="round"
              />

              {/* Off-shoulder bare collarbone / upper shoulder skin strip */}
              {isOffShoulder && !isMale && (
                <path
                  d="M -12,-87 C -10,-97 -6,-102 -4.6,-103.5 L 5.8,-103.5 C 8.4,-96.5 10.6,-89 12.2,-82 C 5,-82 -4,-84 -12,-87 Z"
                  fill={`url(#${uid}-skinGrad)`}
                  stroke={skinOutline}
                  strokeWidth="0.95"
                />
              )}

              {/* BLAZER / SUIT-TIE / JACKET / CARDIGAN: crisp inner blouse/shirt front + sculpted notched lapel */}
              {isOuterwear && (
                <>
                  {/* Exposed collarbone skin above inner V/scoop blouse */}
                  <path
                    d={
                      isMale
                        ? 'M 3,-103.5 L 7,-103.5 C 10.2,-97 12.6,-90 14.2,-84 C 10.2,-87 6.8,-93 3,-103.5 Z'
                        : 'M 2.5,-103.5 L 5.8,-103.5 C 8.4,-96.5 10.6,-88.5 12.2,-82 C 8.8,-86 5.8,-93 2.5,-103.5 Z'
                    }
                    fill={`url(#${uid}-skinGrad)`}
                  />
                  {/* Crisp inner shirtSecondaryColor blouse/shirt visible along the open front V of the blazer/jacket */}
                  <path
                    d={
                      isMale
                        ? 'M 6.2,-101 C 11.2,-92 15.6,-82 17.4,-72 C 19.8,-63 19.6,-53 17.6,-43 C 16.0,-32 15.2,-20 15.6,-8 L 10.4,-8 C 10.8,-22 11.5,-36 12.6,-50 C 13.6,-62 12.4,-74 8.8,-87 L 4.8,-99 Z'
                        : `M 5.6,-96 C 9.2,-90 11.6,-84 12.8,-79 C ${fBustTopX},-74 ${fBustPeakX},-67 ${fBustLowX},-59 C 15.5,-52 12.8,-44 12.0,-34 C 11.2,-24 12.6,-16 14.0,-8 L 8.8,-8 C 8.6,-19 8.2,-30 9.6,-42 C 11.2,-55 11.4,-66 9.8,-76 C 8.2,-84 6.2,-90 4.6,-95 Z`
                    }
                    fill={`url(#${uid}-shirtSecGrad)`}
                    stroke={shirtSecOutline}
                    strokeWidth="0.85"
                    strokeLinejoin="round"
                  />
                  {/* Suit tie peeking cleanly over white dress shirt */}
                  {clothingStyle === 'suit-tie' && (
                    <path
                      d="M 10.5,-92 L 14.2,-84 L 15.6,-50 L 13.4,-45 L 12.0,-51 L 11.4,-84 Z"
                      fill={shirtDeep}
                      stroke={shirtOutline}
                      strokeWidth="0.7"
                    />
                  )}
                  {/* Sculpted notched blazer/jacket lapel sweeping from collar around the bust to front waist button */}
                  <path
                    d={
                      isMale
                        ? 'M -5.8,-103.5 C 0.5,-102.5 5.2,-98.5 8.8,-91 L 12.2,-83 L 9.4,-80 L 13.2,-72 C 14.2,-58 13.4,-44 11.8,-30 L 6.4,-32 C 8.0,-47 8.4,-63 6.2,-78 C 3.4,-89 -1.2,-97 -7.2,-101.5 Z'
                        : 'M -5.6,-103.2 C 0.2,-102.0 4.6,-97.8 7.8,-90.5 L 11.0,-82.5 L 8.2,-79.5 L 11.8,-71.0 C 12.8,-58 11.6,-45 10.2,-32 L 5.2,-34 C 6.6,-47 7.0,-62 5.0,-76 C 2.4,-87 -1.4,-96 -7.0,-101.0 Z'
                    }
                    fill={shirtLit}
                    stroke={shirtOutline}
                    strokeWidth="1.0"
                    strokeLinejoin="round"
                  />
                  {/* Soft cast shadow tucked right underneath lapel fold */}
                  <path
                    d="M 5.4,-34 C 6.8,-47 7.2,-62 5.2,-76 C 2.6,-87 -1.2,-95 -6.2,-100"
                    fill="none"
                    stroke={shirtDeep}
                    strokeWidth="1.8"
                    opacity="0.46"
                    strokeLinecap="round"
                  />
                  {/* Subtle blazer front button at waist closure */}
                  {isBlazer && (
                    <circle
                      cx={isMale ? '11.8' : '10.6'}
                      cy="-26"
                      r="2.0"
                      fill={shirtDeep}
                      stroke="rgba(255,255,255,0.28)"
                      strokeWidth="0.6"
                    />
                  )}
                </>
              )}

              {/* HOODIE: relaxed folded hood resting behind neck/shoulders + front drawstring */}
              {isHoodie && (
                <>
                  <path
                    d="M -6,-102 C -14,-103 -22,-95 -23,-84 C -24,-75 -19,-68 -13,-67 C -10,-75 -9,-86 -6,-102 Z"
                    fill={shirtShade}
                    stroke={shirtOutline}
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -18,-88 C -19,-80 -16,-74 -12,-71"
                    fill="none"
                    stroke={shirtDeep}
                    strokeWidth="1.8"
                    opacity="0.45"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 8,-96 Q 11,-82 10,-68"
                    fill="none"
                    stroke={shirtSec}
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </>
              )}

              {/* DRESS-SHIRT / POLO: crisp folded collar & placket */}
              {isDressShirt && (
                <path
                  d="M -6.2,-103.5 C -1,-101 4,-96 9.5,-94 L 12.0,-87 L 6.5,-89 C 2,-92 -3,-97 -7.5,-101 Z"
                  fill={shirtLit}
                  stroke={shirtOutline}
                  strokeWidth="0.95"
                  strokeLinejoin="round"
                />
              )}

              {/* Deep posterior ribcage / lumbar shadow */}
              <path
                d={
                  isMale
                    ? 'M -12,-15 C -10.5,-36 -10,-54 -14,-75 C -15.5,-86 -12,-96 -6.5,-101'
                    : 'M -11,-15 C -7.5,-34 -6.5,-52 -11,-72 C -12.5,-85 -10,-94 -5,-99'
                }
                fill="none"
                stroke={shirtDeep}
                strokeWidth="3.3"
                opacity="0.44"
                strokeLinecap="round"
              />
              {/* Subtle anterior chest fabric highlight */}
              {!isOuterwear && (
                <path
                  d={
                    isMale
                      ? `M ${(10 + twistShift * 0.4).toFixed(1)},-88 C ${(15.5 + twistShift * 0.4).toFixed(1)},-76 ${(17 + twistShift * 0.4).toFixed(1)},-65 ${(15 + twistShift * 0.4).toFixed(1)},-55`
                      : `M ${(10 + twistShift * 0.4).toFixed(1)},-80 C ${(15 + twistShift * 0.4).toFixed(1)},-72 ${(17 + twistShift * 0.4).toFixed(1)},-65 ${(14 + twistShift * 0.4).toFixed(1)},-57`
                  }
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="2.0"
                  strokeLinecap="round"
                />
              )}
              {/* Side seam */}
              <path
                d={`M ${(1.5 + twistShift * 0.9).toFixed(1)},-96 C ${(2.5 + twistShift * 1.1).toFixed(1)},-68 ${(1 + twistShift * 0.5).toFixed(1)},-39 ${(1.5 + twistShift * 0.1).toFixed(1)},-10`}
                fill="none"
                stroke={shirtOutline}
                strokeWidth="0.9"
                opacity={isAthleticOutfit ? (Math.abs(twistVal) > 0.12 ? '0.62' : '0.32') : '0.24'}
                strokeDasharray={isAthleticOutfit ? '3 3' : undefined}
              />
              {/* Collar opening seam for standard tops */}
              {!isOuterwear && !isTurtleneck && !isOffShoulder && (
                <path
                  d={isSleeveless ? 'M -8,-102 Q 3,-91 13,-94' : 'M -8,-102 Q 3,-96 11,-100'}
                  fill="none"
                  stroke={shirtDeep}
                  strokeWidth="2.0"
                  strokeLinecap="round"
                />
              )}
              {/* Hem seam (hidden on outerwear & dresses since tailored hem / skirt flows smoothly over hip) */}
              {!isOuterwear && !isDress && (
                <path
                  d="M -14,-8 C -5,-4 6,-4 14,-8"
                  fill="none"
                  stroke={shirtDeep}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              )}

              {/* Delicate necklace / choker matched 1:1 to config.clothingAccessory */}
              {clothingAccessory !== 'none' && !isTurtleneck && (
                <g>
                  {clothingAccessory === 'choker' ? (
                    <path
                      d="M -5.4,-103.5 Q 0.4,-100.8 5.6,-103.0"
                      fill="none"
                      stroke="#18181B"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  ) : (
                    <>
                      <path
                        d="M -4.2,-101.2 C 0.6,-95.5 6.4,-92.5 10.6,-92.8"
                        fill="none"
                        stroke={
                          clothingAccessory === 'necklace-silver'
                            ? '#E2E8F0'
                            : clothingAccessory === 'necklace-pearl'
                              ? '#F8FAFC'
                              : '#F59E0B'
                        }
                        strokeWidth={clothingAccessory === 'necklace-pearl' ? '2.2' : '1.45'}
                        strokeDasharray={clothingAccessory === 'necklace-pearl' ? '1.8 2.4' : undefined}
                        strokeLinecap="round"
                      />
                      {clothingAccessory !== 'necklace-pearl' && (
                        <circle
                          cx="10.4"
                          cy="-92.2"
                          r="1.7"
                          fill={clothingAccessory === 'necklace-silver' ? '#F1F5F9' : '#FDE68A'}
                          stroke={clothingAccessory === 'necklace-silver' ? '#64748B' : '#B45309'}
                          strokeWidth="0.55"
                        />
                      )}
                    </>
                  )}
                </g>
              )}
            </g>
          )}

          {/* Waistband: athletic compression band in gym mode; clean tailored/jeans band when tucked; omitted under blazer/jacket/dress */}
          {!isOuterwear && !isDress && (
            <g>
              {isSportTop && (
                <path
                  d="M -12.6,-21.4 C -4,-23.6 4.8,-23.4 11.4,-21.0"
                  fill="none"
                  stroke={skinDeep}
                  strokeWidth="2.0"
                  opacity="0.32"
                  strokeLinecap="round"
                />
              )}
              <path
                d={
                  isMale
                    ? 'M -16.8,-6.2 C -6,-10.0 6,-10.0 16.0,-6.4 L 15.2,-15.8 C 5.5,-19.0 -5.5,-19.0 -16.0,-15.8 Z'
                    : isAthleticOutfit
                      ? 'M -17.2,-5.8 C -6.5,-9.2 5.5,-9.2 14.8,-6.0 C 13.8,-11.5 12.8,-16.8 11.8,-21.2 C 4.2,-23.8 -4.8,-23.8 -12.8,-21.4 C -14.5,-16.5 -16.0,-11.0 -17.2,-5.8 Z'
                      : 'M -16.8,-5.8 C -6.5,-8.8 5.5,-8.8 14.8,-6.0 L 13.8,-13.4 C 5.0,-15.6 -5.0,-15.6 -14.8,-13.4 Z'
                }
                fill={`url(#${uid}-pantsGrad)`}
                stroke={pantsOutline}
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
              <path
                d={
                  isMale || !isAthleticOutfit
                    ? 'M -15.6,-13.0 L -16.2,-6.8 C -11,-8.2 -6,-8.8 -2,-9.0 L -2,-15.0 C -7,-14.8 -12,-14.2 -15.6,-13.0 Z'
                    : 'M -12.4,-20.8 C -13.9,-16.4 -15.2,-11.2 -16.4,-6.5 C -11.4,-8.2 -6.8,-8.8 -3,-9.0 C -2.8,-13.6 -3.2,-18.4 -3.6,-22.5 C -6.8,-22.3 -9.8,-21.8 -12.4,-20.8 Z'
                }
                fill={pantsDeep}
                opacity="0.44"
              />
              {isAthleticOutfit ? (
                <>
                  <path
                    d={
                      isMale
                        ? 'M -15.4,-15.0 C -5,-18.0 5,-18.0 14.6,-15.2'
                        : 'M -12.4,-20.5 C -4.2,-23.0 4.2,-23.0 11.4,-20.4'
                    }
                    fill="none"
                    stroke="rgba(224,242,254,0.62)"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <path
                    d={
                      isMale
                        ? 'M -15.8,-11.6 C -5.5,-14.6 5.5,-14.6 15.0,-11.8'
                        : 'M -14.2,-14.8 C -5.2,-16.8 4.8,-16.6 13.0,-14.4'
                    }
                    fill="none"
                    stroke="rgba(45,212,191,0.58)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <path
                    d={
                      isMale
                        ? 'M -16.2,-7.6 C -5.8,-10.8 5.8,-10.8 15.4,-7.8'
                        : 'M -16.0,-7.4 C -5.8,-10.6 5.0,-10.5 14.0,-7.5'
                    }
                    fill="none"
                    stroke={pantsDeep}
                    strokeWidth="1.4"
                    opacity="0.72"
                    strokeLinecap="round"
                  />
                  <path
                    d={
                      isMale
                        ? 'M 10.2,-14.8 L 10.8,-8.0'
                        : 'M 8.6,-19.6 C 9.4,-15.5 10.2,-11.5 10.6,-7.8'
                    }
                    fill="none"
                    stroke="rgba(224,242,254,0.38)"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <path
                    d={
                      isMale
                        ? 'M -16.0,-15.6 L -16.8,-6.6'
                        : 'M -12.8,-21.2 C -14.4,-16.4 -15.8,-11.2 -17.0,-6.0'
                    }
                    fill="none"
                    stroke="rgba(186,230,253,0.46)"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  {/* Clean tailored trousers / jeans waistband topstitch & subtle belt loop */}
                  <path
                    d="M -14.4,-12.8 C -5.0,-14.8 5.0,-14.8 13.4,-12.8"
                    fill="none"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                  <rect
                    x="-1.6"
                    y="-14.4"
                    width="3.2"
                    height="7.6"
                    rx="0.8"
                    fill={pantsLit}
                    stroke={pantsOutline}
                    strokeWidth="0.65"
                  />
                </>
              )}
            </g>
          )}
        </g>

        {/* SCULPTED SLENDER NECK aligned seamlessly with torso tilt & thorax top (scaled proportionally with headScale) */}
        <g transform={`translate(${neckBase.x.toFixed(1)} ${neckBase.y.toFixed(1)}) rotate(${pose.torsoAngleDeg.toFixed(1)}) scale(${sideNeckScaleX.toFixed(4)} ${sideNeckScaleY.toFixed(4)})`}>
          {/* Seamless skin fill blends invisibly onto bare chest (sport top) or seats cleanly into shirt collar */}
          <path
            d={
              isMale
                ? 'M -6.8,1.2 C -6.0,-1.6 -5.8,-4.5 -5.8,-9.0 L -5.8,-24.0 L 5.6,-24.0 L 5.6,-9.0 C 5.8,-4.2 6.2,-1.4 7.0,1.2 C 2.8,2.4 -2.6,2.4 -6.8,1.2 Z'
                : isSportTop
                  ? 'M -7.4,3.8 C -5.8,1.0 -4.8,-3.0 -4.8,-9.2 L -4.8,-24.0 L 4.4,-24.0 L 4.4,-9.2 C 4.6,-2.6 5.8,1.0 7.4,3.6 C 2.6,4.6 -2.6,4.6 -7.4,3.8 Z'
                  : 'M -5.6,1.2 C -5.0,-1.4 -4.8,-4.6 -4.8,-9.2 L -4.8,-24.0 L 4.4,-24.0 L 4.4,-9.2 C 4.6,-4.4 5.0,-1.4 5.8,1.2 C 2.2,2.4 -2.2,2.4 -5.6,1.2 Z'
            }
            fill={`url(#${uid}-skinGrad)`}
          />
          {/* Open left (nape) & right (throat) contour strokes ONLY — NO hard stroke across chest/base! */}
          <path
            d={
              isMale
                ? 'M -6.8,1.6 C -5.9,-1.8 -5.8,-6.5 -5.8,-24.0 M 7.2,1.4 C 5.9,-1.8 5.6,-6.5 5.6,-24.0'
                : 'M -5.8,1.4 C -4.9,-2.0 -4.8,-6.5 -4.8,-24.0 M 6.2,1.2 C 4.7,-2.0 4.4,-6.5 4.4,-24.0'
            }
            fill="none"
            stroke={skinOutline}
            strokeWidth="1.0"
            strokeLinecap="round"
          />
          {/* Subtle submental shadow tucked cleanly beneath chin inside the slender neck */}
          <path
            d={
              isMale
                ? 'M -5.2,-23.0 C -1.8,-17.8 2.4,-15.6 5.2,-17.8 L 5.2,-23.5 Z'
                : 'M -4.2,-23.0 C -1.4,-18.2 1.8,-16.2 4.1,-18.2 L 4.1,-23.5 Z'
            }
            fill={skinDeep}
            opacity="0.30"
          />
          {/* Delicate sternocleidomastoid (SCM) diagonal contour running from behind ear to clavicle */}
          <path
            d={
              isMale
                ? 'M -3.2,-19.0 C -1.2,-12.5 1.0,-6.5 3.6,-1.0'
                : 'M -2.6,-19.0 C -1.0,-12.5 0.8,-6.8 3.0,-1.2'
            }
            fill="none"
            stroke={skinShade}
            strokeWidth="1.45"
            opacity="0.44"
            strokeLinecap="round"
          />
          {/* Soft anterior throat highlight */}
          <path
            d={
              isMale
                ? 'M 0.8,-15.5 Q 2.8,-8.8 4.2,-2.2'
                : 'M 0.6,-15.5 Q 2.2,-9.0 3.4,-2.4'
            }
            fill="none"
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1.0"
            strokeLinecap="round"
          />
          {/* Ribbed turtleneck high collar wrapping smoothly up the neck */}
          {isTurtleneck && (
            <g>
              <path
                d={
                  isMale
                    ? 'M -7.4,1.8 C -7.0,-3.5 -6.8,-8.5 -6.6,-13.2 C -2.2,-14.4 2.4,-14.4 6.6,-13.0 C 6.8,-8.2 7.0,-3.2 7.6,1.8 C 2.8,3.2 -2.8,3.2 -7.4,1.8 Z'
                    : 'M -6.4,1.8 C -6.0,-3.5 -5.8,-8.5 -5.6,-13.0 C -1.8,-14.2 2.0,-14.2 5.4,-12.8 C 5.6,-8.0 5.8,-3.2 6.4,1.8 C 2.2,3.0 -2.4,3.0 -6.4,1.8 Z'
                }
                fill={`url(#${uid}-shirtGrad)`}
                stroke={shirtOutline}
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
              <path
                d="M -3.0,-12.5 L -3.2,1.2 M 0.0,-13.0 L 0.0,1.6 M 2.8,-12.4 L 3.0,1.2"
                fill="none"
                stroke={shirtDeep}
                strokeWidth="0.7"
                opacity="0.48"
              />
            </g>
          )}
        </g>

        {/* Detailed Side-Profile Head facing RIGHT (+X), calibrated 1:1 with frontal Face.tsx */}
        <g transform={`translate(${headCenter.x.toFixed(1)} ${headCenter.y.toFixed(1)}) rotate(${headAngleDeg.toFixed(1)}) translate(0 18) scale(${sideHeadScaleX.toFixed(4)} ${sideHeadScaleY.toFixed(4)}) translate(0 -18)`}>
          {/* Back hair matched accurately in BOTH style and exact length to Face.tsx! */}
          {isPonytail && (
            <g transform={`rotate(${(hairBounceDeg * 1.38).toFixed(1)} -16 -6)`}>
              <ellipse cx="-21" cy="-6" rx="4.2" ry="6.2" fill="#14B8A6" stroke="#0F172A" strokeWidth="0.9" />
              <path
                d="M -22,-11 C -36,-13 -44,2 -41,22 C -39,30 -35,36 -30,39 C -28,29 -28,18 -25,10 C -22,3 -21,-1 -22,-11 Z"
                fill={`url(#${uid}-hairGrad)`}
                stroke={hairDark}
                strokeWidth="1.05"
              />
              <path
                d="M -27,-6 C -37,-4 -40,12 -36,28"
                fill="none"
                stroke="rgba(255,255,255,0.22)"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </g>
          )}
          {isBun && (
            <g transform={`rotate(${(hairBounceDeg * 0.56).toFixed(1)} -18 -14)`}>
              <ellipse cx="-21" cy="-16" rx="9.5" ry="9" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="1.05" />
              <path d="M -27,-21 Q -20,-24 -15,-18" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          )}
          {isHalfUp && (() => {
            const bY = activeHairLen.backY;
            const midY = (bY * 0.52).toFixed(1);
            return (
              <g transform={`rotate(${(hairBounceDeg * 1.12).toFixed(1)} -14 -8)`}>
                <ellipse cx="-20" cy="-11" rx="6.0" ry="5.2" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="1.0" />
                <ellipse cx="-16" cy="-10" rx="2.5" ry="3.8" fill={shirtLit} stroke={shirtOutline} strokeWidth="0.7" />
                <path
                  d={`M -20,-6 C -28,6 -29,${midY} -24,${(bY - 4).toFixed(1)} C -20,${(bY + 1).toFixed(1)} -13,${(bY + 1).toFixed(1)} -9,${(bY - 6).toFixed(1)} C -7,${midY} -8,14 -6,4 L -8,-6 Z`}
                  fill={`url(#${uid}-hairGrad)`}
                  stroke={hairDark}
                  strokeWidth="1.05"
                />
                <path
                  d={`M -18,4 C -23,16 -22,28 -17,${(bY - 8).toFixed(1)}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            );
          })()}
          {isBraids && (() => {
            const bY = activeHairLen.backY;
            return (
              <g transform={`rotate(${(hairBounceDeg * 1.15).toFixed(1)} -14 0)`}>
                <path
                  d={`M -18,-2 C -26,10 -27,24 -22,${(bY - 8).toFixed(1)} C -19,${(bY - 2).toFixed(1)} -16,${(bY + 1).toFixed(1)} -14,${(bY + 2).toFixed(1)} C -11,${(bY - 5).toFixed(1)} -11,28 -14,16 C -15,8 -12,4 -10,0 Z`}
                  fill={`url(#${uid}-hairGrad)`}
                  stroke={hairDark}
                  strokeWidth="1.05"
                />
                <path d="M -21,8 L -15,13 M -22,18 L -15,23 M -21,28 L -14,33 M -20,38 L -14,43" stroke={hairDark} strokeWidth="1.2" strokeLinecap="round" />
              </g>
            );
          })()}
          {isBob && (
            <g transform={`rotate(${(hairBounceDeg * 1.02).toFixed(1)} -12 -12)`}>
              {/* Sleek short French bob curving neatly around jaw & nape (matched 1:1 to Face.tsx bob y=248) */}
              <path
                d="M -20,-8 C -27,2 -27,17 -22,27 C -17,32 -10,31 -5,25 C -2,20 -2,11 -4,2 L -8,-10 Z"
                fill={`url(#${uid}-hairGrad)`}
                stroke={hairDark}
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              <path
                d="M -20,2 C -23,12 -22,22 -17,27"
                fill="none"
                stroke={hairDark}
                strokeWidth="2.0"
                opacity="0.38"
                strokeLinecap="round"
              />
              <path
                d="M -15,0 C -17,10 -16,20 -12,25"
                fill="none"
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </g>
          )}
          {isLongFlowing && (() => {
            const bY = activeHairLen.backY;
            const bw = activeHairLen.backWidth;
            const midY = (bY * 0.48).toFixed(1);
            const lowY = (bY * 0.78).toFixed(1);
            const pathD = isWavy
              ? `M -18,-10 C -${(bw + 1).toFixed(1)},2 -${(bw - 3).toFixed(1)},${(bY * 0.34).toFixed(1)} -${(bw + 2).toFixed(1)},${(bY * 0.62).toFixed(1)} C -${(bw - 2).toFixed(1)},${(bY * 0.84).toFixed(1)} -25,${(bY - 1).toFixed(1)} -17,${bY.toFixed(1)} C -10,${(bY - 1).toFixed(1)} -6,${lowY} -7,${midY} C -5,${(bY * 0.28).toFixed(1)} -8,14 -6,4 L -8,-8 Z`
              : `M -18,-10 C -${bw.toFixed(1)},2 -${(bw + 1.5).toFixed(1)},${midY} -${(bw - 1.5).toFixed(1)},${lowY} C -24,${(bY - 2).toFixed(1)} -21,${bY.toFixed(1)} -15,${bY.toFixed(1)} C -9,${(bY - 1).toFixed(1)} -6,${lowY} -5,${midY} C -4,${(bY * 0.26).toFixed(1)} -7,14 -6,4 L -8,-8 Z`;
            return (
              <g transform={`rotate(${(hairBounceDeg * 1.18).toFixed(1)} -12 -8)`}>
                {/* Shoulder-length & flowing hair calibrated millimeter-for-millimeter to Face.tsx */}
                <path
                  d={pathD}
                  fill={`url(#${uid}-hairGrad)`}
                  stroke={hairDark}
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
                <path
                  d={`M -20,2 C -24,${(bY * 0.36).toFixed(1)} -23,${(bY * 0.66).toFixed(1)} -18,${(bY - 5).toFixed(1)}`}
                  fill="none"
                  stroke={hairDark}
                  strokeWidth="2.1"
                  opacity="0.36"
                  strokeLinecap="round"
                />
                <path
                  d={`M -15,0 C -19,${(bY * 0.35).toFixed(1)} -18,${(bY * 0.64).toFixed(1)} -13,${(bY - 7).toFixed(1)}`}
                  fill="none"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </g>
            );
          })()}
          {isCurly && (
            <g transform={`rotate(${(hairBounceDeg * 0.95).toFixed(1)} -14 -8)`}>
              <circle cx="-21" cy="-6" r="10.2" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="0.9" />
              <circle cx="-23" cy="8" r="9.8" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="0.9" />
              <circle cx="-18" cy="21" r="9.4" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="0.9" />
              {!isMale && <circle cx="-16" cy="33" r="8.8" fill={`url(#${uid}-hairGrad)`} stroke={hairDark} strokeWidth="0.9" />}
            </g>
          )}

          {/* Editorial realistic side-profile face silhouette: graceful brow, sculpted curved nose bridge, soft lips & refined chin */}
          <path
            d={
              isMale
                ? 'M -20,-4 C -21,-22 -8,-30 6,-29 C 16,-28 20.6,-21 20.6,-13 C 20.6,-9.8 20.4,-7.0 21.6,-4.2 C 23.4,-1.2 25.8,1.2 27.2,3.4 C 27.9,4.6 27.2,6.0 25.2,6.3 C 23.4,6.5 22.2,6.4 21.6,6.6 C 21.4,8.2 22.0,9.6 22.8,10.8 C 23.2,11.6 22.2,12.6 21.2,13.0 C 22.0,14.2 21.6,15.8 20.2,16.5 C 20.4,19.6 19.0,23.2 15.2,24.2 C 11.0,24.8 4.4,22.8 -3.4,18.8 C -6.8,17.1 -9.0,15.2 -11.4,13.0 C -15.8,9.0 -19.2,4.2 -20,-4 Z'
                : 'M -19,-4 C -20,-21 -7.5,-29 6.2,-28 C 14.8,-27 19.6,-20.5 20.0,-12.6 C 20.1,-9.6 19.8,-7.2 20.6,-4.6 C 22.0,-1.8 24.4,0.8 25.8,3.2 C 26.5,4.4 25.8,5.7 23.8,6.0 C 22.4,6.2 21.4,6.1 20.8,6.3 C 20.6,7.8 21.2,9.2 22.2,10.4 C 22.7,11.1 21.8,12.1 20.5,12.5 C 21.4,13.6 21.1,15.3 19.6,16.1 C 19.2,17.2 19.6,18.8 18.8,20.6 C 17.8,22.8 15.6,23.9 13.0,23.8 C 8.8,23.6 2.8,21.4 -3.8,17.6 C -7.0,15.8 -9.2,14.0 -11.4,11.8 C -15.6,8.0 -18.3,3.8 -19,-4 Z'
            }
            fill={`url(#${uid}-headSkinGrad)`}
            stroke={softSkinStroke}
            strokeWidth={walkInMode ? '0.88' : '1.12'}
            strokeLinejoin="round"
          />

          {/* Soft cheek blush warmth & subtle cheekbone glow */}
          <ellipse cx="10.4" cy="7.2" rx="6.0" ry="4.1" fill={`url(#${uid}-cheekBlush)`} />
          <path
            d="M 9.2,1.6 C 12.2,2.2 14.8,3.8 16.0,6.2"
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Curved nose bridge specular highlight + soft nostril wing shadow */}
          <path
            d="M 20.8,-3.6 C 22.2,-1.2 24.0,1.0 25.4,3.0"
            fill="none"
            stroke="rgba(255,255,255,0.32)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <path
            d="M 20.4,5.6 Q 22.0,6.4 23.2,5.6"
            fill="none"
            stroke={skinDeep}
            strokeWidth="0.85"
            opacity="0.48"
            strokeLinecap="round"
          />

          {/* Soft anatomical jawline shading + delicate single mandibular contour (eliminates drawn-on triple line!) */}
          <path
            d={
              isMale
                ? 'M -5.8,8.6 C -5.4,12.4 -5.0,15.4 -3.2,17.6 C 2.0,20.6 9.2,22.4 15.2,22.0'
                : 'M -5.4,8.2 C -5.0,11.8 -4.6,14.6 -3.0,16.6 C 1.8,19.4 8.2,21.4 13.4,21.2'
            }
            fill="none"
            stroke={skinShade}
            strokeWidth="1.8"
            opacity="0.34"
            strokeLinecap="round"
          />
          <path
            d={
              isMale
                ? 'M -5.6,9.2 C -5.4,12.6 -5.0,15.6 -3.4,17.8 C 2.0,21.4 9.6,23.6 15.2,23.8'
                : 'M -5.2,9.0 C -5.0,12.2 -4.6,15.0 -3.2,17.0 C 1.6,20.2 8.2,22.4 13.4,22.8'
            }
            fill="none"
            stroke={softSkinStroke}
            strokeWidth="0.72"
            opacity="0.56"
            strokeLinecap="round"
          />

          {/* Optional male facial hair stubble / short trimmed beard contour */}
          {hasBeard && (
            <path
              d="M -4,8 C 0,16 6,21.5 14.8,22.8 C 19.2,22.6 20.8,19.0 20.6,15.8 L 16.2,14.8 C 12.2,16.8 5.2,15.8 0.2,9.2 Z"
              fill={rgbaHex(beardColor, 0.55)}
            />
          )}

          {/* Sculpted Profile Eye (natural almond proportion, iris, catchlight, sweeping lashes & live human blink) */}
          <g transform={`translate(13.8 -4.4) scale(1 ${(1 - (pose.blinkAmount ?? 0) * 0.88).toFixed(3)})`}>
            <path
              d="M -3.8,0.3 C -1.9,-1.6 2.1,-1.9 4.0,-0.2 C 2.1,1.4 -1.4,1.5 -3.8,0.3 Z"
              fill="#F8FAFC"
              stroke={skinDeep}
              strokeWidth="0.48"
            />
            <ellipse cx="1.7" cy="-0.1" rx="1.55" ry="1.8" fill={eyeIris} />
            <ellipse cx="2.05" cy="-0.1" rx="0.82" ry="0.95" fill="#0F172A" />
            <circle cx="2.4" cy="-0.75" r="0.5" fill="#FFFFFF" />
            {/* Crisp upper eyelid & sweeping feminine lashes */}
            <path
              d={
                isMale
                  ? 'M -4.2,0.2 C -2.1,-1.9 2.0,-2.1 4.4,-0.2'
                  : 'M -4.5,0.2 C -2.2,-2.1 2.1,-2.3 4.8,-0.2'
              }
              fill="none"
              stroke="#1E1B18"
              strokeWidth={isMale ? 1.3 : 1.55}
              strokeLinecap="round"
            />
            {!isMale && (
              <path
                d="M 4.0,-0.6 C 5.0,-1.0 5.8,-1.6 6.2,-2.2 M 2.9,-1.5 C 3.8,-2.1 4.4,-2.7 4.7,-3.3"
                fill="none"
                stroke="#1E1B18"
                strokeWidth="0.85"
                strokeLinecap="round"
              />
            )}
            {/* Subtle upper lid crease */}
            <path
              d="M -3.2,-2.1 Q 0.4,-3.4 3.5,-2.0"
              fill="none"
              stroke={skinDeep}
              strokeWidth="0.58"
              opacity="0.42"
              strokeLinecap="round"
            />
          </g>

          {/* Expressive sculpted eyebrow */}
          <path
            d={
              isMale
                ? 'M 8.4,-9.5 C 12.2,-11.2 16.6,-10.8 19.4,-9.3'
                : 'M 8.6,-10.0 C 12.2,-11.9 16.4,-11.3 19.3,-9.5'
            }
            fill="none"
            stroke={eyebrowColor}
            strokeWidth={isMale ? 2.0 : 1.4}
            strokeLinecap="round"
          />

          {/* Refined sculpted lips with subtle warm smile curve during walk-in */}
          <path
            d={`M 21.8,10.5 C 19.6,10.1 17.6,10.9 16.0,${(12.0 - mouthBreathOpen * 0.35 - (walkInMode ? 0.45 : 0)).toFixed(2)} C 17.8,${(12.6 - mouthBreathOpen * 0.25).toFixed(2)} 19.8,${(12.6 - mouthBreathOpen * 0.25).toFixed(2)} 21.2,${(12.3 - mouthBreathOpen * 0.3).toFixed(2)} Z`}
            fill={lipTone}
            opacity="0.84"
          />
          {mouthBreathOpen > 0.08 && (
            <ellipse
              cx="19.0"
              cy={(12.8 + mouthBreathOpen * 0.65).toFixed(2)}
              rx={(1.9 + mouthBreathOpen * 0.9).toFixed(2)}
              ry={(0.55 + mouthBreathOpen * 1.45).toFixed(2)}
              fill="#4A1A1E"
              opacity={(0.35 + mouthBreathOpen * 0.55).toFixed(2)}
            />
          )}
          <path
            d={`M 20.8,${(12.6 + mouthBreathOpen * 1.45).toFixed(2)} C 19.2,${(13.4 + mouthBreathOpen * 1.55).toFixed(2)} 17.6,${(13.3 + mouthBreathOpen * 1.25).toFixed(2)} 16.2,${(12.3 + mouthBreathOpen * 0.7 - (walkInMode ? 0.35 : 0)).toFixed(2)} C 17.6,${(14.6 + mouthBreathOpen * 1.35).toFixed(2)} 19.4,${(15.3 + mouthBreathOpen * 1.45).toFixed(2)} 20.6,${(14.5 + mouthBreathOpen * 1.3).toFixed(2)} Z`}
            fill={lipTone}
            opacity="0.78"
          />
          <path
            d={`M 15.6,${(12.0 + mouthBreathOpen * 0.2 - (walkInMode ? 0.55 : 0)).toFixed(2)} Q 18.6,${(12.8 + mouthBreathOpen * 0.9).toFixed(2)} 21.2,${(12.2 + mouthBreathOpen * 0.35).toFixed(2)}`}
            fill="none"
            stroke={lipLine}
            strokeWidth="0.88"
            strokeLinecap="round"
            opacity={(1 - mouthBreathOpen * 0.55).toFixed(2)}
          />

          {/* Detailed Hair Cap (matched closely to every gear hairStyle + dynamic cheek-framing sway!) */}
          <path
            d={
              isMaleBuzz
                ? 'M -19.5,-4 C -20.5,-22 -7,-30 6.5,-29 C 16,-28 20.5,-21 19.5,-13.5 C 14,-18 7,-19 0,-15 C -5,-12 -8,-6 -10,-2 C -14,-1 -17,0 -19.5,-4 Z'
                : isMaleSlick
                  ? 'M -20.5,-3 C -23,-26 -6,-35 9,-33 C 19,-32 24,-24 21,-13 C 16,-20 8,-21 1,-16 C -3,-13 -5,-6 -6,-1 C -9,-2 -10,-4 -12,-2 C -14,2 -14,7 -17,9 C -19,6 -20,1 -20.5,-3 Z'
                  : isMaleSpiky
                    ? 'M -20.5,-3 C -22,-22 -14,-28 -10,-33 L -4,-28 L 3,-35 L 9,-27 L 17,-31 C 21,-26 23,-20 21,-13 C 16,-19 8,-20 1,-16 C -3,-13 -5,-6 -6,-1 C -10,-1 -13,1 -16,7 C -19,4 -20,1 -20.5,-3 Z'
                    : isMale
                      ? 'M -20.5,-3 C -23,-24 -8,-33 7,-31 C 17,-30 23,-22 21,-13 C 16,-19 8,-20 1,-16 C -3,-13 -5,-6 -6,-1 C -9,-2 -10,-4 -12,-2 C -14,2 -14,7 -17,9 C -19,6 -20,1 -20.5,-3 Z'
                      : isLongFlowing || isBob || isHalfUp
                        ? 'M -20.5,-2 C -23,-23 -8,-32 7,-30 C 17,-29 22,-21 20,-13 C 15,-19 8,-20 2,-14 C -2,-9 -4,0 -2,14 C -3,18 -8,20 -13,18 C -17,14 -20,6 -20.5,-2 Z'
                        : 'M -20,-2 C -23,-23 -8,-32 7,-30 C 17,-29 22,-21 20,-13 C 15,-19 7,-20 0,-15 C -5,-10 -9,-2 -12,6 C -15,8 -17,7 -19,4 C -20,2 -20,0 -20,-2 Z'
            }
            fill={`url(#${uid}-hairGrad)`}
            stroke={hairDark}
            strokeWidth="1.0"
            strokeLinejoin="round"
          />
          {/* Subtle forward swaying cheek-framing lock aligned precisely to Face.tsx hairStyle front length */}
          {(isBob || isLongFlowing || isHalfUp) && (() => {
            const fY = activeHairLen.frontY;
            const midY = (fY * 0.45).toFixed(1);
            return (
              <g transform={`rotate(${(hairBounceDeg * 0.78).toFixed(1)} 8 -14)`}>
                <path
                  d={`M 10,-15 C 13,-7 11,${midY} 6,${(fY - 6).toFixed(1)} C 3,${(fY - 1).toFixed(1)} 0,${fY.toFixed(1)} -2.5,${(fY + 0.5).toFixed(1)} C -0.5,${(fY - 8).toFixed(1)} 1.5,${midY} 2.5,-1 C 3,-7 4.5,-12 10,-15 Z`}
                  fill={`url(#${uid}-hairGrad)`}
                  stroke={hairDark}
                  strokeWidth="0.7"
                  opacity="0.92"
                />
              </g>
            );
          })()}
          {/* Sculpted bangs / curtain bangs matching gear hairStyle */}
          {hasBangs && (
            <path
              d="M 6,-26 C 16,-24 23,-17 22,-7 C 19,-9 15,-10 11,-12 C 8,-15 6,-20 6,-26 Z"
              fill={`url(#${uid}-hairGrad)`}
              stroke={hairDark}
              strokeWidth="0.85"
            />
          )}
          {/* Silky hair sheen highlight arc */}
          <path
            d="M -11,-22 C -1,-27 10,-25 16,-19"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M -14,-16 C -6,-21 4,-20 10,-16"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Detailed Anatomical Ear oriented accurately for right-facing profile (helix rim BACK/-X, tragus FRONT/+X) */}
          <g transform={`translate(${isMale ? '-7.0' : '-6.6'} 1.2)`}>
            {/* Soft cast shadow behind ear separating ear cleanly from hair & neck */}
            <path
              d="M 1.4,-5.6 C -1.4,-7.8 -5.4,-5.8 -5.6,-0.6 C -5.8,4.0 -3.2,7.6 -0.2,7.8 C 2.0,7.9 3.0,6.2 2.4,4.2"
              fill={skinDeep}
              transform="translate(-1.0 0.9)"
              opacity="0.30"
            />
            {/* Outer ear shell: rounded posterior helix (LEFT/-X), fleshy lobe, straight anterior cheek edge */}
            <path
              d="M 1.8,-4.6 C 0.2,-7.0 -4.2,-6.8 -5.2,-2.4 C -6.0,1.2 -4.4,4.4 -2.8,6.2 C -1.6,7.6 0.6,7.8 1.6,6.2 C 2.2,5.2 2.2,3.4 2.4,2.0 C 2.8,1.2 2.8,0.2 2.0,-0.4 C 1.8,-1.6 2.0,-3.2 1.8,-4.6 Z"
              fill={`url(#${uid}-skinGrad)`}
              stroke={skinOutline}
              strokeWidth="1.0"
              strokeLinejoin="round"
            />
            {/* Outer helix rolled rim highlight */}
            <path
              d="M 0.2,-5.0 C -2.8,-5.4 -4.6,-3.2 -4.4,0.2 C -4.2,2.6 -3.2,4.4 -2.2,5.2"
              fill="none"
              stroke="rgba(255,255,255,0.34)"
              strokeWidth="1.05"
              strokeLinecap="round"
            />
            {/* Sculpted antihelix ridge & deep inner concha shadow bowl */}
            <path
              d="M 0.2,-3.4 C -2.2,-3.4 -3.2,-1.4 -2.8,1.2 C -2.5,3.0 -1.2,4.0 0.4,3.8"
              fill="none"
              stroke={skinDeep}
              strokeWidth="1.0"
              opacity="0.62"
              strokeLinecap="round"
            />
            <path
              d="M -1.8,-1.6 Q -2.2,0.4 -1.4,2.0"
              fill="none"
              stroke={skinShade}
              strokeWidth="0.9"
              opacity="0.52"
              strokeLinecap="round"
            />
            <ellipse cx="0.2" cy="1.2" rx="1.45" ry="2.0" fill={skinDeep} opacity="0.38" />
            {/* Anterior tragus bump & delicate earlobe crease */}
            <path
              d="M 1.4,-0.2 C 2.4,0.4 2.4,2.0 1.2,2.4"
              fill="none"
              stroke={skinOutline}
              strokeWidth="0.82"
              strokeLinecap="round"
            />
            <path
              d="M -1.0,4.6 Q 0.4,4.8 1.2,3.8"
              fill="none"
              stroke={skinDeep}
              strokeWidth="0.62"
              opacity="0.48"
              strokeLinecap="round"
            />
            {/* Clean earlobe attachment blending gently down into jaw ramus */}
            {!isMale && (
              <circle cx="-0.2" cy="5.8" r="1.4" fill="#FDE68A" stroke="#92400E" strokeWidth="0.52" />
            )}
          </g>
        </g>

        {/* NEAR LEG (seamless ONE-PIECE anatomical silhouette from hip -> knee -> ankle — ZERO knee/hip capsule rings!) */}
        <g>
          <path
            d={nearLegUni.fillPath}
            fill={
              hasBareLegs || isShortsBottom
                ? `url(#${uid}-skinGrad)`
                : hasTightsLegs
                  ? `url(#${uid}-tightsGrad)`
                  : `url(#${uid}-pantsGrad)`
            }
          />
          {renderShortsOverlay(pose.hip, nearLegIK.joint, false)}
          <path
            d={nearLegUni.outlinePath}
            fill="none"
            stroke={hasBareLegs || isShortsBottom ? softSkinStroke : hasTightsLegs ? '#09090B' : softPantsStroke}
            strokeWidth={limbStrokeW.toFixed(2)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {isAthleticOutfit && !hasBareLegs && (
            <path
              d={nearLegUni.outlinePath}
              fill="none"
              stroke="rgba(186,230,253,0.28)"
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
          )}
          <path
            d={nearLegUni.highlightPath}
            fill="none"
            stroke={
              isAthleticOutfit && !hasBareLegs
                ? 'rgba(224,242,254,0.38)'
                : hasBareLegs || isShortsBottom
                  ? 'rgba(255,255,255,0.26)'
                  : 'rgba(255,255,255,0.14)'
            }
            strokeWidth={isAthleticOutfit ? '2.1' : '1.6'}
            strokeLinecap="round"
          />
          <path
            d={nearLegUni.shadowPath}
            fill="none"
            stroke={isAthleticOutfit && !hasBareLegs ? 'rgba(153,246,228,0.24)' : hasBareLegs || isShortsBottom ? skinShade : pantsDeep}
            strokeWidth="1.6"
            opacity={isAthleticOutfit ? '0.9' : '0.28'}
            strokeLinecap="round"
          />
          {/* Subtle bend-reactive popliteal crease behind the knee */}
          <path
            d={nearLegUni.kneeCreasePath}
            fill="none"
            stroke={hasBareLegs || isShortsBottom ? skinDeep : pantsDeep}
            strokeWidth="1.25"
            opacity={(0.10 + nearLegUni.kneeBend * 0.36).toFixed(2)}
            strokeLinecap="round"
          />
          {!walkInMode && (
            <circle
              cx={nearLegIK.joint.x}
              cy={nearLegIK.joint.y}
              r="2.4"
              fill="rgba(45,212,191,0.72)"
              stroke="rgba(15,23,42,0.55)"
              strokeWidth="0.8"
            />
          )}
          {renderShoe(nearLegIK.end, pose.nearHeelLift, false)}
        </g>

        {/* SEAMLESS WAIST-TO-HIP / GLUTE CONTOUR BLEND OVER NEAR LEG SOCKET (eliminates any upper-thigh/pelvis notch) */}
        {!isDress && !isOuterwear && (() => {
          const hipTopY = isSportTop ? -15.5 : -7.6;
          const hipTopBackX = isMale ? (isSportTop ? -15.4 : -16.6) : isSportTop ? -13.8 : -15.0;
          const hipTopFrontX = isMale ? (isSportTop ? 15.0 : 15.8) : isSportTop ? 14.2 : 14.6;
          return (
            <g transform={`translate(${pose.hip.x.toFixed(1)} ${pose.hip.y.toFixed(1)}) rotate(${pose.torsoAngleDeg.toFixed(1)})`}>
              {/* Continuous posterior glute & lateral hip drape flowing smoothly into the near thigh */}
              <path
                d={
                  isMale
                    ? `M ${hipTopBackX},${hipTopY} C -19.8,-6 -21.4,0 -20.8,7.4 C -19.8,14.5 -16.8,19.4 -12.5,22.0 L 14.5,14.8 C 17.6,8.5 18.4,0.8 17.4,-5.2 C 16.8,${(hipTopY + 1.5).toFixed(1)} 16.2,${hipTopY} ${hipTopFrontX},${hipTopY} C 5.0,${(hipTopY + 2.8).toFixed(1)} -5.0,${(hipTopY + 2.8).toFixed(1)} ${hipTopBackX},${hipTopY} Z`
                    : `M ${hipTopBackX},${hipTopY} C ${(-18.6 - gluteExtra * 0.45).toFixed(1)},${(hipTopY + 3.4).toFixed(1)} ${glutePeakX},2.4 ${glutePeakX},2.4 C ${glutePeakX},10.5 ${gluteLowX},17.4 ${gluteTuckX},21.6 L 14.4,14.6 C 17.2,8.8 17.8,1.5 16.8,-4.5 C 16.2,${(hipTopY + 1.8).toFixed(1)} 15.4,${hipTopY} ${hipTopFrontX},${hipTopY} C 4.8,${(hipTopY + 3.0).toFixed(1)} -4.8,${(hipTopY + 3.0).toFixed(1)} ${hipTopBackX},${hipTopY} Z`
                }
                fill={`url(#${uid}-pantsGrad)`}
              />
              <path
                d={
                  isMale
                    ? `M ${hipTopBackX},${hipTopY} C -19.8,-6 -21.4,0 -20.8,7.4 C -19.8,14.5 -16.8,19.4 -12.8,21.8 M ${hipTopFrontX},${hipTopY} C 16.6,${(hipTopY + 2.0).toFixed(1)} 17.6,-3.0 17.8,2.0 C 18.0,7.5 16.8,11.8 14.8,14.4`
                    : `M ${hipTopBackX},${hipTopY} C ${(-18.6 - gluteExtra * 0.45).toFixed(1)},${(hipTopY + 3.4).toFixed(1)} ${glutePeakX},2.4 ${glutePeakX},2.4 C ${glutePeakX},10.5 ${gluteLowX},17.4 ${gluteTuckX},21.6 M ${hipTopFrontX},${hipTopY} C 16.0,${(hipTopY + 2.2).toFixed(1)} 17.2,-2.2 17.3,2.4 C 17.4,7.4 16.2,11.6 14.6,14.2`
                }
                fill="none"
                stroke={softPantsStroke}
                strokeWidth={limbStrokeW.toFixed(2)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Delicate sub-gluteal shadow tuck transitioning smoothly into posterior thigh */}
              <path
                d={
                  isMale
                    ? 'M -18.8,14.5 C -15.2,18.2 -10.5,19.8 -5.5,19.4'
                    : `M ${(-20.8 - gluteExtra * 0.6).toFixed(1)},15.8 C ${(-16.8 - gluteExtra * 0.35).toFixed(1)},19.8 -11.2,21.2 -5.8,20.2`
                }
                fill="none"
                stroke={pantsDeep}
                strokeWidth="1.35"
                opacity="0.34"
                strokeLinecap="round"
              />
              {/* Subtle sculpted waistband / hem-under shadow */}
              <path
                d={`M ${hipTopBackX},${(hipTopY + 0.8).toFixed(1)} C -4.5,${(hipTopY + 3.4).toFixed(1)} 4.8,${(hipTopY + 3.4).toFixed(1)} ${hipTopFrontX},${(hipTopY + 0.8).toFixed(1)}`}
                fill="none"
                stroke={pantsDeep}
                strokeWidth={isSportTop ? '1.5' : '1.25'}
                opacity={isSportTop ? '0.42' : '0.28'}
                strokeLinecap="round"
              />
            </g>
          );
        })()}

        {/* TAILORED OUTERWEAR HEM / FLOWING DRESS SKIRT OVERLAY (seamless continuous waist -> hip drape, ZERO waist seam!) */}
        {(isOuterwear || isDress) && (() => {
          const frontLegLead = Math.max(nearLegIK.joint.x, farLegIK.joint.x) - pose.hip.x;
          const backLegTrail = Math.min(nearLegIK.joint.x, farLegIK.joint.x) - pose.hip.x;
          const skirtFwd = clamp(frontLegLead * 0.56 + 18, 16, 36);
          const skirtBack = clamp(backLegTrail * 0.52 - 18, -38, -17);
          const skirtLen = isGothDress ? 72 : isFloralDress ? 62 : 52;
          return (
            <g transform={`translate(${pose.hip.x.toFixed(1)} ${pose.hip.y.toFixed(1)}) rotate(${pose.torsoAngleDeg.toFixed(1)})`}>
              {isOuterwear ? (
                <>
                  {/* Seamless blazer / jacket lower drape following Sofia's natural sculpted hip curve */}
                  <path
                    d={
                      isMale
                        ? 'M -15.8,-22 C -19.8,-8 -22.2,7 -21.4,17.2 C -10.0,21.8 6.0,21.8 18.8,16.5 C 20.4,8 19.2,-6 15.2,-22 Z'
                        : `M -13.8,-22 C -17.4,-11 ${(-22.6 - gluteExtra * 0.45).toFixed(1)},3.5 ${(-22.2 - gluteExtra * 0.42).toFixed(1)},17.6 C -11.5,22.0 5.0,21.2 17.0,15.4 C 18.6,7.0 17.2,-6.5 13.6,-22 Z`
                    }
                    fill={`url(#${uid}-shirtGrad)`}
                  />
                  {/* Open outer back + bottom hem + front cutaway contour ONLY (no line across waist!) */}
                  <path
                    d={
                      isMale
                        ? 'M -16.8,-18 C -20.2,-6 -22.2,7 -21.4,17.2 C -10.0,21.8 6.0,21.8 18.8,16.5 C 20.4,8 19.4,-4 16.0,-18'
                        : `M -14.6,-18 C -18.2,-9 ${(-22.6 - gluteExtra * 0.45).toFixed(1)},3.5 ${(-22.2 - gluteExtra * 0.42).toFixed(1)},17.6 C -11.5,22.0 5.0,21.2 17.0,15.4 C 18.6,7.0 17.4,-5.0 14.2,-18`
                    }
                    fill="none"
                    stroke={softShirtStroke}
                    strokeWidth={limbStrokeW.toFixed(2)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Soft posterior drape shading */}
                  <path
                    d={`M -14.5,-16 C -18.6,-6 ${(-21.6 - gluteExtra * 0.4).toFixed(1)},6.5 ${(-21.0 - gluteExtra * 0.38).toFixed(1)},17.2 C -15.0,19.4 -9.5,20.2 -5.0,20.2 C -7.0,9.0 -7.5,-4.0 -7.0,-15.5 Z`}
                    fill={shirtDeep}
                    opacity="0.30"
                  />
                  {/* Clean front blazer cutaway edge */}
                  {isBlazer && (
                    <path
                      d="M 13.6,-17 C 15.8,-5 16.4,6 15.0,15.2"
                      fill="none"
                      stroke={shirtLit}
                      strokeWidth="1.25"
                      opacity="0.58"
                      strokeLinecap="round"
                    />
                  )}
                  {/* Tailored hip pocket welt / flap */}
                  <path
                    d="M -4.2,1.5 L 10.2,3.1 L 9.5,7.3 L -4.9,5.6 Z"
                    fill={shirtShade}
                    stroke={softShirtStroke}
                    strokeWidth="0.82"
                    strokeLinejoin="round"
                  />
                  <line
                    x1="-3.9"
                    y1="2.2"
                    x2="9.7"
                    y2="3.7"
                    stroke="rgba(255,255,255,0.18)"
                    strokeWidth="0.8"
                    strokeLinecap="round"
                  />
                  {/* Subtle cast shadow beneath jacket bottom hem onto trousers */}
                  <path
                    d="M -20.6,18.0 C -10.5,22.0 5.2,21.4 16.4,16.1"
                    fill="none"
                    stroke="#020617"
                    strokeWidth="1.8"
                    opacity="0.20"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  {/* Flowing A-line dress skirt swaying naturally with Sofia's stride */}
                  <path
                    d={`M -13.2,-19 C -18.5,2 ${skirtBack.toFixed(1)},${(skirtLen * 0.68).toFixed(1)} ${(skirtBack - 2).toFixed(1)},${skirtLen} C -8,${(skirtLen + 5).toFixed(1)} 10,${(skirtLen + 5).toFixed(1)} ${(skirtFwd + 2).toFixed(1)},${(skirtLen - 2).toFixed(1)} C ${skirtFwd.toFixed(1)},${(skirtLen * 0.62).toFixed(1)} 16.5,2 12.6,-19 C 4.5,-16.5 -4.5,-16.5 -13.2,-19 Z`}
                    fill={`url(#${uid}-shirtGrad)`}
                    stroke={softShirtStroke}
                    strokeWidth={limbStrokeW.toFixed(2)}
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -13.4,-18.2 C -4.5,-15.8 4.5,-15.8 12.8,-18.2"
                    fill="none"
                    stroke={isPunkDress ? '#18181B' : shirtDeep}
                    strokeWidth={isPunkDress ? '3.2' : '1.8'}
                    strokeLinecap="round"
                  />
                  <path
                    d={`M -6,-14 C -10,12 ${(skirtBack * 0.45).toFixed(1)},${(skirtLen * 0.65).toFixed(1)} ${(skirtBack * 0.48).toFixed(1)},${(skirtLen + 1).toFixed(1)} M 3,-14 C 5,12 ${(skirtFwd * 0.35).toFixed(1)},${(skirtLen * 0.65).toFixed(1)} ${(skirtFwd * 0.42).toFixed(1)},${(skirtLen + 1).toFixed(1)}`}
                    fill="none"
                    stroke={shirtDeep}
                    strokeWidth="1.4"
                    opacity="0.32"
                    strokeLinecap="round"
                  />
                  {isFloralDress && (
                    <g opacity="0.72">
                      <circle cx="-6" cy="14" r="2.2" fill={shirtSec} />
                      <circle cx="8" cy="24" r="2.0" fill={shirtSec} />
                      <circle cx="-11" cy="36" r="2.3" fill={shirtSec} />
                      <circle cx="4" cy="44" r="2.1" fill={shirtSec} />
                    </g>
                  )}
                  {isGothDress && (
                    <path
                      d={`M ${(skirtBack - 1).toFixed(1)},${(skirtLen - 3).toFixed(1)} C -8,${(skirtLen + 2).toFixed(1)} 10,${(skirtLen + 2).toFixed(1)} ${(skirtFwd + 1).toFixed(1)},${(skirtLen - 5).toFixed(1)}`}
                      fill="none"
                      stroke="rgba(255,255,255,0.24)"
                      strokeWidth="1.8"
                      strokeDasharray="3 3"
                    />
                  )}
                </>
              )}
            </g>
          );
        })()}

        {/* NEAR ARM (seamless ONE-PIECE silhouette from shoulder -> elbow -> wrist/cuff — ZERO elbow/shoulder doll seams!) */}
        <g>
          <path d={nearArmUni.fillPath} fill={`url(#${uid}-skinGrad)`} />
          {!isLongSleeve && (
            <>
              <path
                d={nearArmUni.outlinePath}
                fill="none"
                stroke={softSkinStroke}
                strokeWidth={limbStrokeW.toFixed(2)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d={nearArmUni.highlightPath}
                fill="none"
                stroke="rgba(255,255,255,0.26)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d={nearArmUni.elbowCreasePath}
                fill="none"
                stroke={skinDeep}
                strokeWidth="1.05"
                opacity={(0.12 + nearArmUni.elbowBend * 0.34).toFixed(2)}
                strokeLinecap="round"
              />
              {renderShortSleeveCap(nearSh, nearArmIK.joint, false)}
            </>
          )}
          {/* Seamless ONE-PIECE full sleeve & tailored wrist cuff for long-sleeve garments */}
          {renderUnifiedLongSleeve(nearSh, nearArmIK.joint, nearArmIK.end, false)}
          {usesDumbbells
            ? renderDumbbell(nearArmIK.end, nearArmIK.joint, false)
            : renderHand(
                nearArmIK.end,
                nearArmIK.joint,
                false,
                Boolean(pose.fistMode),
                pose.nearWristLagDeg ?? 0,
                pose.nearFingerWave ?? 0
              )}
        </g>

        {/* Close floor-aligned athlete scaling group */}
        </g>
      </svg>
      {/* Subtle floating phase label overlay so SVG floor line aligns identically with Face.tsx */}
      {!compact && !walkInMode && (
        <div className="absolute top-1.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded bg-slate-950/76 border border-teal-500/40 text-[10px] font-bold uppercase tracking-wider text-teal-200 whitespace-nowrap pointer-events-none">
          {sportsPhase === 'awaiting-level'
            ? 'Posição Inicial · Escolha seu Nível'
            : `${setNumber && totalSets ? `Série ${setNumber}/${totalSets} · ` : ''}${
                sportsPhase === 'prep'
                  ? 'Explicando · Posição Inicial'
                  : sportsPhase === 'rest' || stCfg.activeExercise === 'rest'
                    ? 'Descanso Ativo'
                    : `${repNumber && targetReps ? `Rep ${repNumber}/${targetReps} · ` : ''}${pose.phaseLabel}`
              }${weightLabel ? ` · ${weightLabel}` : ''}`}
        </div>
      )}
    </div>
  );
};

export default React.memo(SportsSideView);
