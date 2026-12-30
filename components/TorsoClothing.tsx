import React from 'react';
import {
  BodyPose,
  BodyType,
  BottomStyle,
  ClothingAccessory,
  ClothingPattern,
  ClothingStyle,
  CompanyLogoPlacement,
  FootwearStyle,
  LightDirection,
  SkinTexture,
} from '../types';
import { HandsRenderState } from './HandGestures';
import {
  LowerBodyLegs,
  LegPoseState,
  DEFAULT_LEG_POSE_STATE,
  resolveBottomStyle,
} from './LowerBodyLegs';
import { adjustColor, mixHex } from '../utils/colorUtils';

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (v: number) => v.toFixed(1);

export type SleeveCoverage = 'sleeveless' | 'short' | 'off-shoulder' | 'long';

export function getSleeveCoverage(style: ClothingStyle): SleeveCoverage {
  switch (style) {
    case 'tank-top':
    case 'sport-top':
    case 'sweetheart-top':
    case 'floral-dress':
    case 'punk-newwave-dress':
      return 'sleeveless';
    case 'tshirt':
    case 'sport-tee':
    case 'vneck':
    case 'plunge-blouse':
    case 'polo':
      return 'short';
    case 'off-shoulder':
      return 'off-shoulder';
    case 'dress-shirt':
    case 'dark-goth-dress':
    case 'blazer':
    case 'suit-tie':
    case 'hoodie':
    case 'turtleneck':
    case 'jacket':
    case 'track-jacket':
    case 'cardigan':
    default:
      return 'long';
  }
}

/**
 * Applies the exact SVG torso group transform (pivot 150, 385) to map torso-local coordinates into world SVG space.
 * Guarantees pixel-locked elbow continuity between TorsoClothing (upper arm) and HandGestures (forearm).
 */
export function transformTorsoPoint(
  x: number,
  y: number,
  shiftX = 0,
  shiftY = 0,
  breathScale = 1,
  tiltDeg = 0
): { x: number; y: number } {
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = x - 150;
  const dy = y - 385;
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  const sx = breathScale;
  const sy = 1 + (breathScale - 1) * 0.55;
  return {
    x: rx * sx + 150 + shiftX,
    y: ry * sy + 385 + shiftY,
  };
}

/**
 * Exact inverse of transformTorsoPoint: maps world SVG coordinates (e.g. gesturing wrist) into torso-local space.
 */
export function inverseTransformTorsoPoint(
  wx: number,
  wy: number,
  shiftX = 0,
  shiftY = 0,
  breathScale = 1,
  tiltDeg = 0
): { x: number; y: number } {
  const sx = Math.abs(breathScale) > 0.001 ? breathScale : 1;
  const sy = 1 + (sx - 1) * 0.55;
  const rx = (wx - 150 - shiftX) / sx;
  const ry = (wy - 385 - shiftY) / sy;
  const rad = (tiltDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = rx * cos + ry * sin;
  const dy = -rx * sin + ry * cos;
  return {
    x: dx + 150,
    y: dy + 385,
  };
}

export interface BreathChannels {
  /** Upper lung / ribcage expansion (-1..+1) */
  lung: number;
  /** Bust / pectoral subtle elastic rise & volume (-1..+1) */
  bust: number;
  /** Belly / diaphragm speech-synced breath & phonation support (-1..+1) */
  belly: number;
}

export const DEFAULT_BREATH_CHANNELS: BreathChannels = {
  lung: 0,
  bust: 0,
  belly: 0,
};

export interface RestPoseBlend {
  leftHip: number;
  rightHip: number;
  leftThigh: number;
  rightThigh: number;
  leftPocket: number;
  rightPocket: number;
  clasped: number;
  crossed: number;
  hipShift: number;
  shPoseDyL: number;
  shPoseDyR: number;
}

export const DEFAULT_REST_POSE_BLEND: RestPoseBlend = {
  leftHip: 0,
  rightHip: 0,
  leftThigh: 0,
  rightThigh: 0,
  leftPocket: 0,
  rightPocket: 0,
  clasped: 0,
  crossed: 0,
  hipShift: 0,
  shPoseDyL: 0,
  shPoseDyR: 0,
};

export function getRestPoseTargetBlend(pose: BodyPose = 'relaxed'): RestPoseBlend {
  switch (pose) {
    case 'hand-on-hip':
      return {
        leftHip: 0,
        rightHip: 1,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: -3.2,
        shPoseDyL: 1.8,
        shPoseDyR: -2.2,
      };
    case 'hand-on-hip-left':
      return {
        leftHip: 1,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 3.2,
        shPoseDyL: -2.2,
        shPoseDyR: 1.8,
      };
    case 'both-hands-hips':
      return {
        leftHip: 1,
        rightHip: 1,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 0,
        shPoseDyL: -0.8,
        shPoseDyR: -0.8,
      };
    case 'hands-on-thighs':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 1,
        rightThigh: 1,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 0,
        shPoseDyL: 1.1,
        shPoseDyR: 1.1,
      };
    case 'hand-on-thigh-right':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 1,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: -2.4,
        shPoseDyL: 1.2,
        shPoseDyR: -0.7,
      };
    case 'hand-on-thigh-left':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 1,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 2.4,
        shPoseDyL: -0.7,
        shPoseDyR: 1.2,
      };
    case 'hip-and-thigh':
      return {
        leftHip: 0,
        rightHip: 1,
        leftThigh: 1,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: -3.6,
        shPoseDyL: 2.0,
        shPoseDyR: -2.2,
      };
    case 'hands-in-pockets':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 1,
        rightPocket: 1,
        clasped: 0,
        crossed: 0,
        hipShift: 0,
        shPoseDyL: 1.4,
        shPoseDyR: 1.4,
      };
    case 'hand-in-pocket-right':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 1,
        clasped: 0,
        crossed: 0,
        hipShift: -2.8,
        shPoseDyL: 1.5,
        shPoseDyR: -0.9,
      };
    case 'hand-in-pocket-left':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 1,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 2.8,
        shPoseDyL: -0.9,
        shPoseDyR: 1.5,
      };
    case 'hands-clasped':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 1,
        crossed: 0,
        hipShift: 1.6,
        shPoseDyL: 0.9,
        shPoseDyR: 0.9,
      };
    case 'contrapposto':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 0,
        hipShift: 4.5,
        shPoseDyL: -3.0,
        shPoseDyR: 3.0,
      };
    case 'crossed-arms':
      return {
        leftHip: 0,
        rightHip: 0,
        leftThigh: 0,
        rightThigh: 0,
        leftPocket: 0,
        rightPocket: 0,
        clasped: 0,
        crossed: 1,
        hipShift: -1.4,
        shPoseDyL: 0.6,
        shPoseDyR: -0.6,
      };
    case 'three-quarter-left':
    case 'three-quarter-right':
    case 'relaxed':
    default:
      return DEFAULT_REST_POSE_BLEND;
  }
}

export function getPoseBaseYaw(pose: BodyPose = 'relaxed'): number {
  switch (pose) {
    case 'three-quarter-left':
      return -19;
    case 'three-quarter-right':
      return 19;
    case 'contrapposto':
      return -10;
    case 'hand-on-hip':
      return -11;
    case 'hand-on-hip-left':
      return 11;
    case 'both-hands-hips':
      return 0;
    case 'hands-on-thighs':
      return 0;
    case 'hand-on-thigh-right':
      return -7;
    case 'hand-on-thigh-left':
      return 7;
    case 'hip-and-thigh':
      return -11;
    case 'hands-in-pockets':
      return 0;
    case 'hand-in-pocket-right':
      return -9;
    case 'hand-in-pocket-left':
      return 9;
    case 'hands-clasped':
      return 5;
    case 'crossed-arms':
      return 9;
    case 'relaxed':
    default:
      return 0;
  }
}

export function getPoseBaseTilt(pose: BodyPose = 'relaxed'): number {
  switch (pose) {
    case 'three-quarter-left':
      return -1.4;
    case 'three-quarter-right':
      return 1.4;
    case 'contrapposto':
      return 2.4;
    case 'hand-on-hip':
      return -1.8;
    case 'hand-on-hip-left':
      return 1.8;
    case 'both-hands-hips':
      return 0;
    case 'hands-on-thighs':
      return 0.4;
    case 'hand-on-thigh-right':
      return -1.1;
    case 'hand-on-thigh-left':
      return 1.1;
    case 'hip-and-thigh':
      return -1.9;
    case 'hands-in-pockets':
      return 0.3;
    case 'hand-in-pocket-right':
      return -1.2;
    case 'hand-in-pocket-left':
      return 1.2;
    case 'hands-clasped':
      return 0.7;
    case 'crossed-arms':
      return 0.9;
    case 'relaxed':
    default:
      return 0;
  }
}

export interface BodyMetrics {
  neckTopHalfW: number;
  neckBaseHalfW: number;
  shoulderHalfW: number;
  shoulderDropY: number;
  scapulaLift: number;
  deltoidCapR: number;
  armpitHalfW: number;
  armpitY: number;
  bustHalfW: number;
  bustApexY: number;
  underBustHalfW: number;
  underBustY: number;
  waistHalfW: number;
  waistY: number;
  hipHalfW: number;
  bustRadiusX: number;
  bustRadiusY: number;
  bustSpacingX: number;
  bustVolume: number;
  bustSeparationFactor: number;
  armUpperR0: number;
  armUpperR1: number;
  armLowerR0: number;
  armLowerR1: number;
  armAnchorXOffset: number;
  armAnchorY: number;
  restWristXOffset: number;
  restElbowOut: number;
  beltTopY: number;
}

/**
 * Computes cohesive anatomical torso, shoulders, scapula, bust (including separation),
 * waist, hip, and arm proportions for both male and female body types.
 */
export function getBodyMetrics(
  isMale: boolean,
  bodyType?: BodyType,
  bustSize?: number,
  bustSeparation?: number,
  shoulderWidth?: number,
  armMuscularity?: number,
  trapeziusSize?: number
): BodyMetrics {
  const effectiveType: BodyType = bodyType ?? (isMale ? 'balanced' : 'sculptural');
  const bustAdjust = clamp(bustSize ?? (isMale ? 0 : 0.35), -0.5, 1.0);
  const sepAdjust = clamp(bustSeparation ?? (isMale ? 0.2 : 0.25), -0.3, 1.0);
  const shAdjust = clamp(shoulderWidth ?? 0, -0.4, 1.0);
  const armBoost = clamp(armMuscularity ?? 0, 0, 1.4);
  const trapBoost = clamp(trapeziusSize ?? 0, 0, 1.4);

  if (isMale) {
    const presets: Record<
      BodyType,
      Omit<
        BodyMetrics,
        | 'bustRadiusX'
        | 'bustRadiusY'
        | 'bustSpacingX'
        | 'bustSeparationFactor'
        | 'armAnchorXOffset'
        | 'armAnchorY'
        | 'restWristXOffset'
        | 'restElbowOut'
        | 'beltTopY'
      >
    > = {
      sculptural: {
        neckTopHalfW: 20,
        neckBaseHalfW: 29,
        shoulderHalfW: 102,
        shoulderDropY: 326,
        scapulaLift: 6.5,
        deltoidCapR: 22,
        armpitHalfW: 75,
        armpitY: 382,
        bustHalfW: 76,
        bustApexY: 382,
        underBustHalfW: 67,
        underBustY: 422,
        waistHalfW: 56,
        waistY: 486,
        hipHalfW: 61,
        bustVolume: 0.94,
        armUpperR0: 20.6,
        armUpperR1: 16.5,
        armLowerR0: 15.6,
        armLowerR1: 11.8,
      },
      athletic: {
        neckTopHalfW: 20,
        neckBaseHalfW: 28.5,
        shoulderHalfW: 97,
        shoulderDropY: 327,
        scapulaLift: 5.5,
        deltoidCapR: 20.5,
        armpitHalfW: 72,
        armpitY: 382,
        bustHalfW: 73,
        bustApexY: 382,
        underBustHalfW: 66,
        underBustY: 424,
        waistHalfW: 59,
        waistY: 488,
        hipHalfW: 63,
        bustVolume: 0.85,
        armUpperR0: 19.8,
        armUpperR1: 15.8,
        armLowerR0: 15.0,
        armLowerR1: 11.5,
      },
      muscular: {
        neckTopHalfW: 22.8,
        neckBaseHalfW: 34.5,
        shoulderHalfW: 111,
        shoulderDropY: 322,
        scapulaLift: 12.2,
        deltoidCapR: 26.8,
        armpitHalfW: 82,
        armpitY: 384,
        bustHalfW: 84,
        bustApexY: 383,
        underBustHalfW: 74,
        underBustY: 424,
        waistHalfW: 59,
        waistY: 486,
        hipHalfW: 64,
        bustVolume: 1.24,
        armUpperR0: 25.0,
        armUpperR1: 20.0,
        armLowerR0: 19.2,
        armLowerR1: 13.8,
      },
      balanced: {
        neckTopHalfW: 19.5,
        neckBaseHalfW: 27.5,
        shoulderHalfW: 92,
        shoulderDropY: 329,
        scapulaLift: 4.5,
        deltoidCapR: 19,
        armpitHalfW: 70,
        armpitY: 384,
        bustHalfW: 70,
        bustApexY: 384,
        underBustHalfW: 66,
        underBustY: 426,
        waistHalfW: 64,
        waistY: 492,
        hipHalfW: 66,
        bustVolume: 0.65,
        armUpperR0: 18.6,
        armUpperR1: 14.8,
        armLowerR0: 14.0,
        armLowerR1: 10.8,
      },
      slim: {
        neckTopHalfW: 17.5,
        neckBaseHalfW: 24.5,
        shoulderHalfW: 82,
        shoulderDropY: 330,
        scapulaLift: 3.5,
        deltoidCapR: 16.5,
        armpitHalfW: 61,
        armpitY: 382,
        bustHalfW: 61,
        bustApexY: 384,
        underBustHalfW: 57,
        underBustY: 426,
        waistHalfW: 54,
        waistY: 490,
        hipHalfW: 57,
        bustVolume: 0.46,
        armUpperR0: 15.8,
        armUpperR1: 12.6,
        armLowerR0: 12.0,
        armLowerR1: 9.5,
      },
      curvy: {
        neckTopHalfW: 21,
        neckBaseHalfW: 30,
        shoulderHalfW: 94,
        shoulderDropY: 331,
        scapulaLift: 4.8,
        deltoidCapR: 20,
        armpitHalfW: 74,
        armpitY: 386,
        bustHalfW: 76,
        bustApexY: 388,
        underBustHalfW: 74,
        underBustY: 430,
        waistHalfW: 74,
        waistY: 492,
        hipHalfW: 76,
        bustVolume: 0.78,
        armUpperR0: 20.4,
        armUpperR1: 16.5,
        armLowerR0: 15.6,
        armLowerR1: 11.8,
      },
      broad: {
        neckTopHalfW: 22,
        neckBaseHalfW: 31.5,
        shoulderHalfW: 105,
        shoulderDropY: 326,
        scapulaLift: 7.2,
        deltoidCapR: 22.8,
        armpitHalfW: 81,
        armpitY: 384,
        bustHalfW: 82,
        bustApexY: 384,
        underBustHalfW: 77,
        underBustY: 426,
        waistHalfW: 72,
        waistY: 490,
        hipHalfW: 75,
        bustVolume: 1.02,
        armUpperR0: 22.0,
        armUpperR1: 17.6,
        armLowerR0: 16.6,
        armLowerR1: 12.4,
      },
    };

    const p = presets[effectiveType];
    const adjShoulder = shAdjust * 15 + armBoost * 4.2;
    const shoulderHalfW = clamp(p.shoulderHalfW + adjShoulder, 74, 124);
    const adjChest = bustAdjust * 5.8 + armBoost * 2.8;
    const bustHalfW = p.bustHalfW + adjChest + adjShoulder * 0.34;
    const bustVolume = clamp(p.bustVolume + bustAdjust * 0.42 + armBoost * 0.14, 0.25, 1.48);
    const neckTopHalfW = p.neckTopHalfW + trapBoost * 2.0;
    const neckBaseHalfW = p.neckBaseHalfW + trapBoost * 5.2;
    const scapulaLift = p.scapulaLift + trapBoost * 8.2 + armBoost * 1.4;
    const deltoidCapR = p.deltoidCapR + armBoost * 4.8 + Math.max(0, shAdjust) * 2.5;
    const armUpperR0 = p.armUpperR0 + armBoost * 6.0;
    const armUpperR1 = p.armUpperR1 + armBoost * 3.8;
    const armLowerR0 = p.armLowerR0 + armBoost * 5.0;
    const armLowerR1 = p.armLowerR1 + armBoost * 2.3;
    const armAnchorXOffset = shoulderHalfW - 9.0;
    return {
      ...p,
      neckTopHalfW,
      neckBaseHalfW,
      scapulaLift,
      deltoidCapR,
      armUpperR0,
      armUpperR1,
      armLowerR0,
      armLowerR1,
      shoulderHalfW,
      bustHalfW,
      bustVolume,
      bustSeparationFactor: 0.35,
      bustRadiusX: 25 + adjChest * 0.45,
      bustRadiusY: 13 + bustAdjust * 2.5,
      bustSpacingX: 28 + (shoulderHalfW - 92) * 0.16,
      armAnchorXOffset,
      armAnchorY: p.shoulderDropY + 7,
      restWristXOffset: Math.max(p.hipHalfW + 30 + armBoost * 4, armAnchorXOffset + 12),
      restElbowOut: 14 + armBoost * 3.5,
      beltTopY: 496,
    };
  }

  // Female anatomical presets: delicate narrow sloped shoulders, sculpted bust with separation, cinched hourglass waist & shapely hips
  const femalePresets: Record<
    BodyType,
    Omit<
      BodyMetrics,
      | 'bustRadiusX'
      | 'bustRadiusY'
      | 'bustSpacingX'
      | 'bustSeparationFactor'
      | 'armAnchorXOffset'
      | 'armAnchorY'
      | 'restWristXOffset'
      | 'restElbowOut'
      | 'beltTopY'
    >
  > = {
    sculptural: {
      neckTopHalfW: 12.8,
      neckBaseHalfW: 18.8,
      shoulderHalfW: 70,
      shoulderDropY: 332,
      scapulaLift: 4.0,
      deltoidCapR: 13.6,
      armpitHalfW: 47,
      armpitY: 364,
      bustHalfW: 53,
      bustApexY: 387,
      underBustHalfW: 44,
      underBustY: 415,
      waistHalfW: 37.5,
      waistY: 466,
      hipHalfW: 68,
      bustVolume: 0.96,
      armUpperR0: 12.2,
      armUpperR1: 9.7,
      armLowerR0: 9.3,
      armLowerR1: 7.3,
    },
    curvy: {
      neckTopHalfW: 13.5,
      neckBaseHalfW: 19.8,
      shoulderHalfW: 74,
      shoulderDropY: 333,
      scapulaLift: 4.2,
      deltoidCapR: 14.8,
      armpitHalfW: 51,
      armpitY: 365,
      bustHalfW: 58.5,
      bustApexY: 390,
      underBustHalfW: 49,
      underBustY: 419,
      waistHalfW: 44.5,
      waistY: 468,
      hipHalfW: 77,
      bustVolume: 1.18,
      armUpperR0: 13.6,
      armUpperR1: 10.8,
      armLowerR0: 10.2,
      armLowerR1: 7.9,
    },
    slim: {
      neckTopHalfW: 11.8,
      neckBaseHalfW: 17.4,
      shoulderHalfW: 63.5,
      shoulderDropY: 332,
      scapulaLift: 3.4,
      deltoidCapR: 12.0,
      armpitHalfW: 42,
      armpitY: 364,
      bustHalfW: 46.5,
      bustApexY: 386,
      underBustHalfW: 40,
      underBustY: 413,
      waistHalfW: 35.5,
      waistY: 466,
      hipHalfW: 56.5,
      bustVolume: 0.62,
      armUpperR0: 10.9,
      armUpperR1: 8.7,
      armLowerR0: 8.3,
      armLowerR1: 6.6,
    },
    athletic: {
      neckTopHalfW: 13.4,
      neckBaseHalfW: 19.8,
      shoulderHalfW: 76,
      shoulderDropY: 330,
      scapulaLift: 5.0,
      deltoidCapR: 15.0,
      armpitHalfW: 49,
      armpitY: 364,
      bustHalfW: 53.5,
      bustApexY: 384,
      underBustHalfW: 46.5,
      underBustY: 412,
      waistHalfW: 42.5,
      waistY: 468,
      hipHalfW: 62.5,
      bustVolume: 0.80,
      armUpperR0: 13.3,
      armUpperR1: 10.7,
      armLowerR0: 10.1,
      armLowerR1: 7.8,
    },
    muscular: {
      neckTopHalfW: 14.0,
      neckBaseHalfW: 20.8,
      shoulderHalfW: 80,
      shoulderDropY: 329,
      scapulaLift: 5.8,
      deltoidCapR: 16.0,
      armpitHalfW: 51,
      armpitY: 364,
      bustHalfW: 55.5,
      bustApexY: 383,
      underBustHalfW: 48.5,
      underBustY: 412,
      waistHalfW: 43.5,
      waistY: 468,
      hipHalfW: 64.5,
      bustVolume: 0.82,
      armUpperR0: 14.5,
      armUpperR1: 11.6,
      armLowerR0: 10.8,
      armLowerR1: 8.2,
    },
    balanced: {
      neckTopHalfW: 13.0,
      neckBaseHalfW: 19.0,
      shoulderHalfW: 71,
      shoulderDropY: 332,
      scapulaLift: 3.8,
      deltoidCapR: 13.8,
      armpitHalfW: 47,
      armpitY: 365,
      bustHalfW: 52,
      bustApexY: 388,
      underBustHalfW: 45.5,
      underBustY: 416,
      waistHalfW: 43.5,
      waistY: 468,
      hipHalfW: 64,
      bustVolume: 0.80,
      armUpperR0: 12.6,
      armUpperR1: 10.1,
      armLowerR0: 9.6,
      armLowerR1: 7.5,
    },
    broad: {
      neckTopHalfW: 14.4,
      neckBaseHalfW: 21.2,
      shoulderHalfW: 80,
      shoulderDropY: 334,
      scapulaLift: 4.5,
      deltoidCapR: 16.0,
      armpitHalfW: 55.5,
      armpitY: 367,
      bustHalfW: 63,
      bustApexY: 392,
      underBustHalfW: 57.5,
      underBustY: 421,
      waistHalfW: 54.5,
      waistY: 470,
      hipHalfW: 81,
      bustVolume: 1.22,
      armUpperR0: 15.0,
      armUpperR1: 12.0,
      armLowerR0: 11.2,
      armLowerR1: 8.5,
    },
  };

  const p = femalePresets[effectiveType];
  const adjShoulder = shAdjust * 12 + armBoost * 2.4;
  const shoulderHalfW = clamp(p.shoulderHalfW + adjShoulder, 58, 96);
  const bustDelta = bustAdjust - 0.35;
  // Keep outer bust silhouette closely fitted to the breast domes so no oversized lat/wing contour bulges behind the bust
  const bustHalfW = clamp(p.bustHalfW + bustDelta * 5.8 + Math.max(0, sepAdjust) * 1.6, p.armpitHalfW + 2.5, 68);
  const bustVolume = clamp(p.bustVolume + bustDelta * 0.56, 0.34, 1.48);
  const bustRadiusX = clamp(22.6 + (bustHalfW - 52) * 0.36 + bustDelta * 3.2 - sepAdjust * 1.1, 17.5, 30.5);
  const bustRadiusY = clamp(20.4 + (bustHalfW - 52) * 0.28 + bustDelta * 3.6, 16.0, 29.0);
  // Natural bust spacing with explicit user bustSeparation control (-0.3 closer .. +1.0 clearly separated)
  const bustSpacingX = clamp(23.8 + (bustHalfW - 53) * 0.28 + sepAdjust * 6.2, 19.5, bustHalfW - bustRadiusX * 0.72);
  const armAnchorXOffset = shoulderHalfW - (isMale ? 11.2 : 9.8);
  const restWristXOffset = Math.max(p.hipHalfW + 17 + armBoost * 2.2, armAnchorXOffset + 15);
  const restElbowOut = clamp(15 + (p.hipHalfW - p.waistHalfW) * 0.14 + armBoost * 1.8, 14, 23);

  return {
    ...p,
    neckBaseHalfW: p.neckBaseHalfW + trapBoost * 2.2,
    scapulaLift: p.scapulaLift + trapBoost * 4.0,
    deltoidCapR: p.deltoidCapR + armBoost * 2.6,
    armUpperR0: p.armUpperR0 + armBoost * 3.2,
    armUpperR1: p.armUpperR1 + armBoost * 2.2,
    armLowerR0: p.armLowerR0 + armBoost * 2.6,
    armLowerR1: p.armLowerR1 + armBoost * 1.2,
    shoulderHalfW,
    bustHalfW,
    bustApexY: p.bustApexY + bustDelta * 2.2,
    bustVolume,
    bustSeparationFactor: sepAdjust,
    bustRadiusX,
    bustRadiusY,
    bustSpacingX,
    armAnchorXOffset,
    armAnchorY: p.shoulderDropY + 1.5,
    restWristXOffset,
    restElbowOut,
    beltTopY: p.waistY - 5,
  };
}

export interface ArmJoints {
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  wx: number;
  wy: number;
  isActiveGesture: boolean;
}

/**
 * Computes 3D-rotated shoulder joint coordinates accounting for torso yaw and posture contrapposto.
 * Forward Z-depth projection brings the near shoulder forward across the chest while the far shoulder recedes.
 */
export const MAX_TORSO_YAW = 80;

export function getTorsoYawProj(torsoYawDeg: number): {
  clampedYaw: number;
  yawRad: number;
  s: number;
  c: number;
  cEff: number;
  deepTurnT: number;
  turnDir: 1 | -1;
} {
  const clampedYaw = clamp(torsoYawDeg, -MAX_TORSO_YAW, MAX_TORSO_YAW);
  const yawRad = (clampedYaw * Math.PI) / 180;
  const s = Math.sin(yawRad);
  const c = Math.cos(yawRad);
  const absYaw = Math.abs(clampedYaw);
  const deepRawT = clamp((absYaw - 32) / (MAX_TORSO_YAW - 32), 0, 1);
  const deepTurnT = deepRawT * deepRawT * (3 - 2 * deepRawT);
  // Up to ~34° keep exact classic 3/4 projection; beyond 34° preserve realistic upper-back & biacromial shoulder depth (~0.62 at 80°)
  const rawCEff = lerp(1, c, 0.62);
  const cEff = Math.max(lerp(rawCEff, 0.66, deepTurnT * 0.72), 0.62);
  const turnDir: 1 | -1 = clampedYaw >= 0 ? 1 : -1;
  return { clampedYaw, yawRad, s, c, cEff, deepTurnT, turnDir };
}

export function getShoulderAnchor(
  side: 'left' | 'right',
  isMale: boolean,
  bodyType?: BodyType,
  bustSize?: number,
  torsoYawDeg = 0,
  bustSeparation?: number,
  shoulderWidth?: number,
  bodyPose: BodyPose = 'relaxed',
  restPoseBlend?: RestPoseBlend,
  armMuscularity?: number,
  trapeziusSize?: number
): { x: number; y: number } {
  const m = getBodyMetrics(isMale, bodyType, bustSize, bustSeparation, shoulderWidth, armMuscularity, trapeziusSize);
  const { s, cEff, deepTurnT } = getTorsoYawProj(torsoYawDeg);
  const isLeft = side === 'left';
  const rp = restPoseBlend ?? getRestPoseTargetBlend(bodyPose);

  // Turning right (s > 0): left shoulder comes forward & slightly lower, right shoulder recedes slightly higher
  const yawDy = (isLeft ? 1 : -1) * s * (4.2 + deepTurnT * 2.4);
  const poseDy = isLeft ? rp.shPoseDyL : rp.shPoseDyR;

  // Anterior Z-projection aligned with torso shL/shR & apL/apR so shoulder caps and arm sockets never drift apart at 80°
  const anteriorDepthShift = s * (6.5 + deepTurnT * 4.5);
  const x = isLeft
    ? 150 - m.armAnchorXOffset * cEff + anteriorDepthShift
    : 150 + m.armAnchorXOffset * cEff + anteriorDepthShift;
  const y = m.armAnchorY + yawDy + poseDy;
  return { x, y };
}

export function getRestWristAnchor(
  side: 'left' | 'right',
  isMale: boolean,
  bodyType?: BodyType,
  bustSize?: number,
  torsoYawDeg = 0,
  bustSeparation?: number,
  shoulderWidth?: number,
  bodyPose: BodyPose = 'relaxed',
  restPoseBlend?: RestPoseBlend,
  clothingStyle?: ClothingStyle,
  armMuscularity?: number,
  trapeziusSize?: number
): { x: number; y: number } {
  const m = getBodyMetrics(isMale, bodyType, bustSize, bustSeparation, shoulderWidth, armMuscularity, trapeziusSize);
  const { s, cEff, deepTurnT } = getTorsoYawProj(torsoYawDeg);
  const isLeft = side === 'left';
  const rp = restPoseBlend ?? getRestPoseTargetBlend(bodyPose);

  const hugOffset = Math.max(m.hipHalfW + 11, m.restWristXOffset - 4);
  const relaxX = isLeft
    ? 150 - hugOffset * cEff + s * (6.5 + deepTurnT * 4.5)
    : 150 + hugOffset * cEff + s * (6.5 + deepTurnT * 4.5);
  const relaxY = isMale ? 596 : 590;

  const hipW = clamp(isLeft ? rp.leftHip : rp.rightHip, 0, 1);
  const thighW = clamp(isLeft ? (rp.leftThigh ?? 0) : (rp.rightThigh ?? 0), 0, 1);
  const pocketW = clamp(isLeft ? (rp.leftPocket ?? 0) : (rp.rightPocket ?? 0), 0, 1);
  const claspedW = clamp(rp.clasped, 0, 1);
  const crossedW = clamp(rp.crossed, 0, 1);
  const totalSpecial = hipW + thighW + pocketW + claspedW + crossedW;
  const normScale = totalSpecial > 1 ? 1 / totalSpecial : 1;
  const wHip = hipW * normScale;
  const wThigh = thighW * normScale;
  const wPocket = pocketW * normScale;
  const wClasp = claspedW * normScale;
  const wCross = crossedW * normScale;
  const wRelax = Math.max(0, 1 - wHip - wThigh - wPocket - wClasp - wCross);

  const cxWaist = 150 + s * 16.5;
  const cxPelvis = 150 + s * 17.8 + rp.hipShift * 0.9;

  // Target wrist coordinates for each natural resting stance (differentiated for feminine waist poise vs masculine hip grip)
  const hipPadX = isMale ? 8.8 : 7.6;
  const hipTargetX = isLeft
    ? 150 - (m.waistHalfW + hipPadX) * cEff + s * 13 + rp.hipShift * 0.45
    : 150 + (m.waistHalfW + hipPadX) * cEff + s * 13 + rp.hipShift * 0.45;
  const hipTargetY = m.waistY + (isMale ? 15 : 8);

  // Outer lateral thigh periphery ("periferia, lateral da região da coxa") resting anchor tracking pelvis shift & torso yaw
  const thighOffset = m.hipHalfW * (isMale ? 1.07 : 1.04);
  const thighTargetX = isLeft
    ? cxPelvis - thighOffset * cEff
    : cxPelvis + thighOffset * cEff;
  const thighTargetY = m.waistY + (isMale ? 118 : 124);

  // Outfit-aware natural pocket mouth entry (hoodie kangaroo pouch vs dress side-seam vs trouser/jeans front pocket)
  const isHoodiePocket = clothingStyle === 'hoodie';
  const isDressPocket =
    clothingStyle === 'floral-dress' ||
    clothingStyle === 'dark-goth-dress' ||
    clothingStyle === 'punk-newwave-dress';
  const hoodiePocketHalfW = clamp(m.waistHalfW * 0.78, 28, 44) * cEff;
  const pocketOffsetX = isHoodiePocket
    ? hoodiePocketHalfW * 0.87
    : isDressPocket
      ? m.hipHalfW * 0.84 * cEff
      : m.hipHalfW * (isMale ? 0.87 : 0.84) * cEff;
  const pocketCenterX = isHoodiePocket ? cxWaist : cxPelvis;
  const pocketTargetX = isLeft ? pocketCenterX - pocketOffsetX : pocketCenterX + pocketOffsetX;
  const pocketTargetY = isHoodiePocket
    ? 470
    : isDressPocket
      ? m.waistY + 52
      : m.waistY + (isMale ? 36 : 32);

  const claspTargetX = isLeft ? cxPelvis - (isMale ? 9.0 : 7.0) : cxPelvis + (isMale ? 10.0 : 8.0);
  const claspTargetY = m.waistY + (isMale ? (isLeft ? 72 : 68) : (isLeft ? 78 : 74));

  const crossTargetX = isLeft
    ? cxWaist + m.waistHalfW * (isMale ? 0.78 : 0.68)
    : cxWaist - m.waistHalfW * (isMale ? 0.78 : 0.68);
  const crossTargetY = isLeft ? m.waistY - (isMale ? 14 : 11) : m.waistY - (isMale ? 20 : 17);

  return {
    x:
      relaxX * wRelax +
      hipTargetX * wHip +
      thighTargetX * wThigh +
      pocketTargetX * wPocket +
      claspTargetX * wClasp +
      crossTargetX * wCross,
    y:
      relaxY * wRelax +
      hipTargetY * wHip +
      thighTargetY * wThigh +
      pocketTargetY * wPocket +
      claspTargetY * wClasp +
      crossTargetY * wCross,
  };
}

/**
 * 2-bone analytical arm IK connecting 3D-rotated shoulder -> natural elbow -> wrist.
 */
export function computeArmIK(
  side: 'left' | 'right',
  isMale: boolean,
  wristX: number,
  wristY: number,
  isGestureActive: boolean,
  shoulderShiftX = 0,
  shoulderBreathY = 0,
  bodyType?: BodyType,
  bustSize?: number,
  torsoYawDeg = 0,
  bustSeparation?: number,
  shoulderWidth?: number,
  bodyPose: BodyPose = 'relaxed',
  restPoseBlend?: RestPoseBlend,
  clothingStyle?: ClothingStyle,
  armMuscularity?: number,
  trapeziusSize?: number
): ArmJoints {
  const isLeft = side === 'left';
  const m = getBodyMetrics(isMale, bodyType, bustSize, bustSeparation, shoulderWidth, armMuscularity, trapeziusSize);
  const rp = restPoseBlend ?? getRestPoseTargetBlend(bodyPose);
  const baseS = getShoulderAnchor(side, isMale, bodyType, bustSize, torsoYawDeg, bustSeparation, shoulderWidth, bodyPose, rp, armMuscularity, trapeziusSize);
  const baseRestW = getRestWristAnchor(
    side,
    isMale,
    bodyType,
    bustSize,
    torsoYawDeg,
    bustSeparation,
    shoulderWidth,
    bodyPose,
    rp,
    clothingStyle,
    armMuscularity,
    trapeziusSize
  );

  const sx = baseS.x + shoulderShiftX;
  const sy = baseS.y + shoulderBreathY;
  const restWx = baseRestW.x + shoulderShiftX * 0.7;
  const restWy = baseRestW.y + shoulderBreathY * 0.5;

  const wx = isGestureActive ? wristX : restWx;
  const wy = isGestureActive ? wristY : restWy;

  // True adult anatomical humerus (L1) & radius/ulna (L2): elbow aligns with natural waist, wrist with pelvis/trochanter, fingertips at mid-thigh
  const L1 = isMale ? 140 : 132;
  const L2 = isMale ? 136 : 128;

  // Smoothly blended natural resting elbow for relaxed, hand-on-hip, hand-on-thigh, pocket, clasped, and crossed stances
  const hipW = clamp(isLeft ? rp.leftHip : rp.rightHip, 0, 1);
  const thighW = clamp(isLeft ? (rp.leftThigh ?? 0) : (rp.rightThigh ?? 0), 0, 1);
  const pocketW = clamp(isLeft ? (rp.leftPocket ?? 0) : (rp.rightPocket ?? 0), 0, 1);
  const claspedW = clamp(rp.clasped, 0, 1);
  const crossedW = clamp(rp.crossed, 0, 1);
  const totalSpecial = hipW + thighW + pocketW + claspedW + crossedW;
  const normScale = totalSpecial > 1 ? 1 / totalSpecial : 1;
  const wHip = hipW * normScale;
  const wThigh = thighW * normScale;
  const wPocket = pocketW * normScale;
  const wClasp = claspedW * normScale;
  const wCross = crossedW * normScale;
  const wRelax = Math.max(0, 1 - wHip - wThigh - wPocket - wClasp - wCross);

  const sign = isLeft ? -1 : 1;
  const { s: elbowYawS, cEff: elbowYawCEff, deepTurnT: elbowDeepTurnT } = getTorsoYawProj(torsoYawDeg);
  const elbowLatScale = lerp(1, elbowYawCEff, 0.65);
  const elbowFwdShift = elbowYawS * (3.5 + elbowDeepTurnT * 4.0);
  const relaxEx = sx + sign * (m.restElbowOut + (isMale ? 2.5 : -0.8)) * elbowLatScale + elbowFwdShift;
  const relaxEy = sy + L1 * 0.96;

  const hipEx = sx + sign * (isMale ? 56 : 48) * elbowLatScale + elbowFwdShift;
  const hipEy = sy + (isMale ? 116 : 106);

  const thighEx = sx + sign * (isMale ? 34 : 26) * elbowLatScale + elbowFwdShift;
  const thighEy = sy + (isMale ? 128 : 122);

  const isHoodiePocket = clothingStyle === 'hoodie';
  const pocketEx = sx + sign * (isHoodiePocket ? (isMale ? 44 : 36) : (isMale ? 46 : 38)) * elbowLatScale + elbowFwdShift;
  const pocketEy = sy + (isHoodiePocket ? (isMale ? 112 : 104) : (isMale ? 120 : 112));

  const claspEx = sx + sign * (isMale ? 34 : 26) * elbowLatScale + elbowFwdShift;
  const claspEy = sy + (isMale ? 124 : 118);

  const crossEx = sx + sign * (isMale ? 34 : 28) * elbowLatScale + elbowFwdShift;
  const crossEy = sy + (isMale ? 118 : 114);

  const restEx =
    relaxEx * wRelax +
    hipEx * wHip +
    thighEx * wThigh +
    pocketEx * wPocket +
    claspEx * wClasp +
    crossEx * wCross;
  const restEy =
    relaxEy * wRelax +
    hipEy * wHip +
    thighEy * wThigh +
    pocketEy * wPocket +
    claspEy * wClasp +
    crossEy * wCross;

  const restDisplacement = Math.hypot(wx - restWx, wy - restWy);
  if (!isGestureActive || restDisplacement <= 0.5) {
    return { sx, sy, ex: restEx, ey: restEy, wx, wy, isActiveGesture: isGestureActive };
  }

  // Smooth C-infinity 3D foreshortened pole-vector IK:
  // Eliminates binary elbow-branch flips and shoulder-crossing singularities across all arm motions.
  const dx = wx - sx;
  const dy = wy - sy;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = L1 + L2 - 4;

  // Natural forward Z depth when the hand comes close to the torso/shoulder/face in 2D projection.
  // Keep wz minimal when arm hangs straight down (wy > sy + 145) or reaches wide outward (|dx| > 110)
  // so resting arms, jumping-jacks, and lateral raises never bow into stiff chicken-wing elbows.
  const reachRatio = clamp(rawDist / maxReach, 0, 1);
  const liftFactor = clamp((sy + 120 - wy) / 260, 0, 1);
  const wideOutT = clamp((Math.abs(dx) - 85) / 65, 0, 1);
  const straightDownT = clamp((wy - (sy + 135)) / 55, 0, 1);
  const wzMask = 1 - Math.max(wideOutT, straightDownT * 0.85);
  const wz = ((1 - reachRatio * reachRatio) * (54 + liftFactor * 52) + 18 * (1 - reachRatio)) * wzMask + 4 * (1 - wzMask);

  const rawD3 = Math.hypot(dx, dy, wz);
  const d3 = clamp(rawD3, 52, maxReach);
  const invD3 = 1 / Math.max(0.001, rawD3);
  const ux = dx * invD3;
  const uy = dy * invD3;
  const uz = wz * invD3;

  // Fixed downward-outward anatomical elbow pole vector (P.z = 0 guarantees non-collinearity while wz > 0)
  const poleX = sign * 0.64;
  const poleY = 0.768;
  const dotPU = poleX * ux + poleY * uy;
  let nx = poleX - dotPU * ux;
  let ny = poleY - dotPU * uy;
  let nz = -dotPU * uz;
  const nLen = Math.hypot(nx, ny, nz);
  if (nLen > 0.0001) {
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;
  } else {
    nx = poleX;
    ny = poleY;
    nz = 0;
  }

  const a = (L1 * L1 - L2 * L2 + d3 * d3) / (2 * d3);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));

  // Smooth soft-knee limits (C1 continuous, never hits a hard clamp wall)
  const softLimitLow = (v: number, min: number, knee: number) =>
    v < min + knee ? min + knee * Math.exp((v - (min + knee)) / knee) : v;
  const softLimitHigh = (v: number, max: number, knee: number) =>
    v > max - knee ? max - knee * Math.exp((max - knee - v) / knee) : v;

  let ikEx = sx + a * ux + h * nx;
  let ikEy = sy + a * uy + h * ny;

  const wideOuterPad = wideOutT * 78;
  if (isLeft) {
    ikEx = softLimitLow(softLimitHigh(ikEx, sx + 18, 20), -8 - wideOuterPad, 22);
  } else {
    ikEx = softLimitHigh(softLimitLow(ikEx, sx - 18, 20), 308 + wideOuterPad, 22);
  }
  const overheadLift = clamp((sy - 10 - wy) / 140, 0, 1);
  const elbowMinY = sy - 16 - overheadLift * (L1 - 22);
  ikEy = softLimitHigh(softLimitLow(ikEy, elbowMinY, 20), 518, 20);

  // Quintic smootherstep blend from resting elbow to active 3D IK elbow (zero velocity kink at rest)
  const tBlend = clamp((restDisplacement - 0.5) / 64, 0, 1);
  const blend = tBlend * tBlend * tBlend * (tBlend * (tBlend * 6 - 15) + 10);
  const ex = lerp(restEx, ikEx, blend);
  const ey = lerp(restEy, ikEy, blend);

  return { sx, sy, ex, ey, wx, wy, isActiveGesture: isGestureActive };
}

/**
 * Builds a smooth tapered organic limb or sleeve segment path from (x0,y0) radius r0 to (x1,y1) radius r1.
 */
export function buildTaperedLimbPath(
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  bulge = 0
): string {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 0.5) {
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

  const midLx = (p0Lx + p1Lx) * 0.5 + nx * bulge;
  const midLy = (p0Ly + p1Ly) * 0.5 + ny * bulge;
  const midRx = (p0Rx + p1Rx) * 0.5 - nx * bulge;
  const midRy = (p0Ry + p1Ry) * 0.5 - ny * bulge;

  const cap1 = r1 * 0.88;
  const cap0 = r0 * 0.88;

  return (
    `M ${p0Lx.toFixed(2)},${p0Ly.toFixed(2)} ` +
    `Q ${midLx.toFixed(2)},${midLy.toFixed(2)} ${p1Lx.toFixed(2)},${p1Ly.toFixed(2)} ` +
    `C ${(p1Lx + ux * cap1).toFixed(2)},${(p1Ly + uy * cap1).toFixed(2)} ${(p1Rx + ux * cap1).toFixed(2)},${(p1Ry + uy * cap1).toFixed(2)} ${p1Rx.toFixed(2)},${p1Ry.toFixed(2)} ` +
    `Q ${midRx.toFixed(2)},${midRy.toFixed(2)} ${p0Rx.toFixed(2)},${p0Ry.toFixed(2)} ` +
    `C ${(p0Rx - ux * cap0).toFixed(2)},${(p0Ry - uy * cap0).toFixed(2)} ${(p0Lx - ux * cap0).toFixed(2)},${(p0Ly - uy * cap0).toFixed(2)} ${p0Lx.toFixed(2)},${p0Ly.toFixed(2)} Z`
  );
}

/**
 * Builds a clean sleeve segment along a fraction [t0, t1] of a limb segment, plus a curved cuff hem line.
 */
export function buildSleevePortion(
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  t0: number,
  t1: number,
  extraPad = 2.2
): { path: string; hemPath: string; topHemPath: string } {
  const sx = lerp(x0, x1, t0);
  const sy = lerp(y0, y1, t0);
  const ex = lerp(x0, x1, t1);
  const ey = lerp(y0, y1, t1);
  const sr = lerp(r0, r1, t0) + extraPad;
  const er = lerp(r0, r1, t1) + extraPad;

  const dx = ex - sx;
  const dy = ey - sy;
  const len = Math.max(0.5, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;

  const sLx = sx + nx * sr;
  const sLy = sy + ny * sr;
  const sRx = sx - nx * sr;
  const sRy = sy - ny * sr;

  const eLx = ex + nx * er;
  const eLy = ey + ny * er;
  const eRx = ex - nx * er;
  const eRy = ey - ny * er;

  const hemCurveX = ex + ux * (er * 0.24);
  const hemCurveY = ey + uy * (er * 0.24);

  const topCurveX = sx - ux * (sr * 0.42);
  const topCurveY = sy - uy * (sr * 0.42);

  const path =
    `M ${sLx.toFixed(2)},${sLy.toFixed(2)} ` +
    `L ${eLx.toFixed(2)},${eLy.toFixed(2)} ` +
    `Q ${hemCurveX.toFixed(2)},${hemCurveY.toFixed(2)} ${eRx.toFixed(2)},${eRy.toFixed(2)} ` +
    `L ${sRx.toFixed(2)},${sRy.toFixed(2)} ` +
    `Q ${topCurveX.toFixed(2)},${topCurveY.toFixed(2)} ${sLx.toFixed(2)},${sLy.toFixed(2)} Z`;

  const hemPath = `M ${eLx.toFixed(2)},${eLy.toFixed(2)} Q ${hemCurveX.toFixed(2)},${hemCurveY.toFixed(2)} ${eRx.toFixed(2)},${eRy.toFixed(2)}`;
  const topHemPath = `M ${sLx.toFixed(2)},${sLy.toFixed(2)} Q ${(sx + ux * (sr * 0.2)).toFixed(2)},${(sy + uy * (sr * 0.2)).toFixed(2)} ${sRx.toFixed(2)},${sRy.toFixed(2)}`;

  return { path, hemPath, topHemPath };
}

interface TorsoClothingProps {
  uid: string;
  isMale: boolean;
  bodyType?: BodyType;
  bustSize?: number;
  bustSeparation?: number;
  shoulderWidth?: number;
  armMuscularity?: number;
  trapeziusSize?: number;
  headScale?: number;
  bodyPose?: BodyPose;
  restPoseBlend?: RestPoseBlend;
  legPoseState?: LegPoseState;
  torsoYaw?: number;
  hipYaw?: number;
  skinColor: string;
  shirtColor: string;
  shirtSecondaryColor: string;
  pantsColor?: string;
  clothingStyle: ClothingStyle;
  bottomStyle?: BottomStyle;
  footwearStyle?: FootwearStyle;
  clothingPattern: ClothingPattern;
  clothingAccessory: ClothingAccessory;
  lightDir: LightDirection;
  worldLight: { x: number; y: number; z?: number };
  lightIntensity?: number;
  bodyShadowIntensity?: number;
  faceShade: number;
  shadeMult: number;
  softNeckShadow: number;
  skinTexIntensity: number;
  activeSkinTexture: SkinTexture;
  facePath: string;
  relHeadToNeckX: number;
  relHeadToNeckY: number;
  headTilt: number;
  headNodY: number;
  sinY: number;
  sinP: number;
  pitchDownT: number;
  pitchUpT: number;
  chinDeltaY: number;
  neckCastShiftX: number;
  neckCastShiftY: number;
  shoulderShiftX: number;
  shoulderBreathY: number;
  shoulderBreathScale: number;
  shoulderTilt: number;
  breathState?: BreathChannels;
  handsState: HandsRenderState;
  companyLogoDataUrl?: string;
  companyLogoText?: string;
  companyLogoPlacement?: CompanyLogoPlacement;
  companyLogoSize?: number;
  showLegs?: boolean;
}

const TorsoClothing: React.FC<TorsoClothingProps> = ({
  uid,
  isMale,
  bodyType,
  bustSize,
  bustSeparation,
  shoulderWidth,
  armMuscularity,
  trapeziusSize,
  headScale = 1,
  bodyPose = 'relaxed' as BodyPose,
  restPoseBlend,
  legPoseState,
  torsoYaw = 0,
  hipYaw,
  skinColor,
  shirtColor,
  shirtSecondaryColor,
  pantsColor,
  clothingStyle,
  bottomStyle,
  footwearStyle,
  clothingPattern,
  clothingAccessory,
  lightDir,
  worldLight,
  lightIntensity,
  bodyShadowIntensity,
  faceShade,
  shadeMult,
  softNeckShadow,
  skinTexIntensity,
  activeSkinTexture,
  facePath,
  relHeadToNeckX,
  relHeadToNeckY,
  headTilt,
  headNodY,
  sinY,
  sinP,
  pitchDownT,
  pitchUpT,
  chinDeltaY,
  neckCastShiftX,
  neckCastShiftY,
  shoulderShiftX,
  shoulderBreathY,
  shoulderBreathScale,
  shoulderTilt,
  breathState,
  handsState,
  companyLogoDataUrl,
  companyLogoText,
  companyLogoPlacement = 'left-chest' as CompanyLogoPlacement,
  companyLogoSize = 1,
  showLegs = true,
}) => {
  const m = getBodyMetrics(isMale, bodyType, bustSize, bustSeparation, shoulderWidth, armMuscularity, trapeziusSize);
  const effArmMusc = clamp(armMuscularity ?? (bodyType === 'muscular' ? 0.55 : 0), 0, 1.4);
  const effTrapBoost = clamp(trapeziusSize ?? (bodyType === 'muscular' ? 0.55 : 0), 0, 1.4);
  const sleeveCoverage = getSleeveCoverage(clothingStyle);
  const lungB = clamp(breathState?.lung ?? 0, -1.15, 1.15);
  const bustB = clamp(breathState?.bust ?? 0, -1.15, 1.15);
  const bellyB = clamp(breathState?.belly ?? 0, -1.15, 1.15);

  // 3D Torso Yaw Projection up to ±80° (+yaw = turning toward viewer's right: left shoulder comes forward, right shoulder recedes)
  const { clampedYaw, s, c, cEff, deepTurnT } = getTorsoYawProj(torsoYaw);

  // Independent 3D Hip Yaw Projection up to ±80° (+hipYaw = hips turning right; waist twists smoothly between chest & hips)
  const clampedHipYaw = clamp(hipYaw ?? clampedYaw, -80, 80);
  const hipYawRad = (clampedHipYaw * Math.PI) / 180;
  const sh = Math.sin(hipYawRad);
  const ch = Math.max(Math.cos(hipYawRad), 0.56);
  const absSh = Math.abs(sh);
  const hipTurnFrac = clamp(absSh / 0.7071, 0, 1); // 0 at 0°, 1 at ≥45°
  const chEff = Math.max(lerp(1, ch, 0.52), 0.66); // preserves rounded 3D pelvic volume all the way to 80°
  const sWaist = lerp(s, sh, 0.46);
  const cWaistEff = lerp(cEff, chEff, 0.46);

  // Smooth resting pose weights (supports autonomous natural resting pose cycling & smooth transitions)
  const rp = restPoseBlend ?? getRestPoseTargetBlend(bodyPose);

  // Contrapposto & organic hip lateral counterbalance
  const hipPoseShift = rp.hipShift;

  // True 2D geometric centers of the waist & hip silhouettes (shared identically with LowerBodyLegs so clothing NEVER detaches!)
  const waistCenterX = 150 + sWaist * 4.5 + hipPoseShift * 0.45;
  const hipCenterX = 150 + sh * 6.5 + hipPoseShift;

  // Front anatomical surface midline landmarks (buttons, navel, fly, buckle) rotate across the front of the 3D cylinder
  // and ALWAYS stay strictly inside [waL, waR] and [hiL, hiR]
  const cxNeck = 150 + s * 9.5;
  const cxChest = 150 + s * 21.5;
  const cxWaist = waistCenterX + sWaist * m.waistHalfW * 0.24;
  const cxHip = hipCenterX + sh * m.hipHalfW * 0.22;

  // Asymmetric 3D silhouette edge helpers
  const L = (halfW: number, shift = 0, cosScale = cEff) => 150 - halfW * cosScale + shift;
  const R = (halfW: number, shift = 0, cosScale = cEff) => 150 + halfW * cosScale + shift;

  // Vertical 3D shoulder perspective + posture elevation (near shoulder subtly lower/forward, far shoulder subtly higher/back)
  const shYawDyL = s * 4.5;
  const shYawDyR = -s * 4.5;
  const shPoseDyL = rp.shPoseDyL;
  const shPoseDyR = rp.shPoseDyR;

  const shDropYL = m.shoulderDropY + shYawDyL + shPoseDyL;
  const shDropYR = m.shoulderDropY + shYawDyR + shPoseDyR;

  // Compute left & right arm joints in exact torso-local space so rotated/scaled elbows match HandGestures with 0px drift
  const leftActive = handsState.left.opacity > 0.02;
  const rightActive = handsState.right.opacity > 0.02;
  const localLeftWrist = inverseTransformTorsoPoint(
    handsState.left.x,
    handsState.left.y,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );
  const localRightWrist = inverseTransformTorsoPoint(
    handsState.right.x,
    handsState.right.y,
    shoulderShiftX,
    shoulderBreathY,
    shoulderBreathScale,
    shoulderTilt
  );

  const leftArm = computeArmIK(
    'left',
    isMale,
    localLeftWrist.x,
    localLeftWrist.y,
    leftActive,
    0,
    0,
    bodyType,
    bustSize,
    clampedYaw,
    bustSeparation,
    shoulderWidth,
    bodyPose,
    rp,
    clothingStyle,
    armMuscularity,
    trapeziusSize
  );
  const rightArm = computeArmIK(
    'right',
    isMale,
    localRightWrist.x,
    localRightWrist.y,
    rightActive,
    0,
    0,
    bodyType,
    bustSize,
    clampedYaw,
    bustSeparation,
    shoulderWidth,
    bodyPose,
    rp,
    clothingStyle,
    armMuscularity,
    trapeziusSize
  );

  // Key 3D-projected torso contour anchors (elliptical depth keeps neck, chest & shoulders natural up to ±80°)
  const neckCos = Math.max(c, 0.72);
  const headProfileT = Math.abs(sinY);
  // Anatomical cervical alignment: anchor top neck midline directly under the mastoid/ear axis and slant smoothly forward to the collar center.
  // Keep healthy anteroposterior thickness in side profile (especially for female neck) so the neck never pinches or hooks into a U-curve at 90°.
  const effHeadScale = clamp(headScale, 0.60, 1.12);
  const headRealT = clamp((1 - effHeadScale) / 0.36, 0, 1);
  const headScalePivotY = isMale ? 298 : 302;
  const neckTopScaleW = lerp(1, isMale ? 0.90 : 0.86, headRealT);
  const neckBaseScaleW = lerp(1, isMale ? 0.95 : 0.93, headRealT);
  const neckTopCenterX = 150 + s * (2.5 + deepTurnT * 2.0) - sinY * (isMale ? 9.0 : 8.6) * lerp(1, 0.78, headRealT);
  const neckTopHalfW =
    (isMale
      ? m.neckTopHalfW * lerp(1, neckCos, 0.16)
      : m.neckTopHalfW * lerp(1, 1.12, headProfileT)) * neckTopScaleW;
  const nTopL = neckTopCenterX - neckTopHalfW;
  const nTopR = neckTopCenterX + neckTopHalfW;
  const neckBaseCenterX = 150 + s * (4.0 + deepTurnT * 2.5) - sinY * (isMale ? 3.2 : 2.8);
  const neckBaseHalfW = m.neckBaseHalfW * lerp(1, neckCos, isMale ? 0.28 : 0.22) * neckBaseScaleW;
  const nBaseL = neckBaseCenterX - neckBaseHalfW;
  const nBaseR = neckBaseCenterX + neckBaseHalfW;
  const rawNeckTopAnchorY = (isMale ? 248 : 244) - headProfileT * (isMale ? 40 : 32);
  const neckTopAnchorY = headScalePivotY + (rawNeckTopAnchorY - headScalePivotY) * effHeadScale;

  const torsoShoulderShiftX = s * (5.5 + deepTurnT * 4.0);
  const shL = L(m.shoulderHalfW, torsoShoulderShiftX);
  const shR = R(m.shoulderHalfW, torsoShoulderShiftX);
  const apL = L(m.armpitHalfW, torsoShoulderShiftX + s * 0.6);
  const apR = R(m.armpitHalfW, torsoShoulderShiftX + s * 0.6);
  // Multi-zone natural anatomical breathing: ribcage/lungs expand laterally, diaphragm/belly breathes softly at waist
  const lungRibExpand = lungB * (isMale ? 2.1 : 1.75);
  const bellyWaistExpand = bellyB * (isMale ? 1.95 : 1.75);

  // Enhanced 3D bust/chest profile projection on the turned leading side + broad upper-back/scapula rounding on trailing side up to 80°
  const chestSideProj = isMale ? (1.8 + deepTurnT * 8.2) : (3.0 + m.bustVolume * 2.8 + deepTurnT * (7.5 + m.bustVolume * 6.0));
  const backProfileCurve = deepTurnT * (isMale ? 8.2 : 5.6);
  const bustProfileBoostL = s < 0 ? Math.abs(s) * chestSideProj : backProfileCurve;
  const bustProfileBoostR = s > 0 ? Math.abs(s) * chestSideProj : backProfileCurve;
  const buL = L(m.bustHalfW + bustProfileBoostL + lungRibExpand, s * 6.0);
  const buR = R(m.bustHalfW + bustProfileBoostR + lungRibExpand, s * 6.0);

  const ubL = L(m.underBustHalfW + lungRibExpand * 0.92 + bellyWaistExpand * 0.28, s * 4.5);
  const ubR = R(m.underBustHalfW + lungRibExpand * 0.92 + bellyWaistExpand * 0.28, s * 4.5);
  const waHalfL =
    m.waistHalfW * lerp(1, 0.91, hipTurnFrac) +
    bellyWaistExpand +
    (sh > 0 ? hipTurnFrac * (isMale ? 1.5 : 2.6) : 0);
  const waHalfR =
    m.waistHalfW * lerp(1, 0.91, hipTurnFrac) +
    bellyWaistExpand +
    (sh < 0 ? hipTurnFrac * (isMale ? 1.5 : 2.6) : 0);
  const waL = waistCenterX - waHalfL;
  const waR = waistCenterX + waHalfR;

  // Prominent, natural 3D glute profile curvature up to ±45°:
  // Posterior/trailing side blooms with a sculpted rounded glute profile; anterior/leading side stays sleek & proportional
  const gluteSideBoost = hipTurnFrac * (isMale ? 9.0 : 18.2);
  const frontHipContour = hipTurnFrac * (isMale ? 1.6 : 2.6);
  const hiHalfL =
    m.hipHalfW * (sh > 0 ? lerp(1, 0.90, hipTurnFrac) : lerp(1, 0.88, hipTurnFrac)) +
    (sh > 0 ? gluteSideBoost : frontHipContour);
  const hiHalfR =
    m.hipHalfW * (sh < 0 ? lerp(1, 0.90, hipTurnFrac) : lerp(1, 0.88, hipTurnFrac)) +
    (sh < 0 ? gluteSideBoost : frontHipContour);
  const hiL = hipCenterX - hiHalfL;
  const hiR = hipCenterX + hiHalfR;

  // Extra Bezier outward rounding on the trailing glute crest so the buttock profile reads full & sculpted in 3/4 view
  const gluteBowL = sh > 0 ? hipTurnFrac * (isMale ? 3.8 : 8.2) : hipTurnFrac * (isMale ? 0.8 : 1.6);
  const gluteBowR = sh < 0 ? hipTurnFrac * (isMale ? 3.8 : 8.2) : hipTurnFrac * (isMale ? 0.8 : 1.6);

  // Acromion (outer bony tip of shoulder where clavicle meets scapula — NEVER bulging above the anterior deltoid)
  const acromionXL = shL + (isMale ? 8 : 6.5);
  const acromionYL = shDropYL - (isMale ? 7.5 : 6.5);
  const acromionXR = shR - (isMale ? 8 : 6.5);
  const acromionYR = shDropYR - (isMale ? 7.5 : 6.5);

  // Anatomically sculpted trapezius / superior scapula slope behind the clavicle:
  // Female keeps a graceful concave sweep; muscular male builds a bold convex trapezius rise from neck to deltoid!
  const trapConcavity = isMale
    ? clamp(0.58 - (m.scapulaLift - 3.6) * 0.042 - effTrapBoost * 0.18, 0.14, 0.62)
    : clamp(0.72 - effTrapBoost * 0.16, 0.44, 0.74);
  const trapApexLiftY = isMale ? (effTrapBoost * 10.5 + Math.max(0, m.scapulaLift - 6.5) * 0.9) : effTrapBoost * 3.5;
  const scapPeakXL = lerp(nBaseL, acromionXL, isMale ? (0.42 - effTrapBoost * 0.06) : 0.36);
  const scapPeakYL = lerp(294, acromionYL, trapConcavity) - trapApexLiftY;
  const scapPeakXR = lerp(nBaseR, acromionXR, isMale ? (0.42 - effTrapBoost * 0.06) : 0.36);
  const scapPeakYR = lerp(294, acromionYR, trapConcavity) - trapApexLiftY;

  // Sculpted side-body contour curves (slender armpit -> proportional bust contour -> under-bust taper -> cinched waist -> curved 3D hip)
  const buildRightSideDown = (extraOut = 0, endY = 540) => {
    const rAp = apR + extraOut * 0.6;
    const rBu = buR + extraOut;
    const rUb = ubR + extraOut * 0.7;
    const rWa = waR + extraOut * 0.7;
    const hipT = clamp((endY - m.waistY) / Math.max(1, 540 - m.waistY), 0.55, 1);
    const rHi = lerp(rWa, hiR + extraOut * 0.8, hipT < 0.99 ? Math.pow(hipT, 0.72) : 1);

    if (isMale) {
      return (
        `C ${n(rBu + 1)},${n(m.bustApexY + 14)}, ${n(rUb + 1)},${n(m.underBustY + 16)}, ${n(rWa)},${n(m.waistY)} ` +
        `C ${n(rWa + (rHi - rWa) * 0.48)},${n(lerp(m.waistY, endY, 0.34))}, ${n(rHi + gluteBowR * 0.45)},${n(endY - 16)}, ${n(rHi)},${n(endY)}`
      );
    }

    return (
      `C ${n(rAp + (rBu - rAp) * 0.35)},${n(m.armpitY + 9)}, ${n(rBu + 0.4)},${n(m.bustApexY - 4)}, ${n(rBu)},${n(m.bustApexY + 5)} ` +
      `C ${n(rBu - 1.2)},${n(m.bustApexY + 18)}, ${n(rUb + 1.0)},${n(m.underBustY + 5)}, ${n(rUb - 0.6)},${n(m.underBustY + 12)} ` +
      `C ${n(rWa + 3)},${n(m.waistY - 15)}, ${n(rWa)},${n(m.waistY - 4)}, ${n(rWa)},${n(m.waistY)} ` +
      `C ${n(rWa + (rHi - rWa) * 0.38)},${n(lerp(m.waistY, endY, 0.28))}, ${n(rHi + gluteBowR * 0.62)},${n(lerp(m.waistY, endY, 0.66))}, ${n(rHi)},${n(endY)}`
    );
  };

  const buildLeftSideUp = (extraOut = 0, endY = 540, curvedBottom = false) => {
    const lAp = apL - extraOut * 0.6;
    const lBu = buL - extraOut;
    const lUb = ubL - extraOut * 0.7;
    const lWa = waL - extraOut * 0.7;
    const hipT = clamp((endY - m.waistY) / Math.max(1, 540 - m.waistY), 0.55, 1);
    const lHi = lerp(lWa, hiL - extraOut * 0.8, hipT < 0.99 ? Math.pow(hipT, 0.72) : 1);
    const bottomSeg = curvedBottom
      ? `Q ${n(cxHip)},${n(endY + 7)}, ${n(lHi)},${n(endY)} `
      : `L ${n(lHi)},${n(endY)} `;

    if (isMale) {
      return (
        bottomSeg +
        `C ${n(lHi - gluteBowL * 0.45)},${n(endY - 16)}, ${n(lWa - (lWa - lHi) * 0.48)},${n(lerp(m.waistY, endY, 0.34))}, ${n(lWa)},${n(m.waistY)} ` +
        `C ${n(lUb - 1)},${n(m.underBustY + 16)}, ${n(lBu - 1)},${n(m.bustApexY + 14)}, ${n(lAp)},${n(m.armpitY)}`
      );
    }

    return (
      bottomSeg +
      `C ${n(lHi - gluteBowL * 0.62)},${n(lerp(m.waistY, endY, 0.66))}, ${n(lWa - (lWa - lHi) * 0.38)},${n(lerp(m.waistY, endY, 0.28))}, ${n(lWa)},${n(m.waistY)} ` +
      `C ${n(lWa)},${n(m.waistY - 4)}, ${n(lWa - 3)},${n(m.waistY - 15)}, ${n(lUb + 0.6)},${n(m.underBustY + 12)} ` +
      `C ${n(lUb - 1.0)},${n(m.underBustY + 5)}, ${n(lBu + 1.2)},${n(m.bustApexY + 18)}, ${n(lBu)},${n(m.bustApexY + 5)} ` +
      `C ${n(lBu - 0.4)},${n(m.bustApexY - 4)}, ${n(lAp - (lAp - lBu) * 0.35)},${n(m.armpitY + 9)}, ${n(lAp)},${n(m.armpitY)}`
    );
  };

  // Unified anatomical neck + concave recessed trapezius slope + clavicle/upper-chest skin tucked cleanly into the armpits
  // (tapers cleanly inside under-bust so deep plunging necklines show smooth décolleté with zero underarm protrusion)
  const skinBotY = isMale ? 404 : 418;
  const skinBotL = Math.max(apL + 3.5, ubL + 3.5);
  const skinBotR = Math.min(apR - 3.5, ubR - 3.5);
  const neckSpanY = 296 - neckTopAnchorY;
  const neckSidePinch = (1 - headProfileT) * (isMale ? 2.4 : 3.0);
  const neckNapeCurveL = sinY > 0 ? headProfileT * 2.2 : 0;
  const neckNapeCurveR = sinY < 0 ? headProfileT * 2.2 : 0;
  const neckCtrlY1 = neckTopAnchorY + neckSpanY * 0.36;
  const neckCtrlY2 = neckTopAnchorY + neckSpanY * 0.72;
  const upperBodySkinPath =
    `M${n(nTopL)},${n(neckTopAnchorY)} ` +
    // Monotonic anatomical cervical curve: graceful concave taper front-on, clean straight-slanted column in 90° profile (zero U-hook!)
    `C ${n(lerp(nTopL, nBaseL, 0.28) + neckSidePinch * 0.45 + neckNapeCurveL)},${n(neckCtrlY1)}, ` +
    `${n(lerp(nTopL, nBaseL, 0.70) + neckSidePinch * 0.75 + neckNapeCurveL * 0.5)},${n(neckCtrlY2)}, ${n(nBaseL)},296 ` +
    // Graceful concave trapezius line sloping smoothly behind the clavicle to the acromion
    `Q ${n(scapPeakXL)},${n(scapPeakYL)}, ${n(acromionXL)},${n(acromionYL)} ` +
    // Smooth anterior axillary curve tucking cleanly inside the shoulder joint into the left armpit
    `C ${n(lerp(acromionXL, apL, 0.22))},${n(shDropYL + 10)}, ${n(apL - 1.5)},${n(m.armpitY - 14)}, ${n(apL + 1.5)},${n(m.armpitY)} ` +
    `L ${n(skinBotL)},${skinBotY} L ${n(skinBotR)},${skinBotY} ` +
    `L ${n(apR - 1.5)},${n(m.armpitY)} ` +
    // Smooth anterior axillary curve back up from right armpit to right acromion
    `C ${n(apR + 1.5)},${n(m.armpitY - 14)}, ${n(lerp(acromionXR, apR, 0.22))},${n(shDropYR + 10)}, ${n(acromionXR)},${n(acromionYR)} ` +
    // Graceful concave right trapezius slope
    `Q ${n(scapPeakXR)},${n(scapPeakYR)}, ${n(nBaseR)},296 ` +
    `C ${n(lerp(nTopR, nBaseR, 0.70) - neckSidePinch * 0.75 - neckNapeCurveR * 0.5)},${n(neckCtrlY2)}, ` +
    `${n(lerp(nTopR, nBaseR, 0.28) - neckSidePinch * 0.45 - neckNapeCurveR)},${n(neckCtrlY1)}, ${n(nTopR)},${n(neckTopAnchorY)} Z`;

  // Collar base X/Y anchors locked directly onto the actual neck base edges (nBaseL/nBaseR) with tailored outward overlap
  // so collars wrap tightly around the neck at all torso (±80°) and head (±90°) angles with ZERO open gaps!
  const collarPad = isMale
    ? Math.max(2.6, 3.0 + effTrapBoost * 1.15)
    : 3.6;
  const colL = Math.min(nBaseL - collarPad, (nBaseL + nBaseR) * 0.5 - 14);
  const colR = Math.max(nBaseR + collarPad, (nBaseL + nBaseR) * 0.5 + 14);
  const collarHalfW = (colR - colL) * 0.5;
  const colTopY = 294 - (isMale ? effTrapBoost * 4.2 + Math.max(0, m.scapulaLift - 6.5) * 0.42 : effTrapBoost * 1.4);
  const colDipShift = isMale ? -effTrapBoost * 1.8 : 0;
  const hasRearCollarBand =
    clothingStyle === 'tshirt' ||
    clothingStyle === 'vneck' ||
    clothingStyle === 'sport-tee' ||
    clothingStyle === 'polo' ||
    clothingStyle === 'dress-shirt' ||
    clothingStyle === 'suit-tie' ||
    clothingStyle === 'track-jacket' ||
    clothingStyle === 'hoodie' ||
    clothingStyle === 'turtleneck' ||
    clothingStyle === 'blazer' ||
    clothingStyle === 'jacket' ||
    clothingStyle === 'cardigan';

  // Full-length sculpted boutique A-line dress contour helpers (cinched waist -> full curved 3D hip/glute wrap -> flowing mid-thigh skirt flare)
  const dressFlare = isMale ? 11 : 19;
  const dressHipY = isMale ? 538 : 544;
  const buildDressRightSideDown = (endYL: number, endYR: number) => {
    const rHipDress = hiR + (isMale ? 4.5 : 6.8);
    const rSkirt = hiR + dressFlare * lerp(1, 0.90, hipTurnFrac);
    if (isMale) {
      return (
        `C ${n(buR + 1)},${n(m.bustApexY + 14)}, ${n(ubR + 1)},${n(m.underBustY + 16)}, ${n(waR)},${n(m.waistY)} ` +
        `C ${n(waR + (rHipDress - waR) * 0.48)},${n(lerp(m.waistY, dressHipY, 0.30))}, ${n(rHipDress + gluteBowR * 0.55 + 1.2)},${n(dressHipY - 16)}, ${n(rHipDress)},${n(dressHipY)} ` +
        `C ${n(rHipDress + (rSkirt - rHipDress) * 0.36 + gluteBowR * 0.3)},${n(lerp(dressHipY, endYR, 0.42))}, ${n(rSkirt - 1.2)},${n(endYR - 28)}, ${n(rSkirt)},${n(endYR)}`
      );
    }
    return (
      `C ${n(apR + (buR - apR) * 0.35)},${n(m.armpitY + 9)}, ${n(buR + 0.4)},${n(m.bustApexY - 4)}, ${n(buR)},${n(m.bustApexY + 5)} ` +
      `C ${n(buR - 1.2)},${n(m.bustApexY + 18)}, ${n(ubR + 1.0)},${n(m.underBustY + 5)}, ${n(ubR - 0.6)},${n(m.underBustY + 12)} ` +
      `C ${n(waR + 3)},${n(m.waistY - 15)}, ${n(waR)},${n(m.waistY - 4)}, ${n(waR)},${n(m.waistY)} ` +
      // Tailored full hip/glute contour completely enveloping the curved 3D hip & upper thigh with zero skin peek
      `C ${n(waR + (rHipDress - waR) * 0.48)},${n(lerp(m.waistY, dressHipY, 0.28))}, ${n(rHipDress + gluteBowR * 0.72 + 1.8)},${n(dressHipY - 18)}, ${n(rHipDress)},${n(dressHipY)} ` +
      `C ${n(rHipDress + (rSkirt - rHipDress) * 0.32 + gluteBowR * 0.35)},${n(lerp(dressHipY, endYR, 0.38))}, ${n(rSkirt - 1.8)},${n(lerp(dressHipY, endYR, 0.74))}, ${n(rSkirt)},${n(endYR)} ` +
      // Soft swaying hem wave from right to left
      `Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},${n(endYR + 9)}, ${n(cxHip)},${n(lerp(endYL, endYR, 0.5) + 6)} `
    );
  };

  const buildDressLeftSideUp = (endYL: number, endYR: number) => {
    const lHipDress = hiL - (isMale ? 4.5 : 6.8);
    const lSkirt = hiL - dressFlare * lerp(1, 0.90, hipTurnFrac);
    const hemToLeft = `Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},${n(endYL + 9)}, ${n(lSkirt)},${n(endYL)} `;
    if (isMale) {
      return (
        hemToLeft +
        `C ${n(lSkirt + 1.2)},${n(endYL - 28)}, ${n(lHipDress - (lHipDress - lSkirt) * 0.36 - gluteBowL * 0.3)},${n(lerp(dressHipY, endYL, 0.42))}, ${n(lHipDress)},${n(dressHipY)} ` +
        `C ${n(lHipDress - gluteBowL * 0.55 - 1.2)},${n(dressHipY - 16)}, ${n(waL - (waL - lHipDress) * 0.48)},${n(lerp(m.waistY, dressHipY, 0.30))}, ${n(waL)},${n(m.waistY)} ` +
        `C ${n(ubL - 1)},${n(m.underBustY + 16)}, ${n(buL - 1)},${n(m.bustApexY + 14)}, ${n(apL)},${n(m.armpitY)}`
      );
    }
    return (
      hemToLeft +
      `C ${n(lSkirt + 1.8)},${n(lerp(dressHipY, endYL, 0.74))}, ${n(lHipDress - (lHipDress - lSkirt) * 0.32 - gluteBowL * 0.35)},${n(lerp(dressHipY, endYL, 0.38))}, ${n(lHipDress)},${n(dressHipY)} ` +
      `C ${n(lHipDress - gluteBowL * 0.72 - 1.8)},${n(dressHipY - 18)}, ${n(waL - (waL - lHipDress) * 0.48)},${n(lerp(m.waistY, dressHipY, 0.28))}, ${n(waL)},${n(m.waistY)} ` +
      `C ${n(waL)},${n(m.waistY - 4)}, ${n(waL - 3)},${n(m.waistY - 15)}, ${n(ubL + 0.6)},${n(m.underBustY + 12)} ` +
      `C ${n(ubL - 1.0)},${n(m.underBustY + 5)}, ${n(buL + 1.2)},${n(m.bustApexY + 18)}, ${n(buL)},${n(m.bustApexY + 5)} ` +
      `C ${n(buL - 0.4)},${n(m.bustApexY - 4)}, ${n(apL - (apL - buL) * 0.35)},${n(m.armpitY + 9)}, ${n(apL)},${n(m.armpitY)}`
    );
  };

  // Full waist-up torso / boutique dress outer garment path (with articulated rotating shoulders)
  const getTorsoGarmentPath = (style: ClothingStyle): string => {
    const garmentPad = style === 'hoodie' ? 3.5 : style === 'jacket' || style === 'blazer' || style === 'suit-tie' ? 1.6 : 0;

    if (style === 'off-shoulder') {
      const bL = shL + (isMale ? 6 : 4);
      const bR = shR - (isMale ? 6 : 4);
      const bTopYL = (isMale ? 344 : 348) + shYawDyL * 0.7 + shPoseDyL * 0.7;
      const bTopYR = (isMale ? 344 : 348) + shYawDyR * 0.7 + shPoseDyR * 0.7;
      const bDipY = isMale ? 354 : 360;
      return (
        `M${n(bL)},${n(bTopYL)} C ${n(lerp(bL, cxChest, 0.48))},${n(bDipY)}, ${n(lerp(bR, cxChest, 0.48))},${n(bDipY)}, ${n(bR)},${n(bTopYR)} ` +
        `Q ${n(apR + 2.5)},${n(lerp(bTopYR, m.armpitY, 0.55))}, ${n(apR)},${n(m.armpitY)} ${buildRightSideDown(0)} ${buildLeftSideUp(0)} ` +
        `Q ${n(apL - 2.5)},${n(lerp(bTopYL, m.armpitY, 0.55))}, ${n(bL)},${n(bTopYL)} Z`
      );
    }

    if (style === 'tank-top' || style === 'sport-top') {
      const isSportTop = style === 'sport-top';
      const strapInnerL = lerp(colL, acromionXL, isSportTop ? 0.20 : 0.24);
      const strapInnerR = lerp(colR, acromionXR, isSportTop ? 0.20 : 0.24);
      const strapOuterL = lerp(colL, acromionXL, isSportTop ? 0.56 : isMale ? 0.62 : 0.48);
      const strapOuterR = lerp(colR, acromionXR, isSportTop ? 0.56 : isMale ? 0.62 : 0.48);
      const scoopY = isSportTop ? (isMale ? 336 : 344) : isMale ? 344 : 354;
      const strYL = lerp(296, acromionYL, 0.34);
      const strYR = lerp(296, acromionYR, 0.34);
      if (isSportTop) {
        const cropY = isMale ? 454 : 444;
        const rCrop = lerp(ubR, waR, 0.46);
        const lCrop = lerp(ubL, waL, 0.46);
        return (
          `M${n(strapInnerL)},${n(strYL)} C ${n(lerp(strapInnerL, cxChest, 0.42))},${n(scoopY - 8)}, ${n(cxChest - 14)},${n(scoopY)}, ${n(cxChest)},${n(scoopY)} ` +
          `C ${n(cxChest + 14)},${n(scoopY)}, ${n(lerp(strapInnerR, cxChest, 0.42))},${n(scoopY - 8)}, ${n(strapInnerR)},${n(strYR)} ` +
          `L ${n(strapOuterR)},${n(strYR + 4)} C ${n(lerp(strapOuterR, apR, 0.42))},336, ${n(apR + 0.5)},${n(m.armpitY - 12)}, ${n(apR)},${n(m.armpitY)} ` +
          `C ${n(apR + (buR - apR) * 0.35)},${n(m.armpitY + 9)}, ${n(buR)},${n(m.bustApexY - 3)}, ${n(buR)},${n(m.bustApexY + 6)} ` +
          `C ${n(buR - 1)},${n(m.bustApexY + 18)}, ${n(ubR + 0.5)},${n(m.underBustY + 5)}, ${n(rCrop)},${n(cropY)} ` +
          `Q ${n(cxWaist)},${n(cropY + 5)}, ${n(lCrop)},${n(cropY)} ` +
          `C ${n(ubL - 0.5)},${n(m.underBustY + 5)}, ${n(buL + 1)},${n(m.bustApexY + 18)}, ${n(buL)},${n(m.bustApexY + 6)} ` +
          `C ${n(buL)},${n(m.bustApexY - 3)}, ${n(apL - (apL - buL) * 0.35)},${n(m.armpitY + 9)}, ${n(apL)},${n(m.armpitY)} ` +
          `C ${n(apL - 0.5)},${n(m.armpitY - 12)}, ${n(lerp(strapOuterL, apL, 0.42))},336, ${n(strapOuterL)},${n(strYL + 4)} Z`
        );
      }
      return (
        `M${n(strapInnerL)},${n(strYL)} C ${n(lerp(strapInnerL, cxChest, 0.42))},${n(scoopY - 10)}, ${n(cxChest - 14)},${n(scoopY)}, ${n(cxChest)},${n(scoopY)} ` +
        `C ${n(cxChest + 14)},${n(scoopY)}, ${n(lerp(strapInnerR, cxChest, 0.42))},${n(scoopY - 10)}, ${n(strapInnerR)},${n(strYR)} ` +
        `L ${n(strapOuterR)},${n(strYR + 4)} C ${n(lerp(strapOuterR, apR, 0.45))},336, ${n(apR + 0.5)},${n(m.armpitY - 12)}, ${n(apR)},${n(m.armpitY)} ` +
        `${buildRightSideDown(0)} ${buildLeftSideUp(0)} ` +
        `C ${n(apL - 0.5)},${n(m.armpitY - 12)}, ${n(lerp(strapOuterL, apL, 0.45))},336, ${n(strapOuterL)},${n(strYL + 4)} Z`
      );
    }

    if (style === 'sweetheart-top' || style === 'floral-dress') {
      const isDress = style === 'floral-dress';
      const strapInnerL = lerp(colL, acromionXL, 0.44);
      const strapInnerR = lerp(colR, acromionXR, 0.44);
      const strapOuterL = lerp(colL, acromionXL, 0.60);
      const strapOuterR = lerp(colR, acromionXR, 0.60);
      const strYL = lerp(296, acromionYL, 0.46);
      const strYR = lerp(296, acromionYR, 0.46);
      const archY = isMale ? 344 : isDress ? 356 : 358;
      const dipY = isMale ? 356 : isDress ? 378 : 386;
      const bustPeakLX = cxChest - m.bustSpacingX * cEff * 0.78;
      const bustPeakRX = cxChest + m.bustSpacingX * cEff * 0.78;
      const bodyPart = isDress
        ? `${buildDressRightSideDown(636, 636)} ${buildDressLeftSideUp(636, 636)}`
        : `${buildRightSideDown(0)} ${buildLeftSideUp(0)}`;
      return (
        `M${n(strapInnerL)},${n(strYL)} ` +
        `C ${n(strapInnerL - 1)},${n(archY - 6)}, ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(bustPeakLX)},${n(archY)} ` +
        `C ${n(lerp(bustPeakLX, cxChest, 0.56))},${n(archY + 4)}, ${n(cxChest - 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
        `C ${n(cxChest + 6)},${n(dipY - 10)}, ${n(lerp(bustPeakRX, cxChest, 0.56))},${n(archY + 4)}, ${n(bustPeakRX)},${n(archY)} ` +
        `C ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(strapInnerR + 1)},${n(archY - 6)}, ${n(strapInnerR)},${n(strYR)} ` +
        `L ${n(strapOuterR)},${n(strYR + 3)} C ${n(lerp(strapOuterR, apR, 0.52))},338, ${n(apR + 0.6)},${n(m.armpitY - 12)}, ${n(apR)},${n(m.armpitY)} ` +
        `${bodyPart} ` +
        `C ${n(apL - 0.6)},${n(m.armpitY - 12)}, ${n(lerp(strapOuterL, apL, 0.52))},338, ${n(strapOuterL)},${n(strYL + 3)} Z`
      );
    }

    if (style === 'punk-newwave-dress') {
      // High-fashion 80s boutique asymmetric one-shoulder neckline + diagonal mini-skirt hem
      const strapInnerL = lerp(colL, acromionXL, 0.24);
      const strapOuterL = lerp(colL, acromionXL, 0.66);
      const strYL = lerp(296, acromionYL, 0.36);
      const dipY = isMale ? 356 : 374;
      const rightStartY = isMale ? 356 : 358;
      return (
        `M${n(strapInnerL)},${n(strYL)} ` +
        `C ${n(lerp(strapInnerL, cxChest, 0.45))},${n(dipY - 16)}, ${n(cxChest - 10)},${n(dipY)}, ${n(cxChest + 4)},${n(dipY)} ` +
        `C ${n(lerp(cxChest, apR, 0.58))},${n(dipY - 2)}, ${n(apR - 6)},${n(rightStartY)}, ${n(apR)},${n(m.armpitY)} ` +
        `${buildDressRightSideDown(620, 644)} ${buildDressLeftSideUp(620, 644)} ` +
        `C ${n(apL - 0.8)},${n(m.armpitY - 12)}, ${n(lerp(strapOuterL, apL, 0.45))},336, ${n(strapOuterL)},${n(strYL + 4)} Z`
      );
    }

    if (style === 'dark-goth-dress') {
      // Structured gothic velvet corset sweetheart bodice + flowing Victorian boutique skirt
      const archY = isMale ? 344 : 356;
      const dipY = isMale ? 356 : 382;
      const bustPeakLX = cxChest - m.bustSpacingX * cEff * 0.76;
      const bustPeakRX = cxChest + m.bustSpacingX * cEff * 0.76;
      const armholeCtrlR1X = lerp(acromionXR, rightArm.sx, 0.72);
      const armholeCtrlR2X = apR + 1.4;
      const armholeCtrlL1X = apL - 1.4;
      const armholeCtrlL2X = lerp(acromionXL, leftArm.sx, 0.72);
      return (
        `M${n(acromionXL)},${n(acromionYL + 2)} ` +
        `C ${n(lerp(acromionXL, bustPeakLX, 0.5))},${n(archY - 8)}, ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(bustPeakLX)},${n(archY)} ` +
        `C ${n(lerp(bustPeakLX, cxChest, 0.55))},${n(archY + 4)}, ${n(cxChest - 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
        `C ${n(cxChest + 6)},${n(dipY - 10)}, ${n(lerp(bustPeakRX, cxChest, 0.55))},${n(archY + 4)}, ${n(bustPeakRX)},${n(archY)} ` +
        `C ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(lerp(acromionXR, bustPeakRX, 0.5))},${n(archY - 8)}, ${n(acromionXR)},${n(acromionYR + 2)} ` +
        `C ${n(armholeCtrlR1X)},${n(shDropYR + (isMale ? 14 : 11))}, ${n(armholeCtrlR2X)},${n(m.armpitY - 11)}, ${n(apR)},${n(m.armpitY)} ` +
        `${buildDressRightSideDown(640, 640)} ${buildDressLeftSideUp(640, 640)} ` +
        `C ${n(armholeCtrlL1X)},${n(m.armpitY - 11)}, ${n(armholeCtrlL2X)},${n(shDropYL + (isMale ? 14 : 11))}, ${n(acromionXL)},${n(acromionYL + 2)} Z`
      );
    }

    const necklineCurve = (() => {
      switch (style) {
        case 'vneck':
          return isMale
            ? `L ${n(cxChest)},${n(354 + colDipShift)} L ${n(colR)},${n(colTopY)}`
            : `L ${n(cxChest)},368 L ${n(colR)},${n(colTopY)}`;
        case 'plunge-blouse': {
          const plungeY = isMale ? 372 + colDipShift : 398;
          return (
            `C ${n(lerp(colL, cxChest, 0.36))},${n(lerp(colTopY, plungeY, 0.54))}, ${n(cxChest - 7)},${n(plungeY - 20)}, ${n(cxChest)},${n(plungeY)} ` +
            `C ${n(cxChest + 7)},${n(plungeY - 20)}, ${n(lerp(colR, cxChest, 0.36))},${n(lerp(colTopY, plungeY, 0.54))}, ${n(colR)},${n(colTopY)}`
          );
        }
        case 'turtleneck':
          return `C ${n(lerp(colL, cxNeck, 0.4))},${n(colTopY - 2)}, ${n(lerp(colR, cxNeck, 0.4))},${n(colTopY - 2)}, ${n(colR)},${n(colTopY)}`;
        case 'dress-shirt':
        case 'suit-tie':
          return isMale
            ? `C ${n(lerp(colL, cxNeck, 0.45))},${n(310 + colDipShift)}, ${n(cxNeck - 8)},${n(318 + colDipShift)}, ${n(cxNeck)},${n(320 + colDipShift)} C ${n(cxNeck + 8)},${n(318 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(310 + colDipShift)}, ${n(colR)},${n(colTopY)}`
            : `C ${n(lerp(colL, cxChest, 0.42))},318, ${n(cxChest - 7)},332, ${n(cxChest)},336 C ${n(cxChest + 7)},332, ${n(lerp(colR, cxChest, 0.42))},318, ${n(colR)},${n(colTopY)}`;
        case 'polo':
          return isMale
            ? `C ${n(lerp(colL, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(cxNeck - 8)},${n(320 + colDipShift)}, ${n(cxNeck)},${n(322 + colDipShift)} C ${n(cxNeck + 8)},${n(320 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(colR)},${n(colTopY)}`
            : `C ${n(lerp(colL, cxChest, 0.34))},318, ${n(cxChest - 8)},336, ${n(cxChest)},344 C ${n(cxChest + 8)},336, ${n(lerp(colR, cxChest, 0.34))},318, ${n(colR)},${n(colTopY)}`;
        case 'blazer':
        case 'cardigan':
        case 'jacket':
          return isMale
            ? `C ${n(lerp(colL, cxNeck, 0.45))},${n(314 + colDipShift)}, ${n(cxNeck - 8)},${n(324 + colDipShift)}, ${n(cxNeck)},${n(324 + colDipShift)} C ${n(cxNeck + 8)},${n(324 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(314 + colDipShift)}, ${n(colR)},${n(colTopY)}`
            : `C ${n(lerp(colL, cxChest, 0.36))},326, ${n(cxChest - 8)},350, ${n(cxChest)},354 C ${n(cxChest + 8)},350, ${n(lerp(colR, cxChest, 0.36))},326, ${n(colR)},${n(colTopY)}`;
        case 'hoodie':
          return `C ${n(lerp(colL, cxNeck, 0.45))},${n(315 + colDipShift)}, ${n(cxNeck - 9)},${n(326 + colDipShift)}, ${n(cxNeck)},${n(328 + colDipShift)} C ${n(cxNeck + 9)},${n(326 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(315 + colDipShift)}, ${n(colR)},${n(colTopY)}`;
        case 'track-jacket':
          return `C ${n(lerp(colL, cxNeck, 0.42))},${n(colTopY + 1)}, ${n(lerp(colR, cxNeck, 0.42))},${n(colTopY + 1)}, ${n(colR)},${n(colTopY)}`;
        case 'sport-tee':
        case 'tshirt':
        default:
          return isMale
            ? `C ${n(lerp(colL, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(cxNeck - 10)},${n(320 + colDipShift)}, ${n(cxNeck)},${n(320 + colDipShift)} C ${n(cxNeck + 10)},${n(320 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(colR)},${n(colTopY)}`
            : `C ${n(lerp(colL, cxChest, 0.40))},320, ${n(cxChest - 9)},334, ${n(cxChest)},336 C ${n(cxChest + 9)},334, ${n(lerp(colR, cxChest, 0.40))},320, ${n(colR)},${n(colTopY)}`;
      }
    })();

    const isUntuckedStyle =
      style === 'tshirt' ||
      style === 'sport-tee' ||
      style === 'track-jacket' ||
      style === 'hoodie' ||
      style === 'turtleneck';
    const hemEndY = isUntuckedStyle ? 519 : 540;
    const armholeCtrlR1X = lerp(acromionXR, rightArm.sx, 0.72) + garmentPad * 0.5;
    const armholeCtrlR2X = apR + garmentPad * 0.6 + 1.4;
    const armholeCtrlL1X = apL - garmentPad * 0.6 - 1.4;
    const armholeCtrlL2X = lerp(acromionXL, leftArm.sx, 0.72) - garmentPad * 0.5;

    return (
      `M${n(colL)},${n(colTopY)} ${necklineCurve} ` +
      `Q ${n(scapPeakXR)},${n(scapPeakYR + 1.5)}, ${n(acromionXR + garmentPad * 0.5)},${n(acromionYR)} ` +
      // Tailored right armhole seam arriving vertically & smoothly into the armpit (no inward pinch above bust)
      `C ${n(armholeCtrlR1X)},${n(shDropYR + (isMale ? 14 : 11))}, ${n(armholeCtrlR2X)},${n(m.armpitY - 11)}, ${n(apR + garmentPad * 0.6)},${n(m.armpitY)} ` +
      `${buildRightSideDown(garmentPad, hemEndY)} ` +
      `${buildLeftSideUp(garmentPad, hemEndY, isUntuckedStyle)} ` +
      // Tailored left armhole seam leaving armpit smoothly up to acromion
      `C ${n(armholeCtrlL1X)},${n(m.armpitY - 11)}, ${n(armholeCtrlL2X)},${n(shDropYL + (isMale ? 14 : 11))}, ${n(acromionXL - garmentPad * 0.5)},${n(acromionYL)} ` +
      `Q ${n(scapPeakXL)},${n(scapPeakYL + 1.5)}, ${n(colL)},${n(colTopY)} Z`
    );
  };

  const torsoGarmentPath = getTorsoGarmentPath(clothingStyle);

  // Outer-layer open panels for layered outfits (blazer, suit-tie, jacket, cardigan)
  const isLayeredOpen =
    clothingStyle === 'blazer' ||
    clothingStyle === 'suit-tie' ||
    clothingStyle === 'jacket' ||
    clothingStyle === 'cardigan';

  const outerPad = 1.8;
  const outerArmholeL1X = apL - outerPad * 0.6 - 1.4;
  const outerArmholeL2X = lerp(acromionXL, leftArm.sx, 0.72) - outerPad * 0.5;
  const outerArmholeR1X = apR + outerPad * 0.6 + 1.4;
  const outerArmholeR2X = lerp(acromionXR, rightArm.sx, 0.72) + outerPad * 0.5;

  const jacketOpenW = clamp(m.waistHalfW * 0.44, 16, 24) * cEff;
  const cardiOpenW = clamp(m.waistHalfW * 0.34, 13, 19) * cEff;

  const leftOuterPanelPath = (() => {
    const meetX =
      clothingStyle === 'jacket'
        ? cxChest - jacketOpenW
        : clothingStyle === 'cardigan'
          ? cxWaist - cardiOpenW
          : cxWaist - 2;
    const meetY =
      clothingStyle === 'jacket'
        ? 348
        : clothingStyle === 'cardigan'
          ? 414
          : isMale
            ? 422
            : 438;
    const botX =
      clothingStyle === 'jacket'
        ? cxHip - jacketOpenW - 3
        : clothingStyle === 'cardigan'
          ? cxHip - cardiOpenW - 2
          : cxHip - (isMale ? 6 : 12);
    const lHi = hiL - outerPad * 0.8;
    const lWa = waL - outerPad * 0.7;
    const lUb = ubL - outerPad * 0.7;
    const lBu = buL - outerPad;
    const lAp = apL - outerPad * 0.6;

    const leftOuterEdge = isMale
      ? `L ${n(lHi)},540 C ${n(lHi - gluteBowL * 0.45)},524, ${n(lWa - (lWa - lHi) * 0.48)},${n(m.waistY + 24)}, ${n(lWa)},${n(m.waistY)} ` +
        `C ${n(lUb - 1)},${n(m.underBustY + 16)}, ${n(lBu - 1)},${n(m.bustApexY + 14)}, ${n(lAp)},${n(m.armpitY)}`
      : `L ${n(lHi)},540 C ${n(lHi - gluteBowL * 0.62)},${n(lerp(m.waistY, 540, 0.66))}, ${n(lWa - (lWa - lHi) * 0.38)},${n(lerp(m.waistY, 540, 0.28))}, ${n(lWa)},${n(m.waistY)} ` +
        `C ${n(lWa)},${n(m.waistY - 4)}, ${n(lWa - 3)},${n(m.waistY - 15)}, ${n(lUb + 0.6)},${n(m.underBustY + 12)} ` +
        `C ${n(lUb - 1.0)},${n(m.underBustY + 5)}, ${n(lBu + 1.2)},${n(m.bustApexY + 18)}, ${n(lBu)},${n(m.bustApexY + 5)} ` +
        `C ${n(lBu - 0.4)},${n(m.bustApexY - 4)}, ${n(lAp - (lAp - lBu) * 0.35)},${n(m.armpitY + 9)}, ${n(lAp)},${n(m.armpitY)}`;

    return (
      `M${n(colL)},${n(colTopY)} L ${n(meetX)},${n(meetY)} L ${n(botX)},540 ${leftOuterEdge} ` +
      `C ${n(outerArmholeL1X)},${n(m.armpitY - 11)}, ${n(outerArmholeL2X)},${n(shDropYL + (isMale ? 14 : 11))}, ${n(acromionXL - outerPad * 0.5)},${n(acromionYL)} ` +
      `Q ${n(scapPeakXL)},${n(scapPeakYL + 1.5)}, ${n(colL)},${n(colTopY)} Z`
    );
  })();

  const rightOuterPanelPath = (() => {
    const meetX =
      clothingStyle === 'jacket'
        ? cxChest + jacketOpenW
        : clothingStyle === 'cardigan'
          ? cxWaist + cardiOpenW
          : cxWaist + 2;
    const meetY =
      clothingStyle === 'jacket'
        ? 348
        : clothingStyle === 'cardigan'
          ? 414
          : isMale
            ? 422
            : 438;
    const botX =
      clothingStyle === 'jacket'
        ? cxHip + jacketOpenW + 3
        : clothingStyle === 'cardigan'
          ? cxHip + cardiOpenW + 2
          : cxHip + (isMale ? 6 : 12);
    const rHi = hiR + outerPad * 0.8;
    const rWa = waR + outerPad * 0.7;
    const rUb = ubR + outerPad * 0.7;
    const rBu = buR + outerPad;
    const rAp = apR + outerPad * 0.6;

    const rightOuterEdge = isMale
      ? `L ${n(rHi)},540 C ${n(rHi + gluteBowR * 0.45)},524, ${n(rWa + (rHi - rWa) * 0.48)},${n(m.waistY + 24)}, ${n(rWa)},${n(m.waistY)} ` +
        `C ${n(rUb + 1)},${n(m.underBustY + 16)}, ${n(rBu + 1)},${n(m.bustApexY + 14)}, ${n(rAp)},${n(m.armpitY)}`
      : `L ${n(rHi)},540 C ${n(rHi + gluteBowR * 0.62)},${n(lerp(m.waistY, 540, 0.66))}, ${n(rWa + (rHi - rWa) * 0.38)},${n(lerp(m.waistY, 540, 0.28))}, ${n(rWa)},${n(m.waistY)} ` +
        `C ${n(rWa)},${n(m.waistY - 4)}, ${n(rWa + 3)},${n(m.waistY - 15)}, ${n(rUb - 0.6)},${n(m.underBustY + 12)} ` +
        `C ${n(rUb + 1.0)},${n(m.underBustY + 5)}, ${n(rBu - 1.2)},${n(m.bustApexY + 18)}, ${n(rBu)},${n(m.bustApexY + 5)} ` +
        `C ${n(rBu + 0.4)},${n(m.bustApexY - 4)}, ${n(rAp + (rBu - rAp) * 0.35)},${n(m.armpitY + 9)}, ${n(rAp)},${n(m.armpitY)}`;

    return (
      `M${n(colR)},${n(colTopY)} L ${n(meetX)},${n(meetY)} L ${n(botX)},540 ${rightOuterEdge} ` +
      `C ${n(outerArmholeR1X)},${n(m.armpitY - 11)}, ${n(outerArmholeR2X)},${n(shDropYR + (isMale ? 14 : 11))}, ${n(acromionXR + outerPad * 0.5)},${n(acromionYR)} ` +
      `Q ${n(scapPeakXR)},${n(scapPeakYR + 1.5)}, ${n(colR)},${n(colTopY)} Z`
    );
  })();

  const innerShirtFill = clothingStyle === 'suit-tie' ? '#F3F5F8' : shirtSecondaryColor;
  const patternUrl = clothingPattern !== 'solid' ? `url(#${uid}-clothPat-${clothingPattern})` : null;

  // Sculpted lower body (hips, pelvis & mid-thighs down to y=676) rotating naturally with 3D torsoYaw
  const beltTopY = m.beltTopY;
  const beltW = (m.waistHalfW + (isMale ? 3.5 : 4.2)) * cEff;
  const hipFullW = (m.hipHalfW + 10) * cEff;
  const hipPeakY = isMale ? 538 : 544;
  const pelvisY = isMale ? 576 : 582;
  const thighBotY = 678;

  const cxPelvis = hipCenterX + sh * m.hipHalfW * 0.22;
  const thOutHalfW = m.hipHalfW * (isMale ? 0.87 : 0.84);
  const thOutL = hipCenterX - (thOutHalfW * lerp(1, 0.92, hipTurnFrac) + (sh > 0 ? gluteSideBoost * 0.28 : frontHipContour * 0.35));
  const thOutR = hipCenterX + (thOutHalfW * lerp(1, 0.92, hipTurnFrac) + (sh < 0 ? gluteSideBoost * 0.28 : frontHipContour * 0.35));

  // Subtle perspective narrowing of inner-thigh gap when hips turn up to 45°
  const thighGapHalf = clamp((isMale ? 6.4 : 5.0) * lerp(1, 0.25, Math.abs(sh)), 1.4, 7.2);
  const pelvisArchHalf = clamp(2.8 * lerp(1, 0.35, Math.abs(sh)), 1.0, 3.2);
  const thInL = cxPelvis - thighGapHalf;
  const thInR = cxPelvis + thighGapHalf;

  // Sculpted outer hip -> outer thigh -> inner thigh -> pelvis split -> left thigh -> left hip
  const lowerWaL = waL - 1.2;
  const lowerWaR = waR + 1.2;
  const lowerHiL = hiL - 1.0;
  const lowerHiR = hiR + 1.0;

  const lowerBodyTrousersPath =
    `M${n(lowerWaL)},${n(beltTopY)} ` +
    `Q ${n(cxWaist)},${n(beltTopY + 6.5)}, ${n(lowerWaR)},${n(beltTopY)} ` +
    // Right waist -> fuller right hip curve -> right outer quadriceps sweep down to mid-thigh
    `C ${n(lowerWaR + (lowerHiR - lowerWaR) * 0.34)},${n(lerp(beltTopY, hipPeakY, 0.30))}, ${n(lowerHiR + (isMale ? 0.5 : 2.2))},${n(hipPeakY - 18)}, ${n(lowerHiR + (isMale ? 0.2 : 1.4))},${n(hipPeakY)} ` +
    `C ${n(lowerHiR + (isMale ? 0.2 : 1.2))},${n(hipPeakY + 34)}, ${n(lerp(lowerHiR, thOutR, 0.62) + 1.5)},${n(lerp(hipPeakY, thighBotY, 0.58))}, ${n(thOutR)},${n(thighBotY)} ` +
    // Right mid-thigh bottom edge -> inner right thigh sweep up into pelvis apex
    `L ${n(thInR)},${n(thighBotY)} ` +
    `C ${n(thInR - 1.2)},${n(lerp(pelvisY, thighBotY, 0.52))}, ${n(cxPelvis + pelvisArchHalf + 2.4)},${n(pelvisY + 18)}, ${n(cxPelvis + pelvisArchHalf)},${n(pelvisY)} ` +
    // Soft anatomical pelvis/crotch curve connecting right & left inner thighs
    `Q ${n(cxPelvis)},${n(pelvisY - 3.5)}, ${n(cxPelvis - pelvisArchHalf)},${n(pelvisY)} ` +
    // Inner left thigh sweep down to left mid-thigh bottom edge
    `C ${n(cxPelvis - pelvisArchHalf - 2.4)},${n(pelvisY + 18)}, ${n(thInL + 1.2)},${n(lerp(pelvisY, thighBotY, 0.52))}, ${n(thInL)},${n(thighBotY)} ` +
    `L ${n(thOutL)},${n(thighBotY)} ` +
    // Left outer thigh -> left outer hip curve -> back to left waist
    `C ${n(lerp(lowerHiL, thOutL, 0.62) - 1.5)},${n(lerp(hipPeakY, thighBotY, 0.58))}, ${n(lowerHiL - (isMale ? 0.2 : 1.2))},${n(hipPeakY + 34)}, ${n(lowerHiL - (isMale ? 0.2 : 1.4))},${n(hipPeakY)} ` +
    `C ${n(lowerHiL - (isMale ? 0.5 : 2.2))},${n(hipPeakY - 18)}, ${n(lowerWaL - (lowerWaL - lowerHiL) * 0.34)},${n(lerp(beltTopY, hipPeakY, 0.30))}, ${n(lowerWaL)},${n(beltTopY)} Z`;

  const beltH = isMale ? 13 : 11;
  const beltPath =
    `M${n(lowerWaL - 0.5)},${n(beltTopY)} Q ${n(cxWaist)},${n(beltTopY + 6.5)}, ${n(lowerWaR + 0.5)},${n(beltTopY)} ` +
    `L ${n(lowerWaR + 2.6)},${n(beltTopY + beltH)} Q ${n(cxWaist)},${n(beltTopY + beltH + 6.5)}, ${n(lowerWaL - 2.6)},${n(beltTopY + beltH)} Z`;

  const isDressStyle =
    clothingStyle === 'floral-dress' ||
    clothingStyle === 'dark-goth-dress' ||
    clothingStyle === 'punk-newwave-dress';

  const effectivePatternUrl =
    patternUrl ??
    (clothingStyle === 'floral-dress'
      ? `url(#${uid}-clothPat-floral)`
      : clothingStyle === 'punk-newwave-dress'
        ? `url(#${uid}-clothPat-punk-tartan)`
        : clothingStyle === 'dark-goth-dress'
          ? `url(#${uid}-clothPat-lace-goth)`
          : null);

  const showTuckedBelt =
    clothingStyle === 'vneck' ||
    clothingStyle === 'plunge-blouse' ||
    clothingStyle === 'sweetheart-top' ||
    clothingStyle === 'tank-top' ||
    clothingStyle === 'off-shoulder' ||
    clothingStyle === 'polo' ||
    clothingStyle === 'dress-shirt' ||
    clothingStyle === 'jacket' ||
    clothingStyle === 'cardigan' ||
    clothingStyle === 'blazer' ||
    clothingStyle === 'suit-tie';

  const showUntuckedHem =
    clothingStyle === 'tshirt' ||
    clothingStyle === 'sport-tee' ||
    clothingStyle === 'track-jacket' ||
    clothingStyle === 'hoodie' ||
    clothingStyle === 'turtleneck';

  const isSportCrop = clothingStyle === 'sport-top';

  // Helper to render one arm's upper-arm + resting forearm (+ poised hand for hand-on-hip / crossed-arms)
  const renderUpperArmAndRest = (
    side: 'left' | 'right',
    arm: ArmJoints,
    part: 'all' | 'upper-only' | 'forearm-only' = 'all'
  ) => {
    const isLeft = side === 'left';
    // Match HandGestures.tsx 3D depth scaling (0.11) so upper arm & forearm stay seamless at the elbow up to ±80°
    const depthScale = isLeft ? 1 + s * 0.11 : 1 - s * 0.11;
    const upperR0 = m.armUpperR0 * depthScale;
    const upperR1 = m.armUpperR1 * depthScale;
    const lowerR0 = m.armLowerR0 * depthScale;
    const lowerR1 = m.armLowerR1 * depthScale;

    const isBareShoulder = sleeveCoverage === 'sleeveless' || sleeveCoverage === 'off-shoulder';
    const shortSleeveSkinStartT = 0.24;
    const upperCurve = (isMale ? 1.2 + effArmMusc * 1.45 : 1.0 + effArmMusc * 0.65) * (isLeft ? 1 : -1);
    const forearmCurve = (isMale ? 0.9 + effArmMusc * 1.25 : 0.85 + effArmMusc * 0.45) * (isLeft ? 1 : -1);
    const upperSkinPath =
      sleeveCoverage === 'short'
        ? buildTaperedLimbPath(
            lerp(arm.sx, arm.ex, shortSleeveSkinStartT),
            lerp(arm.sy, arm.ey, shortSleeveSkinStartT),
            lerp(upperR0, upperR1, shortSleeveSkinStartT) + effArmMusc * (isMale ? 1.8 : 0.7),
            arm.ex,
            arm.ey,
            upperR1,
            upperCurve
          )
        : buildTaperedLimbPath(arm.sx, arm.sy, upperR0, arm.ex, arm.ey, upperR1, upperCurve);
    const hasElbowSleeve = sleeveCoverage === 'long' || sleeveCoverage === 'off-shoulder';
    const forearmSkinStartT = sleeveCoverage === 'long' ? 0.52 : 0;
    const restForearmSkinPath = buildTaperedLimbPath(
      lerp(arm.ex, arm.wx, forearmSkinStartT),
      lerp(arm.ey, arm.wy, forearmSkinStartT),
      lerp(lowerR0, lowerR1, forearmSkinStartT),
      arm.wx,
      arm.wy,
      lowerR1,
      forearmCurve
    );

    const sleevePad = isMale ? 2.5 : 2.1;
    const elbowSleeveR = Math.max(upperR1, lowerR0) + sleevePad + 0.55;
    const upperSleeve =
      sleeveCoverage === 'short'
        ? buildSleevePortion(arm.sx, arm.sy, upperR0, arm.ex, arm.ey, upperR1, 0, isMale ? 0.56 : 0.46, sleevePad)
        : sleeveCoverage === 'off-shoulder'
          ? buildSleevePortion(arm.sx, arm.sy, upperR0, arm.ex, arm.ey, upperR1, 0.11, 1.02, sleevePad + 0.35)
          : sleeveCoverage === 'long'
            ? buildSleevePortion(arm.sx, arm.sy, upperR0, arm.ex, arm.ey, upperR1, 0, 1.03, sleevePad + 0.35)
            : null;

    const restForearmSleeve =
      sleeveCoverage === 'long'
        ? buildSleevePortion(arm.ex, arm.ey, lowerR0, arm.wx, arm.wy, lowerR1, -0.04, 0.92, sleevePad + 0.25)
        : sleeveCoverage === 'off-shoulder'
          ? buildSleevePortion(arm.ex, arm.ey, lowerR0, arm.wx, arm.wy, lowerR1, -0.04, 0.42, sleevePad + 0.25)
          : null;

    const armGradId = `${uid}-armSkinShade-${side}`;
    const sleeveGradId = `${uid}-sleeveShade-${side}`;
    const armOutline = `rgba(68, 28, 16, ${clamp(0.20 * shadeMult, 0.10, 0.30).toFixed(3)})`;
    const showRestForearm = !arm.isActiveGesture;

    // Solid dominant resting hand selection (ZERO translucent fading or disappearing when placing/removing hands on waist, thighs or pockets!)
    const hipW = clamp(isLeft ? rp.leftHip : rp.rightHip, 0, 1);
    const thighW = clamp(isLeft ? (rp.leftThigh ?? 0) : (rp.rightThigh ?? 0), 0, 1);
    const pocketW = clamp(isLeft ? (rp.leftPocket ?? 0) : (rp.rightPocket ?? 0), 0, 1);
    const claspedW = clamp(rp.clasped, 0, 1);
    const crossedW = clamp(rp.crossed, 0, 1);
    const totalSpecial = hipW + thighW + pocketW + claspedW + crossedW;
    const normScale = totalSpecial > 1 ? 1 / totalSpecial : 1;
    const wHip = hipW * normScale;
    const wThigh = thighW * normScale;
    const wPocket = pocketW * normScale;
    const wClasp = claspedW * normScale;
    const wCross = crossedW * normScale;
    const wRelax = Math.max(0, 1 - wHip - wThigh - wPocket - wClasp - wCross);
    const restForearmDx = arm.wx - arm.ex;
    const restForearmDy = arm.wy - arm.ey;
    const restForearmDownDeg = (Math.atan2(-restForearmDx, Math.max(10, restForearmDy)) * 180) / Math.PI;
    const smoothStep01 = (t: number) => {
      const c = clamp(t, 0, 1);
      return c * c * (3 - 2 * c);
    };

    const navelY = m.waistY + 6;
    const isBelowNavel = arm.wy >= navelY - 8;
    const activeRestHand: 'hip' | 'thigh' | 'pocket' | 'clasp' | 'cross' | 'relax' =
      wPocket >= 0.34 && wPocket >= wHip && wPocket >= wThigh && wPocket >= wClasp && wPocket >= wCross
        ? 'pocket'
        : wHip >= 0.36 && wHip >= wThigh && wHip >= wClasp && wHip >= wCross
          ? 'hip'
          : wThigh >= (isBelowNavel ? 0.36 : 0.45) && wThigh >= wClasp && wThigh >= wCross
            ? 'thigh'
            : wClasp >= 0.42 && wClasp >= wCross
              ? 'clasp'
              : wCross >= 0.38
                ? 'cross'
                : 'relax';
    const castShadowWeight = clamp(wCross + wHip * 0.8 + wThigh * 0.78 + wPocket * 0.72 + wClasp * 0.75, 0, 1);

    return (
      <g key={`arm-${part}-${side}`}>
        {part !== 'forearm-only' && (
          <>
            {/* Seamless organic bare shoulder-to-arm contour (natural deltoid taper, no detached ball silhouette) */}
            {isBareShoulder && (
              <g>
                <path
                  d={(() => {
                    const topX = isLeft ? acromionXL + 1.5 : acromionXR - 1.5;
                    const topY = (isLeft ? acromionYL : acromionYR) + 0.6;
                    const outX = isLeft ? arm.sx - upperR0 * 1.03 : arm.sx + upperR0 * 1.03;
                    const inX = isLeft ? arm.sx + upperR0 * 0.84 : arm.sx - upperR0 * 0.84;
                    const midY = arm.sy + upperR0 * 0.42;
                    const lowY = arm.sy + upperR0 * 1.18;
                    return `M${n(topX)},${n(topY)} C ${n(isLeft ? outX - 1.2 : outX + 1.2)},${n(arm.sy - upperR0 * 0.42)}, ${n(outX)},${n(midY)}, ${n(outX + (isLeft ? 1.0 : -1.0))},${n(lowY)} L ${n(inX)},${n(lowY)} C ${n(inX)},${n(midY)}, ${n(lerp(topX, inX, 0.42))},${n(arm.sy - upperR0 * 0.25)}, ${n(topX)},${n(topY)} Z`;
                  })()}
                  fill={skinColor}
                />
                <path
                  d={(() => {
                    const topX = isLeft ? acromionXL + 1.5 : acromionXR - 1.5;
                    const topY = (isLeft ? acromionYL : acromionYR) + 0.6;
                    const outX = isLeft ? arm.sx - upperR0 * 1.03 : arm.sx + upperR0 * 1.03;
                    const inX = isLeft ? arm.sx + upperR0 * 0.84 : arm.sx - upperR0 * 0.84;
                    const midY = arm.sy + upperR0 * 0.42;
                    const lowY = arm.sy + upperR0 * 1.18;
                    return `M${n(topX)},${n(topY)} C ${n(isLeft ? outX - 1.2 : outX + 1.2)},${n(arm.sy - upperR0 * 0.42)}, ${n(outX)},${n(midY)}, ${n(outX + (isLeft ? 1.0 : -1.0))},${n(lowY)} L ${n(inX)},${n(lowY)} C ${n(inX)},${n(midY)}, ${n(lerp(topX, inX, 0.42))},${n(arm.sy - upperR0 * 0.25)}, ${n(topX)},${n(topY)} Z`;
                  })()}
                  fill={`url(#${armGradId})`}
                  opacity="0.34"
                />
              </g>
            )}

            {/* Bare upper arm skin + seamless elbow joint cap (eliminates elbow separation on steep arm bends) */}
            {sleeveCoverage !== 'long' && (
              <>
                <path d={upperSkinPath} fill={skinColor} stroke={armOutline} strokeWidth="0.6" />
                <path d={upperSkinPath} fill={`url(#${armGradId})`} />
                <circle
                  cx={arm.ex.toFixed(2)}
                  cy={arm.ey.toFixed(2)}
                  r={Math.max(upperR1, lowerR0).toFixed(2)}
                  fill={skinColor}
                />
                <circle
                  cx={arm.ex.toFixed(2)}
                  cy={arm.ey.toFixed(2)}
                  r={Math.max(upperR1, lowerR0).toFixed(2)}
                  fill={`url(#${armGradId})`}
                />
              </>
            )}

            {/* Upper arm sleeve */}
            {upperSleeve && (
              <g>
                {sleeveCoverage !== 'long' && (
                  <path
                    d={upperSleeve.hemPath}
                    stroke="rgba(35, 14, 10, 0.24)"
                    strokeWidth="3.0"
                    strokeLinecap="round"
                    fill="none"
                    transform="translate(0, 1.8)"
                  />
                )}
                <path d={upperSleeve.path} fill={shirtColor} />
                {effectivePatternUrl && (
                  <path
                    d={upperSleeve.path}
                    fill={effectivePatternUrl}
                    opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.88'}
                  />
                )}
                <path d={upperSleeve.path} fill={`url(#${sleeveGradId})`} />
                {/* Seamless rounded elbow sleeve joint cap for long & off-shoulder sleeves so bending elbows never show bare skin */}
                {hasElbowSleeve && (
                  <>
                    <circle
                      cx={arm.ex.toFixed(2)}
                      cy={arm.ey.toFixed(2)}
                      r={elbowSleeveR.toFixed(2)}
                      fill={shirtColor}
                    />
                    {effectivePatternUrl && (
                      <circle
                        cx={arm.ex.toFixed(2)}
                        cy={arm.ey.toFixed(2)}
                        r={elbowSleeveR.toFixed(2)}
                        fill={effectivePatternUrl}
                        opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.88'}
                      />
                    )}
                    <circle
                      cx={arm.ex.toFixed(2)}
                      cy={arm.ey.toFixed(2)}
                      r={elbowSleeveR.toFixed(2)}
                      fill={`url(#${sleeveGradId})`}
                    />
                  </>
                )}
                {!hasElbowSleeve && (
                  <>
                    <path d={upperSleeve.hemPath} stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                    <path d={upperSleeve.hemPath} stroke="rgba(255,255,255,0.14)" strokeWidth="0.9" strokeLinecap="round" fill="none" transform="translate(0,-1.3)" />
                  </>
                )}
                {sleeveCoverage === 'off-shoulder' && (
                  <path d={upperSleeve.topHemPath} stroke="rgba(0,0,0,0.22)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                )}
              </g>
            )}
          </>
        )}

        {part !== 'upper-only' && showRestForearm && (
          <g>
            {/* Soft cast shadow when forearm rests across waist/pelvis/torso */}
            {castShadowWeight > 0.05 && (
              <path
                d={restForearmSkinPath}
                fill={`rgba(20, 8, 5, ${(0.20 * castShadowWeight).toFixed(3)})`}
                transform={`translate(${isLeft ? -1.4 : 1.4}, 3.0)`}
              />
            )}
            <path d={restForearmSkinPath} fill={skinColor} stroke={armOutline} strokeWidth="0.6" />
            <path d={restForearmSkinPath} fill={`url(#${armGradId})`} />
            {/* Bare-skin elbow inner fold shadow (only when elbow is uncovered so it never bleeds over long sleeves) */}
            {!hasElbowSleeve && (
              <ellipse
                cx={(arm.ex + (isLeft ? 2.5 : -2.5)).toFixed(2)}
                cy={arm.ey.toFixed(2)}
                rx={isMale ? '6.5' : '4.8'}
                ry={isMale ? '3.2' : '2.4'}
                fill={`rgba(56, 22, 12, ${(0.11 * shadeMult).toFixed(3)})`}
              />
            )}

            {/* Anatomically sculpted hand on waist: DORSO DA MÃO facing forward, 4 full-length proportional defined fingers resting cleanly along the waist, thumb hidden behind ("dedão escondido") */}
            {activeRestHand === 'hip' && (() => {
              const hs = (isMale ? 1.36 : 1.20) * depthScale;
              const mirrorX = isLeft ? -1 : 1;
              const hipEase = smoothStep01((wHip - 0.36) / 0.64);
              const dx = (isLeft ? (isMale ? 2.4 : 2.6) : (isMale ? -2.4 : -2.6)) * lerp(0.55, 1, hipEase);
              const targetHipRot = isLeft ? (isMale ? 4 : 6) : (isMale ? -4 : -6);
              const rot = lerp(clamp(restForearmDownDeg * 0.25, -12, 12), targetHipRot, hipEase);
              const hipCrease = `rgba(58, 22, 12, ${clamp(0.38 * shadeMult, 0.20, 0.50).toFixed(3)})`;
              const hipSoftCrease = `rgba(72, 30, 18, ${clamp(0.25 * shadeMult, 0.14, 0.36).toFixed(3)})`;
              const hipUnderShade = `rgba(54, 20, 10, ${clamp(0.22 * shadeMult, 0.12, 0.32).toFixed(3)})`;
              const hipTendonHl = `rgba(255, 250, 244, ${clamp(0.29 * shadeMult, 0.16, 0.38).toFixed(3)})`;
              const hipNailFill = 'rgba(255, 246, 240, 0.54)';
              const hipNailRim = 'rgba(84, 38, 26, 0.30)';

              // In local coords (right hand mirrorX = +1):
              //   +X = outer wrist side (from elbow), -X = inward onto the waist ("cintura"), +Y = downward
              //   Thumb wraps behind the waist completely hidden ("dedão escondido") — ZERO front thumb rendered
              //   Balanced metacarpal dorsum (~16.6u) paired with full-length proportional fingers (~17–23u) matching the avatar's hand scale
              const hDorsumPalm =
                'M 6.4,-5.0 ' +
                'C 7.6,-1.0, 7.6,3.8, 5.6,7.6 ' +
                'C 3.0,11.4, -2.0,13.0, -6.8,11.6 ' +
                'C -9.6,10.8, -10.8,6.8, -10.4,1.2 ' +
                'C -10.2,-3.8, -8.0,-6.8, -3.0,-7.0 ' +
                'C 1.2,-7.2, 4.4,-6.2, 6.4,-5.0 Z';

              // 4 larger, clearly separated, anatomically proportional fingers cascading naturally along the waist contour
              const hIndex =
                'M -8.4,-5.2 ' +
                'C -15.4,-4.4, -22.8,-2.6, -27.8,-0.6 ' +
                'C -29.6,0.2, -29.2,2.9, -27.0,3.2 ' +
                'C -21.4,3.4, -14.4,1.6, -8.4,-0.8 Z';
              const hMiddle =
                'M -9.8,-0.8 ' +
                'C -17.4,0.6, -25.4,3.0, -30.8,5.6 ' +
                'C -32.6,6.5, -31.8,9.2, -29.4,9.1 ' +
                'C -23.4,8.8, -15.8,6.0, -9.4,3.6 Z';
              const hRing =
                'M -9.0,3.8 ' +
                'C -16.0,5.4, -23.2,8.0, -28.0,10.4 ' +
                'C -29.6,11.3, -28.8,13.8, -26.6,13.6 ' +
                'C -21.0,12.8, -14.4,10.0, -8.4,7.8 Z';
              const hPinky =
                'M -7.0,8.2 ' +
                'C -12.6,9.8, -18.2,12.2, -21.8,14.2 ' +
                'C -23.2,15.1, -22.2,17.4, -20.2,17.0 ' +
                'C -15.6,15.8, -10.6,13.4, -6.0,11.4 Z';

              return (
                <g>
                  {/* Seamless pronated wrist joint cap so rotating into the waist never shows a gap */}
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.03).toFixed(2)} fill={skinColor} />
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.03).toFixed(2)} fill={`url(#${armGradId})`} opacity="0.72" />
                  <g
                    transform={`translate(${(arm.wx + dx).toFixed(1)} ${(arm.wy + 1.8).toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Soft contact shadow cast onto waist/hip fabric beneath dorsal hand & 4 fingers */}
                    <g transform={`translate(${(-worldLight.x * 1.8 * mirrorX).toFixed(1)}, 3.0)`} opacity="0.26">
                      <path d={hDorsumPalm} fill="#160704" />
                      <path d={hIndex} fill="#160704" />
                      <path d={hMiddle} fill="#160704" />
                      <path d={hRing} fill="#160704" />
                      <path d={hPinky} fill="#160704" />
                    </g>
                    {/* 4 articulated fingers resting forward/inward along the waist (thumb stays hidden behind waist) */}
                    {[hPinky, hRing, hMiddle, hIndex].map((fp, idx) => (
                      <g key={`hip-f-${idx}`}>
                        <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.68" strokeLinejoin="round" />
                        <path d={fp} fill={`url(#${armGradId})`} opacity="0.72" />
                      </g>
                    ))}
                    {/* Subtle cylindrical lower-edge contour shading on each of the 4 fingers for crisp 3D definition */}
                    <path
                      d="M -10.4,-0.2 Q -18.8,1.8 -26.8,2.7 M -11.0,3.8 Q -20.4,6.6 -29.2,8.5 M -10.0,8.0 Q -18.4,10.8 -26.4,12.9 M -7.6,11.4 Q -13.8,14.0 -20.0,16.2"
                      stroke={hipUnderShade}
                      strokeWidth="0.98"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Sculpted DORSO DA MÃO (back of hand) facing forward */}
                    <path d={hDorsumPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.66" strokeLinejoin="round" />
                    <path d={hDorsumPalm} fill={`url(#${armGradId})`} opacity="0.66" />
                    {/* Dorsal metacarpal specular dome & 3 delicate extensor tendon ridges */}
                    <ellipse cx="-1.2" cy="1.4" rx="5.6" ry="3.8" transform="rotate(-10 -1.2 1.4)" fill="rgba(255,250,244,0.20)" />
                    <path
                      d="M 2.8,-3.4 Q -2.6,-3.6 -8.2,-3.0 M 3.2,0.2 Q -2.6,0.4 -9.0,1.2 M 2.4,4.0 Q -2.4,4.6 -8.0,5.6"
                      stroke={hipTendonHl}
                      strokeWidth="1.05"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Subtle dorsal inter-tendon valley shading */}
                    <path
                      d="M 1.0,-1.5 Q -3.4,-1.5 -8.4,-0.8 M 1.0,2.4 Q -3.2,2.6 -8.2,3.4"
                      stroke={hipSoftCrease}
                      strokeWidth="0.76"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Sculpted MCP dorsal knuckle mounds where the 4 fingers begin */}
                    <ellipse cx="-8.6" cy="-3.0" rx="1.62" ry="1.15" fill={hipTendonHl} />
                    <ellipse cx="-9.6" cy="1.2" rx="1.72" ry="1.20" fill={hipTendonHl} />
                    <ellipse cx="-8.8" cy="5.6" rx="1.56" ry="1.10" fill={hipTendonHl} />
                    <ellipse cx="-6.8" cy="9.2" rx="1.30" ry="0.95" fill={hipTendonHl} />
                    {/* Ulnar wrist styloid catchlight & subtle pronation crease */}
                    <ellipse cx="4.6" cy="3.6" rx="1.70" ry="1.22" fill={hipTendonHl} opacity="0.85" />
                    <path d="M 5.4,-4.2 Q 6.4,0.8 4.8,6.0" stroke={hipSoftCrease} strokeWidth="0.68" strokeLinecap="round" fill="none" />
                    {/* Crisp inter-finger web shadows separating the 4 fingers cleanly */}
                    <path
                      d="M -9.4,-0.6 L -14.6,0.5 M -9.6,3.8 L -15.4,5.2 M -8.0,8.0 L -12.8,9.6"
                      stroke={hipCrease}
                      strokeWidth="1.00"
                      strokeLinecap="round"
                    />
                    {/* Articulated PIP (mid-joint) creases on all 4 fingers */}
                    <path
                      d="M -18.2,-3.4 L -17.4,0.4 M -20.4,1.4 L -19.2,5.6 M -18.4,6.0 L -17.4,10.0 M -14.4,10.4 L -13.2,13.6"
                      stroke={hipSoftCrease}
                      strokeWidth="0.76"
                      strokeLinecap="round"
                    />
                    {/* Delicate DIP (distal joint) micro-creases near each fingertip */}
                    <path
                      d="M -24.0,-1.6 L -23.4,1.3 M -26.4,3.8 L -25.6,7.0 M -24.0,8.6 L -23.2,11.4 M -18.4,12.4 L -17.6,15.0"
                      stroke={hipSoftCrease}
                      strokeWidth="0.56"
                      strokeLinecap="round"
                      opacity="0.80"
                    />
                    {/* Specular dorsal ridge highlights along all 4 fingers */}
                    <path
                      d="M -11.8,-3.6 Q -18.8,-2.4 -25.2,-0.5 M -13.0,0.8 Q -21.0,2.8 -28.0,5.4 M -12.0,5.2 Q -19.2,7.6 -25.4,10.2 M -9.4,9.4 Q -14.8,11.4 -19.6,13.8"
                      stroke={hipTendonHl}
                      strokeWidth="0.92"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Sculpted proportional oval fingernails on all 4 waist-resting fingertips */}
                    <ellipse cx="-27.4" cy="1.2" rx="1.85" ry="0.98" transform="rotate(-14 -27.4 1.2)" fill={hipNailFill} stroke={hipNailRim} strokeWidth="0.35" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="-30.2" cy="7.2" rx="1.98" ry="1.04" transform="rotate(-18 -30.2 7.2)" fill={hipNailFill} stroke={hipNailRim} strokeWidth="0.35" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="-27.2" cy="11.8" rx="1.80" ry="0.94" transform="rotate(-20 -27.2 11.8)" fill={hipNailFill} stroke={hipNailRim} strokeWidth="0.33" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="-20.9" cy="15.4" rx="1.46" ry="0.80" transform="rotate(-22 -20.9 15.4)" fill={hipNailFill} stroke={hipNailRim} strokeWidth="0.31" opacity={isMale ? '0.58' : '0.90'} />
                  </g>
                </g>
              );
            })()}

            {/* Anatomically sculpted overlapping resting hands (left cradled underneath, right resting gracefully on top) */}
            {activeRestHand === 'clasp' && (() => {
              const hs = (isMale ? 1.32 : 1.18) * depthScale;
              const creaseCol = `rgba(68, 28, 16, ${clamp(0.30 * shadeMult, 0.16, 0.42).toFixed(3)})`;
              const softCrease = `rgba(74, 32, 20, ${clamp(0.20 * shadeMult, 0.11, 0.30).toFixed(3)})`;
              const nailFill = 'rgba(255, 246, 240, 0.44)';
              const nailRim = 'rgba(88, 40, 28, 0.22)';
              const ridgeHl = 'rgba(255, 250, 245, 0.24)';

              if (isLeft) {
                // BOTTOM HAND (left): gently cradled across pelvis, fingers peeking gracefully from underneath the top hand
                const bPalm =
                  'M -5.5,-5.2 C -1.5,-6.2, 5.5,-5.8, 10.5,-3.6 C 12.8,-2.4, 13.5,1.8, 12.6,6.0 ' +
                  'C 11.4,9.2, 6.2,10.2, 0.8,8.6 C -3.2,7.4, -5.8,4.6, -6.2,0.5 Z';
                const bThumb =
                  'M -2.2,-4.6 C 2.2,-7.6, 8.8,-8.0, 14.0,-5.4 C 15.6,-4.5, 15.4,-2.2, 13.6,-1.6 ' +
                  'C 9.2,-1.0, 3.6,-1.4, -0.8,-1.8 Z';
                const bIndex =
                  'M 9.8,-3.5 C 14.8,-3.6, 20.6,-2.8, 24.4,-1.2 C 25.8,-0.5, 25.6,1.6, 23.8,1.9 ' +
                  'C 19.6,2.1, 14.2,1.2, 9.6,0.4 Z';
                const bMiddle =
                  'M 10.6,0.2 C 16.0,0.4, 22.0,1.4, 26.0,3.1 C 27.4,3.8, 27.1,6.0, 25.2,6.2 ' +
                  'C 20.8,6.2, 15.2,5.0, 10.2,4.0 Z';
                const bRing =
                  'M 9.6,3.8 C 14.6,4.2, 19.8,5.2, 23.2,6.8 C 24.5,7.5, 24.1,9.4, 22.3,9.5 ' +
                  'C 18.2,9.3, 13.4,8.0, 8.8,7.0 Z';
                const bPinky =
                  'M 7.4,6.8 C 11.6,7.4, 15.8,8.4, 18.6,9.8 C 19.6,10.4, 19.2,12.0, 17.6,12.0 ' +
                  'C 14.2,11.6, 10.2,10.4, 6.4,9.2 Z';
                const claspEase = smoothStep01((wClasp - 0.42) / 0.58);
                const bottomClaspRot = lerp(clamp(restForearmDownDeg * 0.45, -24, 24) + 28, 8, claspEase);
                return (
                  <g
                    transform={`translate(${(arm.wx + 1.5 * claspEase).toFixed(1)} ${(arm.wy + 1.0).toFixed(1)}) rotate(${bottomClaspRot.toFixed(2)}) scale(${hs.toFixed(3)})`}
                  >
                    {/* Soft drop shadow cast onto dress/trousers beneath the bottom hand */}
                    <g transform="translate(1.2, 2.8)" opacity="0.22">
                      <path d={bPalm} fill="#180805" />
                      <path d={bThumb} fill="#180805" />
                      <path d={bIndex} fill="#180805" />
                      <path d={bMiddle} fill="#180805" />
                      <path d={bRing} fill="#180805" />
                      <path d={bPinky} fill="#180805" />
                    </g>
                    {/* Bottom hand fingers */}
                    {[bPinky, bRing, bMiddle, bIndex, bThumb].map((fp, i) => (
                      <g key={`clasp-bf-${i}`}>
                        <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.6" strokeLinejoin="round" />
                        <path d={fp} fill={`url(#${armGradId})`} opacity="0.72" />
                      </g>
                    ))}
                    {/* Bottom hand palm/dorsum */}
                    <path d={bPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                    <path d={bPalm} fill={`url(#${armGradId})`} opacity="0.68" />
                    {/* Subtle PIP finger creases & delicate fingertip nails peeking from underneath */}
                    <path
                      d="M 18.0,-2.4 L 17.6,0.9 M 19.4,1.3 L 18.8,4.9 M 17.2,5.0 L 16.6,8.2"
                      stroke={softCrease}
                      strokeWidth="0.72"
                      strokeLinecap="round"
                    />
                    <ellipse cx="24.0" cy="0.3" rx="1.7" ry="1.05" transform="rotate(14 24.0 0.3)" fill={nailFill} stroke={nailRim} strokeWidth="0.35" />
                    <ellipse cx="25.5" cy="4.6" rx="1.8" ry="1.1" transform="rotate(16 25.5 4.6)" fill={nailFill} stroke={nailRim} strokeWidth="0.35" />
                    <ellipse cx="22.7" cy="8.1" rx="1.55" ry="0.95" transform="rotate(16 22.7 8.1)" fill={nailFill} stroke={nailRim} strokeWidth="0.35" />
                    {/* Ambient contact shadow cast onto the bottom hand by the overlapping top hand */}
                    <ellipse cx="7.5" cy="1.5" rx="8.8" ry="6.0" fill="rgba(36, 12, 6, 0.24)" />
                  </g>
                );
              }

              // TOP HAND (right): draped gracefully ON TOP of the left hand & wrist with articulated fingers, thumb, knuckles & nails
              const tPalm =
                'M 5.8,-5.4 C 1.2,-6.4, -5.8,-5.8, -10.8,-3.4 C -13.0,-2.2, -13.8,2.2, -12.8,6.6 ' +
                'C -11.4,9.8, -6.0,10.6, -0.4,8.8 C 3.4,7.6, 6.0,4.8, 6.4,0.4 Z';
              const tThumb =
                'M 2.4,-4.8 C -2.2,-8.0, -9.2,-8.4, -14.8,-5.4 C -16.4,-4.4, -16.0,-2.0, -14.0,-1.5 ' +
                'C -9.6,-0.9, -3.8,-1.4, 0.8,-2.0 Z';
              const tIndex =
                'M -9.8,-3.3 C -15.2,-3.4, -21.2,-2.2, -25.0,-0.4 C -26.5,0.4, -26.2,2.6, -24.2,2.8 ' +
                'C -19.8,2.8, -14.4,1.6, -9.6,0.6 Z';
              const tMiddle =
                'M -10.6,0.4 C -16.4,0.7, -22.6,2.0, -26.8,3.9 C -28.2,4.7, -27.8,7.0, -25.8,7.1 ' +
                'C -21.2,7.0, -15.4,5.4, -10.2,4.2 Z';
              const tRing =
                'M -9.8,4.0 C -15.0,4.5, -20.4,5.8, -23.8,7.6 C -25.0,8.4, -24.6,10.4, -22.7,10.4 ' +
                'C -18.5,10.0, -13.6,8.4, -8.8,7.2 Z';
              const tPinky =
                'M -7.6,7.0 C -11.8,7.7, -16.2,9.0, -19.0,10.6 C -20.0,11.3, -19.5,13.0, -17.8,12.9 ' +
                'C -14.4,12.4, -10.4,10.8, -6.4,9.4 Z';

              const claspEase = smoothStep01((wClasp - 0.42) / 0.58);
              const topClaspRot = lerp(clamp(restForearmDownDeg * 0.45, -24, 24) - 28, -9, claspEase);
              return (
                <g
                  transform={`translate(${(arm.wx - 1.2 * claspEase).toFixed(1)} ${(arm.wy + 0.5).toFixed(1)}) rotate(${topClaspRot.toFixed(2)}) scale(${hs.toFixed(3)})`}
                >
                  {/* Crisp soft inter-hand contact shadow separating top hand clearly from bottom hand */}
                  <g transform="translate(-1.3, 2.9)" opacity="0.30">
                    <path d={tPalm} fill="#1A0805" />
                    <path d={tThumb} fill="#1A0805" />
                    <path d={tIndex} fill="#1A0805" />
                    <path d={tMiddle} fill="#1A0805" />
                    <path d={tRing} fill="#1A0805" />
                    <path d={tPinky} fill="#1A0805" />
                  </g>

                  {/* Articulated curved fingers resting over the back of the left hand */}
                  {[tPinky, tRing, tMiddle, tIndex, tThumb].map((fp, i) => (
                    <g key={`clasp-tf-${i}`}>
                      <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.64" strokeLinejoin="round" />
                      <path d={fp} fill={`url(#${armGradId})`} opacity="0.68" />
                    </g>
                  ))}

                  {/* Sculpted dorsal hand / back of palm */}
                  <path d={tPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.66" strokeLinejoin="round" />
                  <path d={tPalm} fill={`url(#${armGradId})`} opacity="0.62" />

                  {/* Warm dorsal specular dome & delicate metacarpal tendon highlights */}
                  <ellipse cx="-2.2" cy="0.2" rx="6.4" ry="4.6" transform="rotate(-10 -2.2 0.2)" fill="rgba(255,250,244,0.18)" />
                  <path
                    d="M 1.2,-2.2 Q -4.2,-2.4 -9.4,-1.8 M 1.6,0.6 Q -4.4,1.2 -10.2,1.8 M 0.8,3.4 Q -4.2,4.4 -9.4,5.2"
                    stroke={ridgeHl}
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Subtle valley shading between tendons */}
                  <path
                    d="M -0.8,-0.8 Q -5.0,-0.5 -9.5,0.2 M -0.6,2.2 Q -4.8,2.8 -9.2,3.6"
                    stroke={softCrease}
                    strokeWidth="0.85"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Soft sculpted knuckle mounds along the MCP ridge */}
                  <ellipse cx="-10.2" cy="-1.6" rx="1.65" ry="1.2" fill={ridgeHl} />
                  <ellipse cx="-11.0" cy="2.0" rx="1.75" ry="1.25" fill={ridgeHl} />
                  <ellipse cx="-10.2" cy="5.4" rx="1.6" ry="1.15" fill={ridgeHl} />
                  <ellipse cx="-8.2" cy="8.2" rx="1.35" ry="1.0" fill={ridgeHl} />

                  {/* Inter-finger web shadows & anatomical PIP joint creases */}
                  <path
                    d="M -11.4,0.6 L -14.2,1.1 M -11.6,4.2 L -14.4,4.8 M -10.2,7.3 L -12.6,8.0"
                    stroke={creaseCol}
                    strokeWidth="0.95"
                    strokeLinecap="round"
                  />
                  <path
                    d="M -18.2,-2.0 L -17.6,1.4 M -19.8,1.9 L -19.0,5.6 M -17.6,5.6 L -16.8,9.0 M -13.6,8.8 L -12.8,11.6 M -8.6,-6.8 L -8.2,-3.6"
                    stroke={softCrease}
                    strokeWidth="0.78"
                    strokeLinecap="round"
                  />

                  {/* Specular cylindrical ridge highlights along each finger & thumb */}
                  <path
                    d="M -13.2,-1.7 Q -18.2,-1.3 -22.2,-0.2 M -14.0,1.9 Q -19.4,2.8 -23.8,4.2 M -12.8,5.4 Q -17.4,6.4 -21.0,7.7 M -4.2,-6.0 Q -8.8,-6.4 -12.4,-4.8"
                    stroke={ridgeHl}
                    strokeWidth="0.95"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Delicate oval fingernails on fingertips & thumb */}
                  <ellipse cx="-14.4" cy="-3.5" rx="1.7" ry="1.1" transform="rotate(-22 -14.4 -3.5)" fill={nailFill} stroke={nailRim} strokeWidth="0.38" />
                  <ellipse cx="-24.6" cy="1.2" rx="1.75" ry="1.05" transform="rotate(-16 -24.6 1.2)" fill={nailFill} stroke={nailRim} strokeWidth="0.38" />
                  <ellipse cx="-26.1" cy="5.5" rx="1.85" ry="1.1" transform="rotate(-18 -26.1 5.5)" fill={nailFill} stroke={nailRim} strokeWidth="0.38" />
                  <ellipse cx="-23.2" cy="9.0" rx="1.6" ry="0.98" transform="rotate(-18 -23.2 9.0)" fill={nailFill} stroke={nailRim} strokeWidth="0.38" />
                  <ellipse cx="-18.2" cy="11.7" rx="1.3" ry="0.82" transform="rotate(-20 -18.2 11.7)" fill={nailFill} stroke={nailRim} strokeWidth="0.35" />

                  {/* Subtle wrist ulna bone highlight & wrist crease */}
                  <ellipse cx="3.8" cy="-2.0" rx="2.0" ry="1.4" fill="rgba(255,250,244,0.20)" />
                  <path d="M 4.6,-4.2 Q 5.4,0.2 4.4,4.8" stroke={softCrease} strokeWidth="0.72" strokeLinecap="round" fill="none" />
                </g>
              );
            })()}

            {/* Anatomically sculpted crossed-arms resting hand wrapping around opposite bicep/sleeve with 4 distinct fingers & tucked thumb */}
            {activeRestHand === 'cross' && (() => {
              const hs = (isMale ? 1.28 : 1.18) * depthScale;
              const mirrorX = isLeft ? 1 : -1;
              const crossEase = smoothStep01((wCross - 0.38) / 0.62);
              const crossRot = isLeft ? lerp(-24, -12, crossEase) : lerp(24, 12, crossEase);
              const cCrease = `rgba(62, 24, 14, ${clamp(0.34 * shadeMult, 0.18, 0.46).toFixed(3)})`;
              const cSoftCrease = `rgba(74, 32, 20, ${clamp(0.24 * shadeMult, 0.12, 0.34).toFixed(3)})`;
              const cTendonHl = `rgba(255, 250, 244, ${clamp(0.28 * shadeMult, 0.16, 0.38).toFixed(3)})`;
              const cNailFill = 'rgba(255, 246, 240, 0.50)';
              const cNailRim = 'rgba(86, 38, 26, 0.28)';

              // Local coords (left hand mirrorX = +1, extending rightward onto right bicep):
              //   -X = wrist arrival from forearm, +X = fingertips wrapping gently around opposite upper arm
              const cPalm =
                'M -6.4,-5.4 ' +
                'C -2.0,-7.0, 4.4,-7.0, 9.8,-5.2 ' +
                'C 12.2,-4.2, 13.0,0.4, 12.2,5.6 ' +
                'C 11.2,9.2, 6.2,10.6, 0.4,9.2 ' +
                'C -3.8,8.2, -6.4,5.4, -6.8,0.6 Z';
              const cThumb =
                'M -2.4,-5.2 ' +
                'C 2.0,-8.6, 8.6,-9.4, 14.0,-7.2 ' +
                'C 15.8,-6.4, 15.6,-3.8, 13.6,-3.2 ' +
                'C 9.0,-2.4, 3.6,-2.6, -1.0,-2.4 Z';
              const cIndex =
                'M 9.6,-4.6 ' +
                'C 15.2,-4.6, 21.4,-3.4, 25.4,-1.4 ' +
                'C 27.0,-0.6, 26.6,2.0, 24.4,2.2 ' +
                'C 19.8,2.2, 14.2,0.8, 9.4,-0.2 Z';
              const cMiddle =
                'M 10.6,-0.2 ' +
                'C 16.6,0.2, 23.0,1.6, 27.2,3.8 ' +
                'C 28.8,4.6, 28.2,7.2, 26.0,7.2 ' +
                'C 21.2,7.0, 15.4,5.4, 10.2,4.0 Z';
              const cRing =
                'M 9.6,4.0 ' +
                'C 15.2,4.6, 20.8,6.0, 24.4,8.0 ' +
                'C 25.8,8.9, 25.2,11.2, 23.0,11.1 ' +
                'C 18.6,10.6, 13.6,8.8, 8.8,7.4 Z';
              const cPinky =
                'M 7.2,7.4 ' +
                'C 11.8,8.2, 16.4,9.6, 19.4,11.4 ' +
                'C 20.6,12.2, 19.9,14.2, 18.0,14.0 ' +
                'C 14.4,13.4, 10.2,11.6, 6.0,10.0 Z';

              return (
                <g>
                  {/* Seamless wrist joint cap bridging forearm & crossed hand */}
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.02).toFixed(2)} fill={skinColor} />
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.02).toFixed(2)} fill={`url(#${armGradId})`} opacity="0.72" />
                  <g
                    transform={`translate(${(arm.wx + (isLeft ? 2.4 : -2.4)).toFixed(1)} ${(arm.wy + 0.6).toFixed(1)}) rotate(${crossRot.toFixed(2)}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Soft contact shadow cast onto opposite sleeve/arm */}
                    <g transform={`translate(${(-worldLight.x * 1.5 * mirrorX).toFixed(1)}, 2.6)`} opacity="0.24">
                      <path d={cPalm} fill="#160704" />
                      <path d={cThumb} fill="#160704" />
                      <path d={cIndex} fill="#160704" />
                      <path d={cMiddle} fill="#160704" />
                      <path d={cRing} fill="#160704" />
                      <path d={cPinky} fill="#160704" />
                    </g>
                    {/* 4 articulated fingers + radial thumb curving gracefully around opposite arm */}
                    {[cPinky, cRing, cMiddle, cIndex, cThumb].map((fp, idx) => (
                      <g key={`cross-f-${idx}`}>
                        <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.64" strokeLinejoin="round" />
                        <path d={fp} fill={`url(#${armGradId})`} opacity="0.70" />
                      </g>
                    ))}
                    {/* Sculpted dorsal hand / back of palm */}
                    <path d={cPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.64" strokeLinejoin="round" />
                    <path d={cPalm} fill={`url(#${armGradId})`} opacity="0.64" />
                    {/* Dorsal catchlight & metacarpal extensor tendon highlights */}
                    <ellipse cx="1.8" cy="1.2" rx="6.0" ry="4.2" transform="rotate(8 1.8 1.2)" fill="rgba(255,250,244,0.19)" />
                    <path
                      d="M -1.6,-2.4 Q 3.6,-2.6 9.0,-2.0 M -1.8,1.0 Q 3.8,1.4 9.6,2.0 M -1.0,4.2 Q 3.6,5.0 8.6,5.8"
                      stroke={cTendonHl}
                      strokeWidth="1.0"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Inter-finger web shadows & anatomical PIP joint creases */}
                    <path
                      d="M 10.6,-0.2 L 14.6,0.4 M 10.8,3.8 L 14.8,4.6 M 9.4,7.4 L 13.0,8.2"
                      stroke={cCrease}
                      strokeWidth="0.96"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 18.2,-3.2 L 17.6,0.4 M 19.6,1.4 L 18.8,5.4 M 17.4,5.6 L 16.6,9.2 M 13.6,9.0 L 12.8,12.0 M 8.2,-8.0 L 7.8,-4.6"
                      stroke={cSoftCrease}
                      strokeWidth="0.74"
                      strokeLinecap="round"
                    />
                    {/* Subtle dorsal finger ridge highlights */}
                    <path
                      d="M 12.8,-3.0 Q 18.4,-2.4 23.0,-0.8 M 13.8,1.4 Q 19.6,2.6 24.4,4.4 M 12.6,5.4 Q 17.8,6.6 21.8,8.4"
                      stroke={cTendonHl}
                      strokeWidth="0.90"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Proportional oval fingernails on fingertips & thumb */}
                    <ellipse cx="13.8" cy="-5.2" rx="1.65" ry="0.98" transform="rotate(18 13.8 -5.2)" fill={cNailFill} stroke={cNailRim} strokeWidth="0.34" opacity={isMale ? '0.62' : '0.92'} />
                    <ellipse cx="24.8" cy="0.3" rx="1.72" ry="0.98" transform="rotate(14 24.8 0.3)" fill={cNailFill} stroke={cNailRim} strokeWidth="0.34" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="26.4" cy="5.4" rx="1.82" ry="1.02" transform="rotate(16 26.4 5.4)" fill={cNailFill} stroke={cNailRim} strokeWidth="0.34" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="23.4" cy="9.5" rx="1.60" ry="0.90" transform="rotate(16 23.4 9.5)" fill={cNailFill} stroke={cNailRim} strokeWidth="0.32" opacity={isMale ? '0.60' : '0.92'} />
                    <ellipse cx="18.3" cy="12.6" rx="1.32" ry="0.78" transform="rotate(18 18.3 12.6)" fill={cNailFill} stroke={cNailRim} strokeWidth="0.30" opacity={isMale ? '0.58' : '0.88'} />
                  </g>
                </g>
              );
            })()}

            {/* Anatomically sculpted front-facing DORSAL hand ("dorso da mão") resting palm-down across the top of the thigh */}
            {activeRestHand === 'thigh' && (() => {
              const thighEase = smoothStep01((wThigh - 0.36) / 0.64);
              const navelDescentT = smoothStep01((arm.wy - (navelY - 8)) / 62);
              const relaxBaseScale = isMale ? 1.34 : 1.18;
              const thighBaseScale = isMale ? 1.32 : 1.16;
              const hs = lerp(relaxBaseScale, thighBaseScale, thighEase) * depthScale;
              const mirrorX = isLeft ? 1 : -1;
              const incomingAngle = clamp(restForearmDownDeg * 0.68, -22, 22);
              const targetThighTilt = isLeft ? -8.5 : 8.5;
              const handTilt = lerp(incomingAngle, targetThighTilt, thighEase);
              const handOffsetX = lerp(0, isLeft ? 2.4 : -2.4, thighEase);
              const dorsalScaleX = hs * mirrorX;
              const creaseCol = `rgba(64, 26, 15, ${clamp(0.32 * shadeMult, 0.16, 0.44).toFixed(3)})`;
              const softCrease = `rgba(74, 32, 20, ${clamp(0.22 * shadeMult, 0.12, 0.32).toFixed(3)})`;
              const valleyCol = `rgba(68, 28, 16, ${clamp(0.18 * shadeMult, 0.10, 0.28).toFixed(3)})`;
              const nailFill = 'rgba(255, 246, 240, 0.50)';
              const nailRim = 'rgba(88, 40, 28, 0.24)';
              const ridgeHl = 'rgba(255, 250, 244, 0.28)';

              // In local coords (left hand mirrorX = +1, palm-down facing viewer as full DORSO DA MÃO):
              //   -X = outer ulnar/pinky edge
              //   +X = inner medial radial/thumb edge (pointing inward across top of thigh)
              //   +Y = downward/forward over the front contour of the thigh

              // Broad sculpted metacarpal dorsum resting flat & softly arched on top of the thigh
              const dorsalThighPalm =
                'M -8.6,-3.8 ' +
                'C -10.8,2.2, -11.4,10.2, -10.0,17.4 ' +
                'C -8.6,20.8, -3.6,22.2, 1.8,21.8 ' +
                'C 6.8,21.4, 9.6,19.4, 10.2,15.6 ' +
                'C 10.8,9.8, 9.8,2.6, 8.2,-3.8 Z';

              // 4 distinct proportional dorsal fingers draping softly forward/downward over the thigh
              const dorsalPinky =
                'M -9.8,15.6 ' +
                'C -10.8,21.0, -10.6,26.8, -8.8,31.2 ' +
                'C -7.8,33.2, -5.6,33.0, -5.0,30.6 ' +
                'C -4.6,26.6, -5.2,21.6, -5.6,16.8 Z';
              const dorsalRing =
                'M -5.8,17.4 ' +
                'C -6.4,24.2, -6.0,31.8, -4.0,37.0 ' +
                'C -3.0,39.2, -0.4,39.0, 0.2,36.2 ' +
                'C 0.6,31.4, -0.2,24.6, -1.0,18.2 Z';
              const dorsalMiddle =
                'M -1.0,18.2 ' +
                'C -1.2,25.8, -0.6,34.4, 1.6,39.8 ' +
                'C 2.8,42.0, 5.4,41.6, 5.8,38.8 ' +
                'C 6.0,33.6, 5.0,25.8, 4.0,18.4 Z';
              const dorsalIndex =
                'M 4.0,17.4 ' +
                'C 4.2,24.6, 5.2,31.8, 7.2,36.8 ' +
                'C 8.2,38.8, 10.6,38.0, 10.8,35.4 ' +
                'C 10.8,30.6, 9.6,23.8, 8.6,16.8 Z';

              // Thumb naturally tucked inward along/behind the medial radial edge (palm-down dorsal view)
              const tuckedThumb =
                'M 7.8,0.8 ' +
                'C 11.4,4.2, 13.8,9.4, 14.0,15.2 ' +
                'C 14.0,18.8, 12.6,21.6, 10.6,21.4 ' +
                'C 9.4,21.2, 9.0,18.2, 9.2,14.8 ' +
                'C 9.2,10.6, 8.2,6.4, 6.8,3.2 Z';

              const shadowShiftX = clamp(-worldLight.x * 1.8 * mirrorX, -2.2, 2.2);
              const shadowShiftY = clamp(-worldLight.y * 1.4 + 2.6, 1.4, 4.0);

              return (
                <g>
                  {/* Seamless wrist joint cap preventing any step/pinch while transitioning onto the thigh */}
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.03).toFixed(2)} fill={skinColor} />
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.03).toFixed(2)} fill={`url(#${armGradId})`} opacity="0.72" />
                  <g
                    transform={`translate(${(arm.wx + handOffsetX).toFixed(1)} ${(arm.wy + 1.0).toFixed(1)}) rotate(${handTilt.toFixed(2)}) scale(${dorsalScaleX.toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Soft contact shadow resting directly underneath the palm-down dorsal hand on the thigh */}
                    <g transform={`translate(${shadowShiftX.toFixed(1)}, ${shadowShiftY.toFixed(1)})`} opacity={(0.24 + effBodyShadow * 0.16).toFixed(3)}>
                      <path d={tuckedThumb} fill="#140704" />
                      <path d={dorsalThighPalm} fill="#140704" />
                      <path d={dorsalPinky} fill="#140704" />
                      <path d={dorsalRing} fill="#140704" />
                      <path d={dorsalMiddle} fill="#140704" />
                      <path d={dorsalIndex} fill="#140704" />
                    </g>

                    {/* Medial thumb naturally tucked beside/slightly behind the radial edge of the dorsal hand */}
                    <path d={tuckedThumb} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                    <path d={tuckedThumb} fill={`url(#${armGradId})`} opacity="0.78" />
                    <path d="M 9.6,13.6 Q 11.6,13.0 13.4,13.8" stroke={softCrease} strokeWidth="0.64" strokeLinecap="round" fill="none" />

                    {/* 4 distinct proportional dorsal fingers draping softly down over the thigh */}
                    {[dorsalPinky, dorsalRing, dorsalMiddle, dorsalIndex].map((fp, idx) => (
                      <g key={`thigh-dorsal-f-${idx}`}>
                        <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                        <path d={fp} fill={`url(#${armGradId})`} opacity={idx === 2 || idx === 3 ? '0.68' : '0.76'} />
                      </g>
                    ))}

                    {/* Front-facing dorsal back-of-hand (dorso da mão) metacarpal plate */}
                    <path d={dorsalThighPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.66" strokeLinejoin="round" />
                    <path d={dorsalThighPalm} fill={`url(#${armGradId})`} opacity="0.70" />

                    {/* Warm dorsal dome highlight facing upward/forward */}
                    <ellipse
                      cx={(worldLight.x * mirrorX * 1.4).toFixed(1)}
                      cy="8.6"
                      rx="6.6"
                      ry="8.2"
                      fill="rgba(255, 250, 244, 0.20)"
                      opacity={(0.76 + 0.24 * navelDescentT).toFixed(2)}
                    />

                    {/* Subtle inter-tendon valley shading & 3 extensor tendon ridge highlights */}
                    <path
                      d="M -3.4,1.8 C -3.6,7.6, -3.4,13.2, -3.0,17.2 M 1.6,1.6 C 1.8,7.4, 2.0,13.0, 2.2,17.6 M 6.0,2.4 C 6.4,7.8, 6.8,12.8, 6.8,16.6"
                      stroke={valleyCol}
                      strokeWidth="1.05"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M -5.8,2.6 C -6.4,8.0, -6.6,13.0, -6.4,17.0 M -1.0,2.2 C -1.0,7.8, -0.8,13.2, -0.6,17.8 M 3.8,2.4 C 4.2,7.8, 4.6,13.0, 5.0,17.4"
                      stroke={ridgeHl}
                      strokeWidth="1.15"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* 4 sculpted MCP dorsal knuckle mounds across the front edge of the hand */}
                    <ellipse cx="-7.6" cy="17.2" rx="1.65" ry="1.12" fill={ridgeHl} />
                    <ellipse cx="-3.1" cy="18.6" rx="1.85" ry="1.22" fill={ridgeHl} />
                    <ellipse cx="1.8" cy="19.0" rx="1.95" ry="1.28" fill={ridgeHl} />
                    <ellipse cx="6.5" cy="18.0" rx="1.80" ry="1.18" fill={ridgeHl} />

                    {/* Inter-finger web shadows separating all 4 fingers cleanly */}
                    <path
                      d="M -5.5,18.0 L -5.2,23.2 M -0.7,19.0 L -0.4,24.4 M 4.1,18.6 L 4.6,23.8"
                      stroke={creaseCol}
                      strokeWidth="0.92"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Subtle dorsal PIP & DIP joint creases across each finger */}
                    <path
                      d="M -10.0,24.4 L -5.6,24.2 M -5.8,28.4 L -0.6,28.2 M -0.8,29.8 L 5.0,29.6 M 4.6,27.8 L 9.8,27.4"
                      stroke={softCrease}
                      strokeWidth="0.72"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -9.8,28.8 L -6.0,28.6 M -5.0,33.6 L -0.4,33.4 M 0.4,35.6 L 5.2,35.2 M 5.8,33.0 L 10.0,32.6"
                      stroke={softCrease}
                      strokeWidth="0.58"
                      strokeLinecap="round"
                      opacity="0.82"
                    />

                    {/* Dorsal specular highlights along the back of each finger */}
                    <path
                      d="M -7.6,19.6 L -7.0,29.4 M -3.2,20.8 L -2.2,34.4 M 1.8,21.2 L 3.4,36.8 M 6.6,20.2 L 8.4,33.6"
                      stroke={ridgeHl}
                      strokeWidth="0.92"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Proportional oval fingernails clearly visible along the front dorsal fingertips */}
                    <ellipse cx="-6.9" cy="31.2" rx={isMale ? '1.10' : '1.02'} ry={isMale ? '1.42' : '1.56'} transform="rotate(-10 -6.9 31.2)" fill={nailFill} stroke={nailRim} strokeWidth="0.32" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="-2.0" cy="36.8" rx={isMale ? '1.24' : '1.16'} ry={isMale ? '1.62' : '1.78'} transform="rotate(-9 -2.0 36.8)" fill={nailFill} stroke={nailRim} strokeWidth="0.34" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="3.6" cy="39.4" rx={isMale ? '1.30' : '1.22'} ry={isMale ? '1.70' : '1.86'} transform="rotate(-8 3.6 39.4)" fill={nailFill} stroke={nailRim} strokeWidth="0.34" opacity={isMale ? '0.62' : '0.94'} />
                    <ellipse cx="8.9" cy="36.0" rx={isMale ? '1.18' : '1.10'} ry={isMale ? '1.54' : '1.70'} transform="rotate(-10 8.9 36.0)" fill={nailFill} stroke={nailRim} strokeWidth="0.32" opacity={isMale ? '0.62' : '0.94'} />

                    {/* Subtle ulnar wrist styloid catchlight & dorsal skin fold */}
                    <ellipse cx="-5.6" cy="-0.4" rx="2.0" ry="1.25" fill="rgba(255,250,244,0.22)" />
                    <path d="M -7.4,-1.8 Q 0.0,0.0 7.0,-1.8" stroke={softCrease} strokeWidth="0.68" strokeLinecap="round" fill="none" />
                  </g>
                </g>
              );
            })()}

            {/* Hand tucked cleanly inside pocket: pronated wrist ("girando o pulso"), sculpted dorsal hand ("dorso no bolso") sliding under the pocket welt & connected radial thumb hooked outside */}
            {activeRestHand === 'pocket' && (() => {
              const hs = (isMale ? 1.28 : 1.14) * depthScale;
              const mirrorX = isLeft ? 1 : -1;
              const isHoodiePkt = clothingStyle === 'hoodie';
              const resolvedBottomForLip = resolveBottomStyle(bottomStyle, clothingStyle, !isMale);
              const defaultLipBottomHex =
                resolvedBottomForLip === 'legging'
                  ? '#1D2430'
                  : resolvedBottomForLip === 'sport-shorts'
                    ? '#1E293B'
                    : resolvedBottomForLip === 'tailored'
                      ? '#262E3D'
                      : '#2A3F5F';
              const pocketClothBase =
                isHoodiePkt || isDressStyle ? shirtColor : (pantsColor || defaultLipBottomHex);
              const pocketLipFill = adjustColor(pocketClothBase, -6);
              const pocketLipHighlight = adjustColor(pocketClothBase, 16);
              const pocketLipShadow = adjustColor(pocketClothBase, -44);
              const isJeansLip = !isHoodiePkt && !isDressStyle && resolvedBottomForLip === 'jeans';
              const jeansStitchColor = mixHex(pocketClothBase, '#D4A574', 0.56);

              // Exact forearm arrival vector so the wrist pronates smoothly with ZERO anatomical break/kink
              const fDx = arm.wx - arm.ex;
              const fDy = arm.wy - arm.ey;
              const fLen = Math.max(10, Math.hypot(fDx, fDy));
              const fUx = fDx / fLen;
              const fUy = fDy / fLen;
              const forearmDownDeg = (Math.atan2(-fDx, Math.max(8, fDy)) * 180) / Math.PI;
              // Gentle ergonomic pronation turn into the pocket interior (turning dorso da mão forward/outward)
              const wristPronationRot = isHoodiePkt
                ? clamp(forearmDownDeg * 0.84, -74, 74)
                : forearmDownDeg * 0.78 + (isLeft ? -4.5 : 4.5);
              // Pocket welt sits at the garment's real cut angle, anchored right across the mid-dorsal knuckle arch
              const pocketWeltRot = isHoodiePkt ? (isLeft ? 20 : -20) : (isLeft ? -24 : 24);
              const weltCenterX = arm.wx + fUx * (isHoodiePkt ? 7.2 : 6.4) * hs;
              const weltCenterY = arm.wy + fUy * (isHoodiePkt ? 7.2 : 6.4) * hs;

              const nailFill = 'rgba(255, 246, 240, 0.46)';
              const nailRim = 'rgba(88, 40, 28, 0.25)';
              const thumbCrease = `rgba(66, 26, 15, ${clamp(0.32 * shadeMult, 0.16, 0.44).toFixed(3)})`;
              const softDorsalCrease = `rgba(66, 26, 15, ${clamp(0.24 * shadeMult, 0.12, 0.34).toFixed(3)})`;
              const dorsalTendonHl = `rgba(255, 250, 244, ${clamp(0.26 * shadeMult, 0.14, 0.34).toFixed(3)})`;

              // Sculpted pronated wrist -> dorsal back of hand ("dorso da mão") tapering into the pocket mouth
              // Outer ulnar side (-x) shows subtle styloid bone bump; dorsal metacarpal arch widens gently before entering pocket
              const dorsalHandPath =
                'M -6.8,-5.2 C -7.8,-2.0 -8.4,0.4 -8.0,2.2 C -9.2,5.6 -9.4,10.2 -8.4,14.8 ' +
                'C -5.2,17.2 4.6,17.4 8.2,14.6 C 9.4,10.2 9.4,5.4 8.2,1.6 C 7.6,-0.6 7.4,-2.8 6.8,-5.2 Z';

              // Curved cloth pocket opening flap that overlaps right over the dorsal knuckle arch so the 4 fingers sit cleanly inside
              const pocketLipBand = isHoodiePkt
                ? 'M -11.6,-1.6 Q 0.4,3.4 12.2,-1.0 L 13.8,11.0 Q 0.4,15.2 -12.8,10.4 Z'
                : 'M -13.6,-1.8 Q 0.4,4.2 14.2,-1.2 L 15.4,12.2 Q 0.4,16.8 -14.4,11.4 Z';
              const pocketMouthArc = isHoodiePkt
                ? 'M -11.6,-1.6 Q 0.4,3.4 12.2,-1.0'
                : 'M -13.6,-1.8 Q 0.4,4.2 14.2,-1.2';

              // Connected radial thumb emerging smoothly from the wrist/snuffbox (+x radial side) & hooking relaxed over the pocket rim
              const hookedThumbPath = isHoodiePkt
                ? 'M 4.4,-0.8 C 8.4,0.8 12.4,4.4 13.0,9.6 C 13.4,13.4 11.8,16.6 9.4,17.6 ' +
                  'C 7.2,18.2 5.4,16.6 5.2,13.8 C 5.0,10.8 5.4,7.4 4.2,4.4 C 3.4,2.4 3.4,0.6 4.4,-0.8 Z'
                : 'M 4.8,-1.4 C 9.6,0.8 14.2,5.0 14.8,11.0 C 15.2,15.2 13.4,18.8 10.6,20.0 ' +
                  'C 8.2,20.8 5.8,19.0 5.6,15.8 C 5.4,12.0 6.0,8.2 4.6,4.8 C 3.8,2.6 3.6,0.2 4.8,-1.4 Z';

              return (
                <g>
                  {/* Seamless pronated wrist joint cap uniting forearm & rotated dorsal hand with zero step/pinch */}
                  <circle
                    cx={arm.wx.toFixed(2)}
                    cy={arm.wy.toFixed(2)}
                    r={(lowerR1 * 1.04).toFixed(2)}
                    fill={skinColor}
                  />
                  <circle
                    cx={arm.wx.toFixed(2)}
                    cy={arm.wy.toFixed(2)}
                    r={(lowerR1 * 1.04).toFixed(2)}
                    fill={`url(#${armGradId})`}
                    opacity="0.72"
                  />

                  {/* Layer 1: Pronated Wrist + Sculpted Dorso da Mão (back of hand) rotating smoothly into the pocket */}
                  <g
                    transform={`translate(${arm.wx.toFixed(1)} ${arm.wy.toFixed(1)}) rotate(${wristPronationRot.toFixed(2)}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    <path d={dorsalHandPath} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                    <path d={dorsalHandPath} fill={`url(#${armGradId})`} opacity="0.72" />

                    {/* Subtle ulnar styloid bone catchlight (outer wrist bump) & pronation wrist-turn crease ("girando o pulso") */}
                    <ellipse cx="-6.2" cy="0.2" rx="1.75" ry="2.4" transform="rotate(-10 -6.2 0.2)" fill={dorsalTendonHl} />
                    <path
                      d="M -6.4,-2.0 Q -0.4,0.8 6.2,-0.6"
                      stroke={softDorsalCrease}
                      strokeWidth="0.82"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M -5.2,-3.8 Q 0.4,-1.4 5.6,-2.4"
                      stroke={softDorsalCrease}
                      strokeWidth="0.65"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.7"
                    />

                    {/* Sculpted dorsal dome highlight & 3 delicate metacarpal extensor tendons ("dorso da mão") */}
                    <ellipse cx="-0.6" cy="5.8" rx="5.8" ry="3.8" fill="rgba(255, 250, 244, 0.16)" />
                    <path
                      d="M -3.4,0.8 Q -4.6,5.8 -5.4,11.8 M -0.4,0.6 Q -0.6,5.8 -0.8,12.2 M 2.6,1.0 Q 3.4,5.8 3.8,11.6"
                      stroke={dorsalTendonHl}
                      strokeWidth="1.05"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Delicate inter-tendon dorsal valleys */}
                    <path
                      d="M -2.0,2.4 Q -2.6,6.8 -3.2,11.6 M 1.1,2.4 Q 1.4,6.8 1.6,11.6"
                      stroke={softDorsalCrease}
                      strokeWidth="0.75"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Soft anatomical knuckle-arch shadow sliding under the pocket lip */}
                    <path
                      d="M -7.6,10.4 Q 0.0,12.6 7.8,10.2"
                      stroke={thumbCrease}
                      strokeWidth="1.35"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.48"
                    />
                  </g>

                  {/* Layer 2: Overlapping Garment Pocket Welt & Interior Slit Shadow (aligned to garment cut) */}
                  <g
                    transform={`translate(${weltCenterX.toFixed(1)} ${weltCenterY.toFixed(1)}) rotate(${pocketWeltRot}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Dark recessed pocket-interior shadow just behind the cloth edge */}
                    <path
                      d={pocketMouthArc}
                      fill="none"
                      stroke="rgba(6, 9, 18, 0.64)"
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      transform="translate(0, -0.8)"
                    />

                    {/* Overlapping pocket fabric welt covering the tucked dorsal knuckles & fingers smoothly */}
                    <path d={pocketLipBand} fill={pocketLipFill} />
                    <path
                      d={pocketLipBand}
                      fill={`url(#${uid}-fullBodyTorsoShadow)`}
                      opacity="0.34"
                    />
                    {/* Soft lower fade blend so the pocket flap melts seamlessly into the garment fabric below */}
                    <path
                      d={isHoodiePkt ? 'M -12.8,10.4 Q 0.4,15.2 13.8,11.0' : 'M -14.4,11.4 Q 0.4,16.8 15.4,12.2'}
                      fill="none"
                      stroke={pocketLipFill}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      opacity="0.76"
                    />
                    {/* Crisp pocket lip seam & subtle top edge catchlight */}
                    <path
                      d={pocketMouthArc}
                      fill="none"
                      stroke={pocketLipShadow}
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                    <path
                      d={pocketMouthArc}
                      fill="none"
                      stroke={pocketLipHighlight}
                      strokeWidth="1.0"
                      strokeLinecap="round"
                      opacity="0.58"
                      transform="translate(0, 1.4)"
                    />
                    {isJeansLip && (
                      <>
                        <path
                          d={pocketMouthArc}
                          fill="none"
                          stroke={jeansStitchColor}
                          strokeWidth="1.05"
                          strokeDasharray="2.2 1.6"
                          strokeLinecap="round"
                          opacity="0.82"
                          transform="translate(0, 3.2)"
                        />
                        {/* Copper jeans pocket rivet near outer seam */}
                        <circle cx="-11.0" cy="0.2" r="1.5" fill="#C88A4B" stroke="#5C3616" strokeWidth="0.45" />
                      </>
                    )}
                  </g>

                  {/* Layer 3: Connected Radial Thumb emerging smoothly from the pronated wrist & hooking outside the pocket edge */}
                  <g
                    transform={`translate(${arm.wx.toFixed(1)} ${arm.wy.toFixed(1)}) rotate(${wristPronationRot.toFixed(2)}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Crisp cast shadow directly on pocket cloth beneath the outside thumb */}
                    <path
                      d={hookedThumbPath}
                      fill="rgba(10, 4, 2, 0.34)"
                      transform="translate(-1.5, 2.4)"
                    />
                    <path d={hookedThumbPath} fill={skinColor} stroke={armOutline} strokeWidth="0.68" strokeLinejoin="round" />
                    <path d={hookedThumbPath} fill={`url(#${armGradId})`} opacity="0.68" />
                    {/* Radial snuffbox extensor tendon bridging smoothly from wrist into thumb metacarpal */}
                    <path
                      d="M 4.6,-0.2 Q 7.8,3.6 9.6,8.2"
                      stroke={dorsalTendonHl}
                      strokeWidth="1.15"
                      strokeLinecap="round"
                      fill="none"
                    />
                    {/* Sculpted thumb IP knuckle crease & dorsal specular ridge */}
                    <path
                      d={isHoodiePkt ? 'M 6.8,9.4 Q 9.6,8.8 12.2,10.2' : 'M 7.2,10.2 Q 10.4,9.4 13.4,11.0'}
                      stroke={thumbCrease}
                      strokeWidth="0.85"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <ellipse
                      cx={isHoodiePkt ? '9.6' : '10.4'}
                      cy={isHoodiePkt ? '8.2' : '8.8'}
                      rx="1.6"
                      ry="3.6"
                      transform={`rotate(-12 ${isHoodiePkt ? '9.6 8.2' : '10.4 8.8'})`}
                      fill="rgba(255,250,244,0.24)"
                    />
                    {/* Thumbnail catchlight on the hooked outside thumb */}
                    <ellipse
                      cx={isHoodiePkt ? '9.8' : '10.8'}
                      cy={isHoodiePkt ? '14.8' : '16.6'}
                      rx={isMale ? '1.35' : '1.25'}
                      ry={isMale ? '1.7' : '1.85'}
                      transform={`rotate(-12 ${isHoodiePkt ? '9.8 14.8' : '10.8 16.6'})`}
                      fill={nailFill}
                      stroke={nailRim}
                      strokeWidth="0.34"
                      opacity={isMale ? '0.68' : '0.92'}
                    />
                  </g>
                </g>
              );
            })()}

            {/* Anatomically natural lowered resting hand in 3/4 DORSAL/PRONATED profile ("dorso da mão" — NEVER flat open palm while lowered!) */}
            {activeRestHand === 'relax' && (() => {
              const hs = (isMale ? 1.34 : 1.18) * depthScale;
              const mirrorX = isLeft ? 1 : -1;
              const relaxEase = smoothStep01(wRelax);
              // Natural pronated dorsal turn as arm lowers below navel height ("a partir da altura do umbigo girar em dorso")
              const navelTurnT = smoothStep01((arm.wy - (navelY - 12)) / 56);
              const handTilt = lerp(clamp(restForearmDownDeg * 0.72, -24, 24), isLeft ? -4.5 : 4.5, relaxEase);
              const creaseCol = `rgba(64, 26, 15, ${clamp(0.32 * shadeMult, 0.16, 0.44).toFixed(3)})`;
              const softCrease = `rgba(74, 32, 20, ${clamp(0.22 * shadeMult, 0.12, 0.32).toFixed(3)})`;
              const nailFill = 'rgba(255, 246, 240, 0.48)';
              const nailRim = 'rgba(88, 40, 28, 0.25)';
              const ridgeHl = 'rgba(255, 250, 244, 0.26)';

              // In local coords (left hand mirrorX = +1):
              //   -X = outer dorsal back-of-hand side facing forward-outward (dorso da mão)
              //   +X = inner anterior/radial edge facing thigh (palm turned inward toward body — NEVER open palm facing viewer!)
              //   +Y = downward along outer hip/thigh
              const dorsalRelaxPalm =
                'M -6.4,-4.2 ' +
                'C -8.8,2.6, -9.4,11.8, -8.2,20.4 ' +
                'C -7.2,24.8, -2.6,26.6, 2.4,26.0 ' +
                'C 5.8,25.4, 7.2,20.8, 6.8,14.2 ' +
                'C 6.4,7.4, 6.0,1.6, 5.4,-4.2 Z';

              // 4 distinct, clearly separated relaxed fingers in authentic 3/4 dorsal cascade curving softly inward toward thigh
              const pinkyPath =
                'M -8.4,18.2 ' +
                'C -9.8,24.4, -9.0,31.2, -6.2,35.8 ' +
                'C -5.0,37.8, -2.8,37.2, -2.6,34.4 ' +
                'C -2.6,30.2, -3.6,24.6, -4.4,19.4 Z';

              const ringPath =
                'M -5.8,20.2 ' +
                'C -6.8,27.8, -5.4,36.4, -1.8,42.0 ' +
                'C -0.4,44.0, 2.0,43.4, 2.2,40.4 ' +
                'C 2.2,35.8, 0.6,28.8, -1.2,21.4 Z';

              const middlePath =
                'M -2.2,21.4 ' +
                'C -2.8,29.8, -0.8,39.4, 3.2,45.4 ' +
                'C 4.6,47.6, 7.2,46.8, 7.2,43.6 ' +
                'C 7.0,38.4, 5.0,30.4, 2.6,22.2 Z';

              const indexPath =
                'M 1.4,20.4 ' +
                'C 1.0,28.4, 3.0,36.8, 6.2,42.0 ' +
                'C 7.6,44.2, 10.0,43.0, 9.4,39.8 ' +
                'C 8.4,35.2, 6.8,28.2, 5.6,20.2 Z';

              // Relaxed thumb softly tucked along the anterior/inner radial edge pointing downward (clearly visible silhouette)
              const thumbPath =
                'M 3.2,0.6 ' +
                'C 7.0,3.6, 9.6,8.8, 10.0,15.2 ' +
                'C 10.2,19.8, 9.4,24.6, 7.4,27.4 ' +
                'C 6.0,29.0, 3.8,28.4, 3.4,25.8 ' +
                'C 3.0,22.4, 3.8,18.2, 3.2,13.6 ' +
                'C 2.6,9.0, 1.4,4.8, 1.6,1.6 Z';

              const shadowShiftX = clamp(-worldLight.x * 2.4 * mirrorX, -2.8, 2.8);
              const shadowShiftY = clamp(-worldLight.y * 1.6 + 2.0, 0.8, 3.4);

              return (
                <g>
                  {/* Seamless pronated wrist joint cap so transitioning relax <-> thigh <-> hip never pinches */}
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.02).toFixed(2)} fill={skinColor} />
                  <circle cx={arm.wx.toFixed(2)} cy={arm.wy.toFixed(2)} r={(lowerR1 * 1.02).toFixed(2)} fill={`url(#${armGradId})`} opacity="0.72" />
                  <g
                    transform={`translate(${arm.wx.toFixed(1)} ${(arm.wy + 1.0).toFixed(1)}) rotate(${handTilt.toFixed(2)}) scale(${(hs * mirrorX).toFixed(3)} ${hs.toFixed(3)})`}
                  >
                    {/* Soft directional shadow cast onto outer thigh behind hand & fingers */}
                    <g transform={`translate(${shadowShiftX.toFixed(1)}, ${shadowShiftY.toFixed(1)})`} opacity={(0.18 + effBodyShadow * 0.16).toFixed(3)}>
                      <path d={dorsalRelaxPalm} fill="#140704" />
                      <path d={pinkyPath} fill="#140704" />
                      <path d={ringPath} fill="#140704" />
                      <path d={middlePath} fill="#140704" />
                      <path d={indexPath} fill="#140704" />
                      <path d={thumbPath} fill="#140704" />
                    </g>

                    {/* Subtle tucked thumb along the anterior-inner radial edge (behind dorsal edge when pronated) */}
                    <path d={thumbPath} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                    <path d={thumbPath} fill={`url(#${armGradId})`} opacity="0.76" />

                    {/* Articulated fingers layered in 3/4 dorsal depth (pinky -> ring -> middle -> index) */}
                    {[pinkyPath, ringPath, middlePath, indexPath].map((fp, idx) => (
                      <g key={`relax-f-${idx}`}>
                        <path d={fp} fill={skinColor} stroke={armOutline} strokeWidth="0.62" strokeLinejoin="round" />
                        <path d={fp} fill={`url(#${armGradId})`} opacity={idx === 3 ? '0.70' : '0.80'} />
                      </g>
                    ))}

                    {/* Sculpted 3/4 DORSO DA MÃO (back of hand) facing outward/forward */}
                    <path d={dorsalRelaxPalm} fill={skinColor} stroke={armOutline} strokeWidth="0.64" strokeLinejoin="round" />
                    <path d={dorsalRelaxPalm} fill={`url(#${armGradId})`} opacity="0.72" />

                    {/* Warm dorsal metacarpal catchlight & extensor tendon highlights */}
                    <ellipse
                      cx={(-1.8 + worldLight.x * mirrorX * 1.6).toFixed(1)}
                      cy="10.4"
                      rx="3.8"
                      ry="8.2"
                      fill="rgba(255,250,244,0.18)"
                      opacity={(0.75 + 0.25 * navelTurnT).toFixed(2)}
                    />
                    <path
                      d="M -4.2,4.4 Q -5.0,12.2 -4.8,19.4 M -1.2,4.2 Q -1.2,12.4 -0.8,20.2 M 1.8,5.0 Q 2.2,12.4 2.4,19.8"
                      stroke={ridgeHl}
                      strokeWidth="0.98"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Soft sculpted MCP dorsal knuckle ridge highlights */}
                    <ellipse cx="-6.2" cy="20.4" rx="1.25" ry="0.95" fill={ridgeHl} />
                    <ellipse cx="-3.0" cy="21.8" rx="1.45" ry="1.05" fill={ridgeHl} />
                    <ellipse cx="0.6" cy="22.2" rx="1.50" ry="1.05" fill={ridgeHl} />
                    <ellipse cx="3.8" cy="21.4" rx="1.40" ry="1.00" fill={ridgeHl} />

                    {/* Inter-finger web shadows & delicate PIP joint creases */}
                    <path
                      d="M -4.8,21.8 L -3.6,27.0 M -1.6,22.8 L -0.2,28.0 M 2.0,22.4 L 3.4,27.4"
                      stroke={creaseCol}
                      strokeWidth="0.88"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <path
                      d="M -8.4,29.0 L -5.2,28.8 M -4.2,32.8 L -0.4,32.6 M 0.4,34.0 L 4.4,33.6 M 4.0,31.2 L 7.6,30.6"
                      stroke={softCrease}
                      strokeWidth="0.68"
                      strokeLinecap="round"
                    />

                    {/* Subtle dorsal finger ridge highlights */}
                    <path
                      d="M -5.4,2.6 C -7.0,8.6, -7.0,14.8, -5.6,19.8 M 2.6,25.2 C 3.8,31.2, 5.4,36.4, 7.2,40.2"
                      stroke={ridgeHl}
                      strokeWidth="0.95"
                      strokeLinecap="round"
                      fill="none"
                    />

                    {/* Delicate oval fingernails visible along the 3/4 dorsal fingertips */}
                    <ellipse cx="7.6" cy="41.2" rx="1.18" ry="1.66" transform="rotate(-16 7.6 41.2)" fill={nailFill} stroke={nailRim} strokeWidth="0.32" opacity={isMale ? '0.62' : '0.92'} />
                    <ellipse cx="5.4" cy="44.8" rx="1.22" ry="1.74" transform="rotate(-14 5.4 44.8)" fill={nailFill} stroke={nailRim} strokeWidth="0.32" opacity={isMale ? '0.62' : '0.92'} />
                    <ellipse cx="0.6" cy="41.4" rx="1.10" ry="1.56" transform="rotate(-14 0.6 41.4)" fill={nailFill} stroke={nailRim} strokeWidth="0.30" opacity={isMale ? '0.58' : '0.88'} />
                    <ellipse cx="-4.3" cy="35.4" rx="0.96" ry="1.36" transform="rotate(-14 -4.3 35.4)" fill={nailFill} stroke={nailRim} strokeWidth="0.28" opacity={isMale ? '0.54' : '0.84'} />

                    {/* Subtle ulnar wrist styloid catchlight & pronation skin fold */}
                    <ellipse cx="-4.2" cy="-0.8" rx="1.8" ry="1.2" fill="rgba(255,250,244,0.20)" />
                    <path d="M -5.0,-2.0 Q 0.0,-0.4 4.6,-1.8" stroke={softCrease} strokeWidth="0.65" strokeLinecap="round" fill="none" />
                  </g>
                </g>
              );
            })()}

            {restForearmSleeve && (
              <g>
                {/* Rounded fabric elbow joint cap bridging upper-arm & forearm sleeve cleanly on any bend angle (zero skin cut at elbow folds!) */}
                {hasElbowSleeve && (
                  <>
                    <circle
                      cx={arm.ex.toFixed(2)}
                      cy={arm.ey.toFixed(2)}
                      r={elbowSleeveR.toFixed(2)}
                      fill={shirtColor}
                    />
                    {effectivePatternUrl && (
                      <circle
                        cx={arm.ex.toFixed(2)}
                        cy={arm.ey.toFixed(2)}
                        r={elbowSleeveR.toFixed(2)}
                        fill={effectivePatternUrl}
                        opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.88'}
                      />
                    )}
                    <circle
                      cx={arm.ex.toFixed(2)}
                      cy={arm.ey.toFixed(2)}
                      r={elbowSleeveR.toFixed(2)}
                      fill={`url(#${sleeveGradId})`}
                    />
                  </>
                )}
                <path d={restForearmSleeve.path} fill={shirtColor} />
                {effectivePatternUrl && (
                  <path
                    d={restForearmSleeve.path}
                    fill={effectivePatternUrl}
                    opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.88'}
                  />
                )}
                <path d={restForearmSleeve.path} fill={`url(#${sleeveGradId})`} />
                {/* Subtle tailored fabric fold crease inside the bent elbow */}
                {hasElbowSleeve && (
                  <path
                    d={`M ${(arm.ex + (isLeft ? 3.5 : -3.5)).toFixed(1)},${(arm.ey - 2.2).toFixed(1)} Q ${(arm.ex + (isLeft ? 0.8 : -0.8)).toFixed(1)},${(arm.ey + 0.8).toFixed(1)} ${(arm.ex + (isLeft ? -3.2 : 3.2)).toFixed(1)},${(arm.ey + 1.8).toFixed(1)}`}
                    stroke="rgba(0,0,0,0.18)"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
                {clothingStyle === 'dark-goth-dress' && (
                  <path
                    d={restForearmSleeve.hemPath}
                    stroke="#0D0B12"
                    strokeWidth="2.8"
                    strokeDasharray="2.2 1.8"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
                {sleeveCoverage === 'off-shoulder' && (
                  <path d={restForearmSleeve.hemPath} stroke="rgba(0,0,0,0.22)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                )}
              </g>
            )}
          </g>
        )}
      </g>
    );
  };

  // Sculpted 3D Bust / Pectoral Volumetric Modeling (rotates in 3D with torsoYaw, honors bustSeparation & breathes organically!)
  const renderChestVolumeOverlay = (opacityScale = 1.0) => {
    const shadeBoost = lerp(0.75, 1.32, faceShade) * opacityScale;
    const spacingProj = m.bustSpacingX * cEff;
    const bustLiftY = -bustB * (isMale ? 1.3 : 1.9);
    const bustBreathRx = 1 + bustB * (isMale ? 0.024 : 0.028) + lungB * 0.012;
    const bustBreathRy = 1 + bustB * (isMale ? 0.028 : 0.032);
    const chestLightMod = 1 + bustB * 0.14 + lungB * 0.08;

    if (isMale) {
      const pecLX = cxChest - spacingProj * (1 + lungB * 0.015);
      const pecRX = cxChest + spacingProj * (1 + lungB * 0.015);
      const pecY = m.bustApexY + bustLiftY;
      const pecRxL = m.bustRadiusX * lerp(1, Math.max(c, 0.56), 0.48) * (1 + s * 0.16) * bustBreathRx;
      const pecRxR = m.bustRadiusX * lerp(1, Math.max(c, 0.56), 0.48) * (1 - s * 0.16) * bustBreathRx;
      const pecRy = m.bustRadiusY * bustBreathRy;
      const pecOpacity = clamp(0.20 * m.bustVolume * shadeBoost * (1 - bustB * 0.06), 0.08, 0.34);
      const leftLitBoost = clamp(0.75 + (-worldLight.x) * 0.35 + s * 0.18, 0.35, 1.25);
      const rightLitBoost = clamp(0.75 + worldLight.x * 0.35 - s * 0.18, 0.35, 1.25);
      const nearPecScaleL = 1 + Math.max(0, s) * 0.25;
      const nearPecScaleR = 1 + Math.max(0, -s) * 0.25;
      return (
        <g pointerEvents="none">
          {/* Sculpted upper-chest & pectoralis major volumetric domes */}
          <ellipse
            cx={n(pecLX)}
            cy={n(pecY - 3)}
            rx={n(pecRxL)}
            ry={n(pecRy)}
            fill={`rgba(255,250,242,${clamp(0.11 * chestLightMod * leftLitBoost, 0.04, 0.18).toFixed(3)})`}
            opacity={opacityScale.toFixed(2)}
          />
          <ellipse
            cx={n(pecRX)}
            cy={n(pecY - 3)}
            rx={n(pecRxR)}
            ry={n(pecRy)}
            fill={`rgba(255,250,242,${clamp(0.11 * chestLightMod * rightLitBoost, 0.04, 0.18).toFixed(3)})`}
            opacity={opacityScale.toFixed(2)}
          />
          {/* Broad soft underside shadow under each pectoral shelf wrapping toward the anterior axilla */}
          <path
            d={`M${n(lerp(pecLX - pecRxL * 1.05, apL + 3, 0.45))},${n(pecY + 2)} Q ${n(pecLX - pecRxL * 0.2)},${n(pecY + 23.5)}, ${n(cxChest - 2.8)},${n(pecY + 13)} ` +
              `M${n(lerp(pecRX + pecRxR * 1.05, apR - 3, 0.45))},${n(pecY + 2)} Q ${n(pecRX + pecRxR * 0.2)},${n(pecY + 23.5)}, ${n(cxChest + 2.8)},${n(pecY + 13)}`}
            stroke={`rgba(20,10,6,${clamp(pecOpacity * 0.72, 0.05, 0.24).toFixed(3)})`}
            strokeWidth="7.5"
            strokeLinecap="round"
            fill="none"
          />
          {/* Crisp sculpted lower & lateral pectoral contour line */}
          <path
            d={`M${n(lerp(pecLX - pecRxL * 0.96, apL + 4, 0.35))},${n(pecY + 5)} Q ${n(pecLX)},${n(pecY + 21.5)}, ${n(cxChest - 3.0)},${n(pecY + 12.5)}`}
            stroke={`rgba(0,0,0,${clamp(pecOpacity * nearPecScaleL, 0.08, 0.34).toFixed(3)})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${n(lerp(pecRX + pecRxR * 0.96, apR - 4, 0.35))},${n(pecY + 5)} Q ${n(pecRX)},${n(pecY + 21.5)}, ${n(cxChest + 3.0)},${n(pecY + 12.5)}`}
            stroke={`rgba(0,0,0,${clamp(pecOpacity * nearPecScaleR, 0.08, 0.34).toFixed(3)})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          {/* Subtle upper pectoral shelf / clavicular-head highlight */}
          <path
            d={`M${n(cxChest - 6)},${n(pecY - 12)} Q ${n(pecLX)},${n(pecY - 17)}, ${n(pecLX - pecRxL * 0.65)},${n(pecY - 8)}`}
            stroke={`rgba(255,250,242,${clamp(0.11 * leftLitBoost * chestLightMod, 0.04, 0.17).toFixed(3)})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${n(cxChest + 6)},${n(pecY - 12)} Q ${n(pecRX)},${n(pecY - 17)}, ${n(pecRX + pecRxR * 0.65)},${n(pecY - 8)}`}
            stroke={`rgba(255,250,242,${clamp(0.11 * rightLitBoost * chestLightMod, 0.04, 0.17).toFixed(3)})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
          {/* Central sternum valley & subtle ribcage taper line */}
          <path
            d={`M${n(cxChest)},${n(pecY - 14)} L ${n(cxChest)},${n(pecY + 16)}`}
            stroke={`rgba(0,0,0,${(pecOpacity * (m.bustVolume > 0.78 ? 0.78 : 0.42)).toFixed(3)})`}
            strokeWidth={m.bustVolume > 0.78 ? '2.4' : '1.6'}
            strokeLinecap="round"
          />
          {/* Subtle lower ribcage / serratus shading wrapping around torso on deep turns */}
          {Math.abs(s) > 0.18 && (
            <path
              d={
                s > 0
                  ? `M${n(pecLX - pecRxL * 0.55)},${n(pecY + 25)} Q ${n(lerp(pecLX, ubL, 0.42))},${n(pecY + 38)}, ${n(ubL + 6)},${n(m.underBustY + 26)}`
                  : `M${n(pecRX + pecRxR * 0.55)},${n(pecY + 25)} Q ${n(lerp(pecRX, ubR, 0.42))},${n(pecY + 38)}, ${n(ubR - 6)},${n(m.underBustY + 26)}`
              }
              stroke={`rgba(16,8,4,${clamp(Math.abs(s) * 0.22 * shadeBoost, 0, 0.24).toFixed(3)})`}
              strokeWidth="4.2"
              strokeLinecap="round"
              fill="none"
            />
          )}
        </g>
      );
    }

    // Sculptural feminine bust shading: rotates in 3D perspective, respects bustSeparation & breathes naturally!
    const by = m.bustApexY + bustLiftY;
    const rxBase = m.bustRadiusX * bustBreathRx;
    const ry = m.bustRadiusY * bustBreathRy;
    const vol = m.bustVolume;
    const sep = m.bustSeparationFactor; // -0.3 (closer) .. +1.0 (more separated)

    const leftCenterX = cxChest - spacingProj * (1 + lungB * 0.014);
    const rightCenterX = cxChest + spacingProj * (1 + lungB * 0.014);
    // Near breast reads slightly fuller, far breast subtly foreshortens in 3/4 view
    const rxL = rxBase * (1 + s * 0.14);
    const rxR = rxBase * (1 - s * 0.14);
    const underY = by + ry * 0.88;

    const underShadowAlpha = clamp(0.24 * vol * shadeBoost * (1 - bustB * 0.06), 0.08, 0.36);
    const softUnderBlurAlpha = clamp(0.18 * vol * shadeBoost * (1 - bustB * 0.05), 0.06, 0.28);
    // Separating the busts opens the sternum softly and lightens tight center cleavage shadow
    const cleavageTightness = clamp(1 - sep * 0.82, 0.16, 1.22);
    const valleyAlpha = clamp(0.15 * vol * shadeBoost * cleavageTightness, 0.03, 0.25);
    const highlightAlpha = clamp(0.20 * vol * lerp(0.7, 1.25, faceShade) * opacityScale * chestLightMod, 0.07, 0.30);
    const tensionAlpha = clamp(0.11 * vol * shadeBoost * (1 + lungB * 0.10), 0.04, 0.19);

    // Medial inner edge of each breast dome moves apart cleanly as bustSeparation increases
    const innerEdgeGap = clamp(3.5 + sep * 7.5, 1.8, 12);

    return (
      <g pointerEvents="none">
        {/* Volumetric 3D breast domes */}
        <ellipse
          cx={n(leftCenterX)}
          cy={n(by)}
          rx={n(rxL)}
          ry={n(ry)}
          fill={`url(#${uid}-bustDomeL)`}
          opacity={clamp(0.88 * vol * opacityScale, 0.35, 1.0).toFixed(3)}
        />
        <ellipse
          cx={n(rightCenterX)}
          cy={n(by)}
          rx={n(rxR)}
          ry={n(ry)}
          fill={`url(#${uid}-bustDomeR)`}
          opacity={clamp(0.88 * vol * opacityScale, 0.35, 1.0).toFixed(3)}
        />

        {/* Upper-outer soft curved bust highlights */}
        <ellipse
          cx={n(leftCenterX + (worldLight.x < 0 ? -4 : 3))}
          cy={n(by - ry * 0.34)}
          rx={n(rxL * 0.56)}
          ry={n(ry * 0.34)}
          transform={`rotate(-14 ${n(leftCenterX)} ${n(by - ry * 0.34)})`}
          fill={`rgba(255,255,255,${highlightAlpha.toFixed(3)})`}
        />
        <ellipse
          cx={n(rightCenterX + (worldLight.x < 0 ? -3 : 4))}
          cy={n(by - ry * 0.34)}
          rx={n(rxR * 0.56)}
          ry={n(ry * 0.34)}
          transform={`rotate(14 ${n(rightCenterX)} ${n(by - ry * 0.34)})`}
          fill={`rgba(255,255,255,${highlightAlpha.toFixed(3)})`}
        />

        {/* Soft blurred under-bust volume shadow sculpting each breast independently */}
        <path
          d={
            `M${n(leftCenterX - rxL * 0.92)},${n(by + ry * 0.24)} ` +
            `C ${n(leftCenterX - rxL * 0.52)},${n(underY + 9)}, ${n(leftCenterX + rxL * 0.45)},${n(underY + 8)}, ${n(cxChest - innerEdgeGap)},${n(by + ry * 0.38)} ` +
            `M${n(rightCenterX + rxR * 0.92)},${n(by + ry * 0.24)} ` +
            `C ${n(rightCenterX + rxR * 0.52)},${n(underY + 9)}, ${n(rightCenterX - rxR * 0.45)},${n(underY + 8)}, ${n(cxChest + innerEdgeGap)},${n(by + ry * 0.38)}`
          }
          stroke={`rgba(0,0,0,${softUnderBlurAlpha.toFixed(3)})`}
          strokeWidth={n(5.4 + vol * 2.4)}
          strokeLinecap="round"
          fill="none"
        />

        {/* Crisp sculpted under-bust fabric fold crescent */}
        <path
          d={
            `M${n(leftCenterX - rxL * 0.86)},${n(by + ry * 0.44)} ` +
            `Q ${n(leftCenterX)},${n(underY + 6.5)}, ${n(cxChest - innerEdgeGap - 1)},${n(by + ry * 0.52)} ` +
            `M${n(rightCenterX + rxR * 0.86)},${n(by + ry * 0.44)} ` +
            `Q ${n(rightCenterX)},${n(underY + 6.5)}, ${n(cxChest + innerEdgeGap + 1)},${n(by + ry * 0.52)}`
          }
          stroke={`rgba(0,0,0,${underShadowAlpha.toFixed(3)})`}
          strokeWidth={n(1.8 + vol * 0.7)}
          strokeLinecap="round"
          fill="none"
        />

        {/* Central sternum shading: soft open plane when separated, deeper valley when close */}
        <ellipse
          cx={n(cxChest)}
          cy={n(by + 1)}
          rx={n(4.2 + Math.max(0, sep) * 4.5)}
          ry={n(ry * 0.68)}
          fill={`rgba(0,0,0,${valleyAlpha.toFixed(3)})`}
        />

        {/* Subtle inner medial curves when separated so each breast reads distinctly */}
        {sep > 0.15 && (
          <path
            d={
              `M${n(cxChest - innerEdgeGap - 2)},${n(by - ry * 0.36)} Q ${n(cxChest - innerEdgeGap + 1.5)},${n(by + 2)}, ${n(cxChest - innerEdgeGap - 2)},${n(by + ry * 0.42)} ` +
              `M${n(cxChest + innerEdgeGap + 2)},${n(by - ry * 0.36)} Q ${n(cxChest + innerEdgeGap - 1.5)},${n(by + 2)}, ${n(cxChest + innerEdgeGap + 2)},${n(by + ry * 0.42)}`
            }
            stroke={`rgba(0,0,0,${(0.11 * vol * shadeBoost).toFixed(3)})`}
            strokeWidth="1.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Fabric tension drape lines tapering smoothly toward the cinched waist */}
        <path
          d={
            `M${n(leftCenterX - rxL * 0.25)},${n(underY + 5)} Q ${n(waL + 11)},${n(m.waistY - 12)}, ${n(waL + 9)},${n(m.waistY - 2)} ` +
            `M${n(rightCenterX + rxR * 0.25)},${n(underY + 5)} Q ${n(waR - 11)},${n(m.waistY - 12)}, ${n(waR - 9)},${n(m.waistY - 2)}`
          }
          stroke={`rgba(0,0,0,${tensionAlpha.toFixed(3)})`}
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  };

  // Collar / neckline & outfit-specific architectural details (all 3D-rotated with cxNeck/cxChest/cxWaist)
  const renderGarmentDetails = () => {
    switch (clothingStyle) {
      case 'tshirt': {
        const crewPath = isMale
          ? `M${n(colL)},${n(colTopY)} C ${n(lerp(colL, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(cxNeck - 10)},${n(320 + colDipShift)}, ${n(cxNeck)},${n(320 + colDipShift)} C ${n(cxNeck + 10)},${n(320 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(colR)},${n(colTopY)}`
          : `M${n(colL)},${n(colTopY)} C ${n(lerp(colL, cxChest, 0.40))},320, ${n(cxChest - 9)},334, ${n(cxChest)},336 C ${n(cxChest + 9)},334, ${n(lerp(colR, cxChest, 0.40))},320, ${n(colR)},${n(colTopY)}`;
        const ribWidth = isMale ? (7.2 + effTrapBoost * 1.1).toFixed(1) : '5.2';
        return (
          <g>
            <path d={crewPath} stroke={shirtColor} strokeWidth={ribWidth} strokeLinecap="round" fill="none" />
            <path d={crewPath} stroke="rgba(0,0,0,0.25)" strokeWidth="1.7" strokeLinecap="round" fill="none" transform="translate(0,-2.6)" />
            <path d={crewPath} stroke="rgba(0,0,0,0.18)" strokeWidth="1.4" strokeLinecap="round" fill="none" transform="translate(0,2.9)" />
            <path d={crewPath} stroke="rgba(255,255,255,0.18)" strokeWidth="0.95" strokeLinecap="round" fill="none" transform="translate(0,1.2)" />
          </g>
        );
      }

      case 'vneck': {
        const vDepth = isMale ? 354 + colDipShift : 368;
        const vPath = `M${n(colL)},${n(colTopY)} L ${n(cxChest)},${n(vDepth)} L ${n(colR)},${n(colTopY)}`;
        return (
          <g>
            <path d={vPath} stroke={shirtColor} strokeWidth={isMale ? (6.2 + effTrapBoost * 0.9).toFixed(1) : '4.4'} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <path d={vPath} stroke="rgba(0,0,0,0.26)" strokeWidth="1.7" strokeLinejoin="round" fill="none" />
            <path d={vPath} stroke="rgba(255,255,255,0.17)" strokeWidth="0.95" strokeLinejoin="round" fill="none" transform="translate(0, 2.2)" />
          </g>
        );
      }

      case 'sport-tee': {
        const crewPath = isMale
          ? `M${n(colL)},${n(colTopY)} C ${n(lerp(colL, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(cxNeck - 10)},${n(320 + colDipShift)}, ${n(cxNeck)},${n(320 + colDipShift)} C ${n(cxNeck + 10)},${n(320 + colDipShift)}, ${n(lerp(colR, cxNeck, 0.45))},${n(312 + colDipShift)}, ${n(colR)},${n(colTopY)}`
          : `M${n(colL)},${n(colTopY)} C ${n(lerp(colL, cxChest, 0.40))},320, ${n(cxChest - 9)},334, ${n(cxChest)},336 C ${n(cxChest + 9)},334, ${n(lerp(colR, cxChest, 0.40))},320, ${n(colR)},${n(colTopY)}`;
        return (
          <g>
            {/* Athletic raglan & side contour piping */}
            <path
              d={`M${n(colL + 3)},${n(colTopY + 4)} Q ${n(lerp(colL, apL, 0.55))},338, ${n(apL)},${n(m.armpitY)} M${n(colR - 3)},${n(colTopY + 4)} Q ${n(lerp(colR, apR, 0.55))},338, ${n(apR)},${n(m.armpitY)}`}
              stroke={shirtSecondaryColor}
              strokeWidth="2.0"
              strokeLinecap="round"
              opacity="0.78"
              fill="none"
            />
            <path
              d={`M${n(apL + 3)},${n(m.armpitY + 6)} Q ${n(waL + 4)},${n(m.waistY)}, ${n(lowerHiL + 3)},514 M${n(apR - 3)},${n(m.armpitY + 6)} Q ${n(waR - 4)},${n(m.waistY)}, ${n(lowerHiR - 3)},514`}
              stroke={shirtSecondaryColor}
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.62"
              fill="none"
            />
            <path d={crewPath} stroke={shirtSecondaryColor} strokeWidth={isMale ? '4.0' : '3.2'} strokeLinecap="round" opacity="0.86" fill="none" />
            <path d={crewPath} stroke="rgba(0,0,0,0.22)" strokeWidth="1.5" strokeLinecap="round" fill="none" transform="translate(0,-2.0)" />
          </g>
        );
      }

      case 'sport-top': {
        const strapInnerL = lerp(colL, acromionXL, 0.20);
        const strapInnerR = lerp(colR, acromionXR, 0.20);
        const scoopY = isMale ? 336 : 344;
        const strYL = lerp(296, acromionYL, 0.34);
        const strYR = lerp(296, acromionYR, 0.34);
        const cropY = isMale ? 454 : 444;
        const rCrop = lerp(ubR, waR, 0.46);
        const lCrop = lerp(ubL, waL, 0.46);
        const scoopPath =
          `M${n(strapInnerL)},${n(strYL)} C ${n(lerp(strapInnerL, cxChest, 0.42))},${n(scoopY - 8)}, ${n(cxChest - 14)},${n(scoopY)}, ${n(cxChest)},${n(scoopY)} ` +
          `C ${n(cxChest + 14)},${n(scoopY)}, ${n(lerp(strapInnerR, cxChest, 0.42))},${n(scoopY - 8)}, ${n(strapInnerR)},${n(strYR)}`;
        return (
          <g>
            {/* Elastic athletic underbust support band */}
            <path
              d={`M${n(lCrop)},${n(cropY - 12)} Q ${n(cxWaist)},${n(cropY - 7)}, ${n(rCrop)},${n(cropY - 12)} L ${n(rCrop)},${n(cropY)} Q ${n(cxWaist)},${n(cropY + 5)}, ${n(lCrop)},${n(cropY)} Z`}
              fill={adjustColor(shirtColor, -18)}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="0.9"
            />
            <path
              d={`M${n(lCrop + 2)},${n(cropY - 6)} Q ${n(cxWaist)},${n(cropY - 1)}, ${n(rCrop - 2)},${n(cropY - 6)}`}
              stroke={shirtSecondaryColor}
              strokeWidth="2.1"
              strokeLinecap="round"
              opacity="0.86"
              fill="none"
            />
            {/* Sculpted princess compression seams */}
            <path
              d={`M${n(strapInnerL + 4)},${n(scoopY + 12)} Q ${n(lerp(buL, cxChest, 0.42))},${n(m.bustApexY + 6)}, ${n(lerp(lCrop, cxWaist, 0.36))},${n(cropY - 12)} ` +
                `M${n(strapInnerR - 4)},${n(scoopY + 12)} Q ${n(lerp(buR, cxChest, 0.42))},${n(m.bustApexY + 6)}, ${n(lerp(rCrop, cxWaist, 0.36))},${n(cropY - 12)}`}
              stroke="rgba(0,0,0,0.18)"
              strokeWidth="1.2"
              fill="none"
            />
            <path d={scoopPath} stroke={shirtSecondaryColor} strokeWidth="2.2" strokeLinecap="round" opacity="0.8" fill="none" />
          </g>
        );
      }

      case 'track-jacket': {
        const standTopY = colTopY - 14;
        return (
          <g>
            {/* Athletic stand collar hugging muscular neck */}
            <path
              d={`M${n(colL - 1.5)},${n(colTopY + 1)} L ${n(colL + 2.5)},${n(standTopY)} Q ${n(cxNeck)},${n(standTopY + 5)}, ${n(colR - 2.5)},${n(standTopY)} L ${n(colR + 1.5)},${n(colTopY + 1)} Q ${n(cxNeck)},${n(colTopY + 7)}, ${n(colL - 1.5)},${n(colTopY + 1)} Z`}
              fill={adjustColor(shirtColor, -10)}
              stroke="rgba(0,0,0,0.26)"
              strokeWidth="1.05"
            />
            {/* Contrast sport chevron / chest stripe */}
            <path
              d={`M${n(apL)},${n(m.armpitY - 2)} L ${n(cxChest)},${n(m.armpitY + 16)} L ${n(apR)},${n(m.armpitY - 2)}`}
              stroke={shirtSecondaryColor}
              strokeWidth="4.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.82"
              fill="none"
            />
            {/* Center athletic full zipper + pull tab */}
            <path
              d={`M${n(cxNeck)},${n(standTopY + 5)} L ${n(cxChest)},386 L ${n(cxWaist)},${n(m.waistY)} L ${n(cxHip)},518`}
              stroke="#E2E8F0"
              strokeWidth="2.2"
              strokeDasharray="2.2 1.8"
              fill="none"
            />
            <rect x={cxNeck - 2.6} y={standTopY + 11} width="5.2" height="9" rx="1.6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.7" />
            {/* Side zipper pocket slits */}
            <path
              d={`M${n(waL + 10)},${n(m.waistY - 6)} L ${n(waL + 18)},${n(m.waistY + 16)} M${n(waR - 10)},${n(m.waistY - 6)} L ${n(waR - 18)},${n(m.waistY + 16)}`}
              stroke="rgba(0,0,0,0.32)"
              strokeWidth="1.7"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      }

      case 'tank-top': {
        const strapInnerL = lerp(colL, acromionXL, 0.24);
        const strapInnerR = lerp(colR, acromionXR, 0.24);
        const strapOuterL = lerp(colL, acromionXL, isMale ? 0.62 : 0.48);
        const strapOuterR = lerp(colR, acromionXR, isMale ? 0.62 : 0.48);
        const scoopY = isMale ? 344 : 354;
        const strYL = lerp(296, acromionYL, 0.34);
        const strYR = lerp(296, acromionYR, 0.34);
        const scoopPath =
          `M${n(strapInnerL)},${n(strYL)} C ${n(lerp(strapInnerL, cxChest, 0.42))},${n(scoopY - 10)}, ${n(cxChest - 14)},${n(scoopY)}, ${n(cxChest)},${n(scoopY)} ` +
          `C ${n(cxChest + 14)},${n(scoopY)}, ${n(lerp(strapInnerR, cxChest, 0.42))},${n(scoopY - 10)}, ${n(strapInnerR)},${n(strYR)}`;
        const armholeL = `M${n(strapOuterL)},${n(strYL + 4)} C ${n(lerp(strapOuterL, apL, 0.45))},336, ${n(apL - 0.5)},${n(m.armpitY - 12)}, ${n(apL)},${n(m.armpitY)}`;
        const armholeR = `M${n(strapOuterR)},${n(strYR + 4)} C ${n(lerp(strapOuterR, apR, 0.45))},336, ${n(apR + 0.5)},${n(m.armpitY - 12)}, ${n(apR)},${n(m.armpitY)}`;
        return (
          <g>
            <path d={scoopPath} stroke="rgba(0,0,0,0.22)" strokeWidth="1.9" strokeLinecap="round" fill="none" />
            <path d={scoopPath} stroke="rgba(255,255,255,0.16)" strokeWidth="1.0" strokeLinecap="round" fill="none" transform="translate(0,1.7)" />
            <path d={armholeL} stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d={armholeR} stroke="rgba(0,0,0,0.18)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          </g>
        );
      }

      case 'off-shoulder': {
        // Off-shoulder wrap band is rendered in Layer 5C (after bare shoulder cap & upper sleeve)
        // so the bare shoulders and upper-arm sleeves tuck naturally underneath the folded neckline band.
        return null;
      }

      case 'polo': {
        const px = isMale ? lerp(cxNeck, cxChest, 0.55) : lerp(cxNeck, cxChest, 0.72);
        const pTopY = isMale ? 322 + colDipShift : 343;
        const placketW = isMale ? 14 : 11;
        const placketH = isMale ? 62 : 54;
        const flapSpread = isMale ? 13.5 + effTrapBoost * 2.4 : 15.5;
        const neckLift = isMale ? 4.5 : 5.8;
        const tipXOff = isMale ? 14.5 : 16.5;
        const tipDropY = isMale ? 11.5 : 10.5;
        const foldOutY = colTopY + (isMale ? 20.5 : 22.5);

        // Curved 3D folded collar leaves wrapping around the sides of the neck (never crossing in front of the throat!)
        const leftCollarFlap =
          `M${n(colL - 1.5)},${n(colTopY - neckLift)} ` +
          `C ${n(colL - flapSpread * 0.58)},${n(colTopY - neckLift + 3)}, ${n(colL - flapSpread - 2.2)},${n(colTopY + 9)}, ${n(colL - flapSpread)},${n(foldOutY)} ` +
          `C ${n(lerp(colL - flapSpread, px - tipXOff, 0.55))},${n(foldOutY + 8.5)}, ${n(px - tipXOff - 3.5)},${n(pTopY + tipDropY + 2)}, ${n(px - tipXOff)},${n(pTopY + tipDropY)} ` +
          `C ${n(px - tipXOff * 0.45)},${n(pTopY + tipDropY * 0.45)}, ${n(px - 2.5)},${n(pTopY + 1.5)}, ${n(px - (isMale ? 0.5 : 2.5))},${n(pTopY - (isMale ? 1 : 4))} ` +
          `C ${n(lerp(px, colL, 0.48))},${n(lerp(pTopY, colTopY, 0.45) + 4)}, ${n(colL + 1.5)},${n(colTopY + 8)}, ${n(colL - 1.5)},${n(colTopY - neckLift)} Z`;

        const rightCollarFlap =
          `M${n(colR + 1.5)},${n(colTopY - neckLift)} ` +
          `C ${n(colR + flapSpread * 0.58)},${n(colTopY - neckLift + 3)}, ${n(colR + flapSpread + 2.2)},${n(colTopY + 9)}, ${n(colR + flapSpread)},${n(foldOutY)} ` +
          `C ${n(lerp(colR + flapSpread, px + tipXOff, 0.55))},${n(foldOutY + 8.5)}, ${n(px + tipXOff + 3.5)},${n(pTopY + tipDropY + 2)}, ${n(px + tipXOff)},${n(pTopY + tipDropY)} ` +
          `C ${n(px + tipXOff * 0.45)},${n(pTopY + tipDropY * 0.45)}, ${n(px + 2.5)},${n(pTopY + 1.5)}, ${n(px + (isMale ? 0.5 : 2.5))},${n(pTopY - (isMale ? 1 : 4))} ` +
          `C ${n(lerp(px, colR, 0.48))},${n(lerp(pTopY, colTopY, 0.45) + 4)}, ${n(colR - 1.5)},${n(colTopY + 8)}, ${n(colR + 1.5)},${n(colTopY - neckLift)} Z`;

        // Soft top-roll highlights & subtle side-neck inner shadow along the folded collar ridge
        const leftRollHighlight =
          `M${n(colL - 2.2)},${n(colTopY - neckLift + 1.6)} Q ${n(colL - flapSpread * 0.72)},${n(colTopY + 6)}, ${n(colL - flapSpread + 1.8)},${n(foldOutY - 1.5)}`;
        const rightRollHighlight =
          `M${n(colR + 2.2)},${n(colTopY - neckLift + 1.6)} Q ${n(colR + flapSpread * 0.72)},${n(colTopY + 6)}, ${n(colR + flapSpread - 1.8)},${n(foldOutY - 1.5)}`;

        const leftTrimEdge =
          `M${n(colL - flapSpread + 2.2)},${n(foldOutY - 0.8)} Q ${n(lerp(colL - flapSpread, px - tipXOff, 0.54))},${n(foldOutY + 6.5)}, ${n(px - tipXOff + 0.6)},${n(pTopY + tipDropY - 1.6)}`;
        const rightTrimEdge =
          `M${n(colR + flapSpread - 2.2)},${n(foldOutY - 0.8)} Q ${n(lerp(colR + flapSpread, px + tipXOff, 0.54))},${n(foldOutY + 6.5)}, ${n(px + tipXOff - 0.6)},${n(pTopY + tipDropY - 1.6)}`;

        const btnYs = isMale ? [pTopY + 24, pTopY + 44] : [pTopY + 14, pTopY + 30, pTopY + 45];

        return (
          <g>
            {/* Subtle collar-side seam shadow where front neckline meets the open throat (does NOT cross neck!) */}
            <path
              d={`M${n(colL - 0.5)},${n(colTopY + 1)} C ${n(lerp(colL, px, 0.42))},${n(lerp(colTopY, pTopY, 0.52))}, ${n(px - 7)},${n(pTopY - 2)}, ${n(px)},${n(pTopY + 1)} ` +
                `C ${n(px + 7)},${n(pTopY - 2)}, ${n(lerp(colR, px, 0.42))},${n(lerp(colTopY, pTopY, 0.52))}, ${n(colR + 0.5)},${n(colTopY + 1)}`}
              stroke="rgba(0,0,0,0.20)"
              strokeWidth="2.1"
              strokeLinecap="round"
              fill="none"
            />

            {/* Tailored front placket with subtle depth & stitched box-tack */}
            <rect
              x={px - placketW / 2 + 0.8}
              y={pTopY + 1.2}
              width={placketW}
              height={placketH}
              rx="2.6"
              fill="rgba(0,0,0,0.16)"
            />
            <rect
              x={px - placketW / 2}
              y={pTopY}
              width={placketW}
              height={placketH}
              rx="2.6"
              fill={shirtColor}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.05"
            />
            <rect
              x={px - placketW / 2}
              y={pTopY}
              width={placketW}
              height={placketH}
              rx="2.6"
              fill={`url(#${uid}-shirtShade)`}
              opacity="0.65"
            />
            {/* Delicate placket topstitching */}
            <line
              x1={px - placketW / 2 + 2}
              y1={pTopY + 3}
              x2={px - placketW / 2 + 2}
              y2={pTopY + placketH - 3}
              stroke="rgba(255,255,255,0.15)"
              strokeWidth="0.7"
              strokeDasharray="2 1.6"
            />
            <line
              x1={px + placketW / 2 - 2}
              y1={pTopY + 3}
              x2={px + placketW / 2 - 2}
              y2={pTopY + placketH - 3}
              stroke="rgba(0,0,0,0.16)"
              strokeWidth="0.7"
              strokeDasharray="2 1.6"
            />

            {/* Cast drop shadow underneath collar leaves onto shirt chest so the collar visibly floats with 3D lift */}
            <path d={leftCollarFlap} fill="rgba(6, 10, 18, 0.28)" transform="translate(-1.2, 3.2)" />
            <path d={rightCollarFlap} fill="rgba(6, 10, 18, 0.28)" transform="translate(1.2, 3.2)" />

            {/* Left & Right 3D Curved Folded Collar Leaves */}
            <path d={leftCollarFlap} fill={shirtColor} stroke="rgba(0,0,0,0.26)" strokeWidth="1.15" strokeLinejoin="round" />
            <path d={rightCollarFlap} fill={shirtColor} stroke="rgba(0,0,0,0.26)" strokeWidth="1.15" strokeLinejoin="round" />
            {patternUrl && (
              <>
                <path d={leftCollarFlap} fill={patternUrl} opacity="0.78" />
                <path d={rightCollarFlap} fill={patternUrl} opacity="0.78" />
              </>
            )}
            {/* Volumetric directional shading across collar leaves */}
            <path d={leftCollarFlap} fill={`url(#${uid}-shirtShade)`} opacity="0.82" />
            <path d={rightCollarFlap} fill={`url(#${uid}-shirtShade)`} opacity="0.82" />

            {/* Soft inner-neck shadow tucked inside collar roll */}
            <path
              d={`M${n(colL - 0.5)},${n(colTopY - neckLift + 1)} C ${n(colL + 1.5)},${n(colTopY + 7)}, ${n(lerp(colL, px, 0.52))},${n(lerp(colTopY, pTopY, 0.52) + 3)}, ${n(px - (isMale ? 1.5 : 3))},${n(pTopY - (isMale ? 1 : 4))}`}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="2.0"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M${n(colR + 0.5)},${n(colTopY - neckLift + 1)} C ${n(colR - 1.5)},${n(colTopY + 7)}, ${n(lerp(colR, px, 0.52))},${n(lerp(colTopY, pTopY, 0.52) + 3)}, ${n(px + (isMale ? 1.5 : 3))},${n(pTopY - (isMale ? 1 : 4))}`}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="2.0"
              strokeLinecap="round"
              fill="none"
            />

            {/* Soft specular highlight along upper folded piqué crest */}
            <path d={leftRollHighlight} stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
            <path d={rightRollHighlight} stroke="rgba(255,255,255,0.28)" strokeWidth="1.5" strokeLinecap="round" fill="none" />

            {/* Contoured contrast edge piping following the curved collar tips */}
            <path d={leftTrimEdge} stroke={shirtSecondaryColor} strokeWidth={isMale ? '1.8' : '1.45'} strokeLinecap="round" fill="none" opacity="0.80" />
            <path d={rightTrimEdge} stroke={shirtSecondaryColor} strokeWidth={isMale ? '1.8' : '1.45'} strokeLinecap="round" fill="none" opacity="0.80" />

            {/* Tailored pearlized buttons with specular glint */}
            {btnYs.map((by, idx) => (
              <g key={`polo-btn-${idx}`}>
                <circle cx={px} cy={by} r={isMale ? '2.5' : '2.15'} fill={shirtSecondaryColor} stroke="rgba(0,0,0,0.36)" strokeWidth="0.75" />
                <circle cx={px - 0.65} cy={by - 0.55} r="0.6" fill="rgba(255,255,255,0.82)" />
              </g>
            ))}
          </g>
        );
      }

      case 'dress-shirt': {
        const placketBot = beltTopY + 2;
        const placketTop = isMale ? 320 + colDipShift : 334;
        const pTopX = isMale ? cxNeck : cxChest;
        const pBotX = cxWaist;
        const placketPath = `M${n(pTopX - 6)},${n(placketTop)} L ${n(pTopX + 6)},${n(placketTop)} L ${n(pBotX + 6)},${placketBot} L ${n(pBotX - 6)},${placketBot} Z`;
        const spreadW = 13 + (isMale ? effTrapBoost * 2.5 : 0);
        return (
          <g>
            <path d={placketPath} fill={shirtColor} stroke="rgba(0,0,0,0.16)" strokeWidth="1.0" />
            {patternUrl && <path d={placketPath} fill={patternUrl} opacity="0.7" />}
            {/* Subtle cast shadow beneath structured shirt collar points */}
            <path
              d={`M${n(colL + 1)},${n(colTopY - 2)} C ${n(colL + 4)},${n(colTopY + 12)}, ${n(pTopX - 14)},${n(placketTop - 4)}, ${n(pTopX)},${n(placketTop)} L ${n(pTopX - 19)},${n(placketTop + 14)} L ${n(colL - spreadW)},${n(colTopY + 17)} Z`}
              fill="rgba(6,10,18,0.22)"
              transform="translate(-1, 2.5)"
            />
            <path
              d={`M${n(colR - 1)},${n(colTopY - 2)} C ${n(colR - 4)},${n(colTopY + 12)}, ${n(pTopX + 14)},${n(placketTop - 4)}, ${n(pTopX)},${n(placketTop)} L ${n(pTopX + 19)},${n(placketTop + 14)} L ${n(colR + spreadW)},${n(colTopY + 17)} Z`}
              fill="rgba(6,10,18,0.22)"
              transform="translate(1, 2.5)"
            />
            <path
              d={`M${n(colL + 1)},${n(colTopY - 2)} C ${n(colL + 4)},${n(colTopY + 12)}, ${n(pTopX - 14)},${n(placketTop - 4)}, ${n(pTopX)},${n(placketTop)} L ${n(pTopX - 19)},${n(placketTop + 14)} L ${n(colL - spreadW)},${n(colTopY + 17)} Z`}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="1.2"
            />
            <path
              d={`M${n(colR - 1)},${n(colTopY - 2)} C ${n(colR - 4)},${n(colTopY + 12)}, ${n(pTopX + 14)},${n(placketTop - 4)}, ${n(pTopX)},${n(placketTop)} L ${n(pTopX + 19)},${n(placketTop + 14)} L ${n(colR + spreadW)},${n(colTopY + 17)} Z`}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="1.2"
            />
            {(isMale ? [344, 378, 412, 446, 480] : [356, 386, 416, 446]).map((by) => {
              const t = clamp((by - placketTop) / Math.max(1, placketBot - placketTop), 0, 1);
              const bx = lerp(pTopX, pBotX, t);
              return (
                <g key={`btn-${by}`}>
                  <circle cx={bx} cy={by} r="2.4" fill="#F6F5F0" stroke="rgba(0,0,0,0.34)" strokeWidth="0.8" />
                  <circle cx={bx - 0.8} cy={by - 0.5} r="0.65" fill="rgba(255,255,255,0.8)" />
                </g>
              );
            })}
            {isMale ? (
              <path
                d={`M${n(cxChest + m.bustSpacingX * cEff - 6)},366 L ${n(cxChest + m.bustSpacingX * cEff + 18 * cEff)},366 L ${n(cxChest + m.bustSpacingX * cEff + 17 * cEff)},394 L ${n(cxChest + m.bustSpacingX * cEff + 6 * cEff)},400 L ${n(cxChest + m.bustSpacingX * cEff - 5)},394 Z`}
                fill="rgba(0,0,0,0.05)"
                stroke="rgba(0,0,0,0.20)"
                strokeWidth="1.1"
              />
            ) : (
              <path
                d={`M${n(cxChest - m.bustSpacingX * cEff * 0.9)},${n(m.underBustY + 4)} Q ${n(waL + 16)},${n(m.waistY - 6)}, ${n(waL + 19)},${n(beltTopY)} ` +
                  `M${n(cxChest + m.bustSpacingX * cEff * 0.9)},${n(m.underBustY + 4)} Q ${n(waR - 16)},${n(m.waistY - 6)}, ${n(waR - 19)},${n(beltTopY)}`}
                stroke="rgba(0,0,0,0.16)"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
              />
            )}
          </g>
        );
      }

      case 'blazer':
      case 'suit-tie': {
        const isSuitTie = clothingStyle === 'suit-tie';
        const lapelMeetY = isMale ? 422 : 438;
        const botSpread = isMale ? 6 : 12;
        const tieTopY = 320 + colDipShift;
        return (
          <g>
            {isSuitTie && (
              <g>
                <path d={`M${n(colL + 2)},${n(colTopY)} L ${n(cxNeck)},${n(tieTopY)} L ${n(cxNeck - 19)},${n(tieTopY + 14)} L ${n(colL - 5)},${n(colTopY + 13)} Z`} fill="#F3F5F8" stroke="rgba(0,0,0,0.22)" strokeWidth="1.1" />
                <path d={`M${n(colR - 2)},${n(colTopY)} L ${n(cxNeck)},${n(tieTopY)} L ${n(cxNeck + 19)},${n(tieTopY + 14)} L ${n(colR + 5)},${n(colTopY + 13)} Z`} fill="#F3F5F8" stroke="rgba(0,0,0,0.22)" strokeWidth="1.1" />
                <path
                  d={`M${n(cxNeck - 5.5)},${n(tieTopY + 8)} L ${n(cxNeck + 5.5)},${n(tieTopY + 8)} L ${n(cxWaist + 9.5)},440 L ${n(cxWaist)},456 L ${n(cxWaist - 9.5)},440 Z`}
                  fill={shirtSecondaryColor}
                  stroke="rgba(0,0,0,0.28)"
                  strokeWidth="1.0"
                />
                <path
                  d={`M${n(cxNeck - 5.5)},${n(tieTopY + 8)} L ${n(cxNeck + 5.5)},${n(tieTopY + 8)} L ${n(cxWaist + 9.5)},440 L ${n(cxWaist)},456 L ${n(cxWaist - 9.5)},440 Z`}
                  fill={`url(#${uid}-shirtShade)`}
                  opacity="0.55"
                />
                <path
                  d={`M${n(cxNeck - 7.5)},${n(tieTopY - 2)} L ${n(cxNeck + 7.5)},${n(tieTopY - 2)} L ${n(cxNeck + 5)},${n(tieTopY + 12)} L ${n(cxNeck - 5)},${n(tieTopY + 12)} Z`}
                  fill={shirtSecondaryColor}
                  stroke="rgba(0,0,0,0.32)"
                  strokeWidth="1.1"
                />
              </g>
            )}

            <path d={leftOuterPanelPath} fill={shirtColor} />
            <path d={rightOuterPanelPath} fill={shirtColor} />
            {patternUrl && (
              <>
                <path d={leftOuterPanelPath} fill={patternUrl} opacity="0.85" />
                <path d={rightOuterPanelPath} fill={patternUrl} opacity="0.85" />
              </>
            )}
            <path d={leftOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.55" />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.55" />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />

            <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
              {renderChestVolumeOverlay(0.75)}
            </g>

            {/* Structured Notched Lapels rotating cleanly with torsoYaw & muscular trapezius */}
            <path
              d={`M${n(colL)},${n(colTopY)} L ${n(colL - (isMale ? 15 + effTrapBoost * 1.8 : 11) * cEff)},${n(colTopY + 44)} L ${n(colL + 2)},${n(colTopY + 54)} L ${n(colL - 5)},${n(colTopY + 66)} L ${n(cxWaist - 2)},${lapelMeetY} L ${n(colL + 5)},${n(colTopY + 8)} Z`}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="1.2"
            />
            <path
              d={`M${n(colL)},${n(colTopY)} L ${n(colL - (isMale ? 15 + effTrapBoost * 1.8 : 11) * cEff)},${n(colTopY + 44)} L ${n(colL + 2)},${n(colTopY + 54)} L ${n(colL - 5)},${n(colTopY + 66)} L ${n(cxWaist - 2)},${lapelMeetY} L ${n(colL + 5)},${n(colTopY + 8)} Z`}
              fill="rgba(255,255,255,0.08)"
            />
            <path
              d={`M${n(colR)},${n(colTopY)} L ${n(colR + (isMale ? 15 + effTrapBoost * 1.8 : 11) * cEff)},${n(colTopY + 44)} L ${n(colR - 2)},${n(colTopY + 54)} L ${n(colR + 5)},${n(colTopY + 66)} L ${n(cxWaist + 2)},${lapelMeetY} L ${n(colR - 5)},${n(colTopY + 8)} Z`}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="1.2"
            />
            <path
              d={`M${n(colR)},${n(colTopY)} L ${n(colR + (isMale ? 15 + effTrapBoost * 1.8 : 11) * cEff)},${n(colTopY + 44)} L ${n(colR - 2)},${n(colTopY + 54)} L ${n(colR + 5)},${n(colTopY + 66)} L ${n(cxWaist + 2)},${lapelMeetY} L ${n(colR - 5)},${n(colTopY + 8)} Z`}
              fill="rgba(255,255,255,0.08)"
            />

            {isMale ? (
              <>
                <path d={`M${n(cxChest + m.bustSpacingX * cEff - 4)},376 L ${n(cxChest + m.bustSpacingX * cEff + 18 * cEff)},373 L ${n(cxChest + m.bustSpacingX * cEff + 19 * cEff)},378 L ${n(cxChest + m.bustSpacingX * cEff - 3)},381 Z`} fill="rgba(0,0,0,0.28)" />
                <path d={`M${n(cxChest + m.bustSpacingX * cEff)},376 L ${n(cxChest + m.bustSpacingX * cEff + 8 * cEff)},367 L ${n(cxChest + m.bustSpacingX * cEff + 15 * cEff)},374 Z`} fill={shirtSecondaryColor} opacity="0.92" />
              </>
            ) : (
              <path
                d={`M${n(cxChest - (m.bustSpacingX + 6) * cEff)},${n(m.underBustY + 2)} Q ${n(waL + 13)},${n(m.waistY)}, ${n(hiL + 22)},536 ` +
                  `M${n(cxChest + (m.bustSpacingX + 6) * cEff)},${n(m.underBustY + 2)} Q ${n(waR - 13)},${n(m.waistY)}, ${n(hiR - 22)},536`}
                stroke="rgba(0,0,0,0.20)"
                strokeWidth="1.3"
                strokeLinecap="round"
                fill="none"
              />
            )}

            <path
              d={`M${n(waL + 7)},${n(m.waistY + 18)} L ${n(cxWaist - 19 * cEff)},${n(m.waistY + 20)} M${n(cxWaist + 19 * cEff)},${n(m.waistY + 20)} L ${n(waR - 7)},${n(m.waistY + 18)}`}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            <path d={`M${n(cxWaist - 2)},${lapelMeetY} L ${n(cxHip - botSpread)},540 M${n(cxWaist + 2)},${lapelMeetY} L ${n(cxHip + botSpread)},540`} stroke="rgba(0,0,0,0.26)" strokeWidth="1.2" />
            {isMale ? (
              <>
                <circle cx={cxWaist - 4} cy="436" r="3.5" fill="#23262E" stroke="rgba(255,255,255,0.25)" strokeWidth="0.9" />
                <circle cx={cxWaist - 4} cy="466" r="3.5" fill="#23262E" stroke="rgba(255,255,255,0.25)" strokeWidth="0.9" />
              </>
            ) : (
              <circle cx={cxWaist - 2} cy={n(m.waistY - 4)} r="3.2" fill="#23262E" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
            )}
          </g>
        );
      }

      case 'hoodie': {
        const pocketHalfW = clamp(m.waistHalfW * 0.78, 28, 44) * cEff;
        const ribY = isMale ? 488 : 494;
        const ribHalfW = (isMale ? m.waistHalfW + 3 : m.hipHalfW - 4) * cEff;
        const hoodTopY = colTopY - 2;
        const hoodDipY = 336 + colDipShift;
        return (
          <g>
            <path
              d={`M${n(colL - 4)},${n(hoodTopY)} C ${n(colL - 15)},${n(hoodTopY + 14)}, ${n(colL - 8)},${n(hoodDipY - 2)}, ${n(cxNeck)},${n(hoodDipY)} C ${n(colR + 8)},${n(hoodDipY - 2)}, ${n(colR + 15)},${n(hoodTopY + 14)}, ${n(colR + 4)},${n(hoodTopY)} C ${n(colR - 4)},${n(hoodTopY + 14)}, ${n(cxNeck + 16)},${n(hoodDipY - 18)}, ${n(cxNeck)},${n(hoodDipY - 16)} C ${n(cxNeck - 16)},${n(hoodDipY - 18)}, ${n(colL + 4)},${n(hoodTopY + 14)}, ${n(colL - 4)},${n(hoodTopY)} Z`}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="1.4"
            />
            <path
              d={`M${n(colL - 2)},${n(hoodTopY + 3)} C ${n(cxNeck - 18)},${n(hoodDipY - 22)}, ${n(cxNeck - 10)},${n(hoodDipY - 12)}, ${n(cxNeck)},${n(hoodDipY - 11)} C ${n(cxNeck + 10)},${n(hoodDipY - 12)}, ${n(cxNeck + 18)},${n(hoodDipY - 22)}, ${n(colR + 2)},${n(hoodTopY + 3)} C ${n(cxNeck + 16)},${n(hoodDipY - 26)}, ${n(cxNeck + 9)},${n(hoodDipY - 20)}, ${n(cxNeck)},${n(hoodDipY - 20)} C ${n(cxNeck - 9)},${n(hoodDipY - 20)}, ${n(cxNeck - 16)},${n(hoodDipY - 26)}, ${n(colL - 2)},${n(hoodTopY + 3)} Z`}
              fill={shirtSecondaryColor}
              opacity="0.45"
            />
            <circle cx={cxNeck - 11} cy={hoodDipY} r="2.1" fill="#9CA3AF" stroke="rgba(0,0,0,0.4)" strokeWidth="0.8" />
            <circle cx={cxNeck + 11} cy={hoodDipY} r="2.1" fill="#9CA3AF" stroke="rgba(0,0,0,0.4)" strokeWidth="0.8" />
            <path d={`M${n(cxNeck - 11)},${n(hoodDipY + 2)} C ${n(cxChest - 13)},364, ${n(cxChest - 14)},386, ${n(cxChest - 13)},406`} stroke={shirtSecondaryColor} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <path d={`M${n(cxNeck + 11)},${n(hoodDipY + 2)} C ${n(cxChest + 13)},366, ${n(cxChest + 14)},388, ${n(cxChest + 13)},410`} stroke={shirtSecondaryColor} strokeWidth="2.6" strokeLinecap="round" fill="none" />
            <line x1={cxChest - 13} y1="403" x2={cxChest - 13} y2="409" stroke="#D1D5DB" strokeWidth="2.8" strokeLinecap="round" />
            <line x1={cxChest + 13} y1="407" x2={cxChest + 13} y2="413" stroke="#D1D5DB" strokeWidth="2.8" strokeLinecap="round" />

            <path
              d={`M${n(cxWaist - pocketHalfW * 0.78)},442 L ${n(cxWaist + pocketHalfW * 0.78)},442 L ${n(cxWaist + pocketHalfW)},488 L ${n(cxWaist - pocketHalfW)},488 Z`}
              fill="rgba(0,0,0,0.08)"
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {/* Sculpted 3D fabric volume bulge inside the hoodie kangaroo pouch when hands rest inside */}
            {(((rp.leftPocket ?? 0) > 0.04 && !leftActive) || ((rp.rightPocket ?? 0) > 0.04 && !rightActive)) && (
              <g pointerEvents="none">
                {(
                  [
                    { side: 'left', raw: leftActive ? 0 : (rp.leftPocket ?? 0), dir: -1 },
                    { side: 'right', raw: rightActive ? 0 : (rp.rightPocket ?? 0), dir: 1 },
                  ] as const
                ).map(({ side, raw, dir }) => {
                  const v = clamp(raw, 0, 1);
                  const vis = v * v * (3 - 2 * v);
                  if (vis <= 0.03) return null;
                  const hoodieLightInt = clamp(lightIntensity ?? 0.78, 0.15, 1.25);
                  const hoodieBodySh = clamp(bodyShadowIntensity ?? 0.55, 0, 1);
                  const bx = cxWaist + dir * pocketHalfW * 0.42;
                  const by = 469;
                  const rxB = clamp(pocketHalfW * 0.34, 10, 15);
                  const ryB = 11.5;
                  return (
                    <g key={`hoodie-pkt-vol-${side}`} opacity={vis.toFixed(3)}>
                      {/* Soft underside pouch weight shadow */}
                      <ellipse
                        cx={n(bx - worldLight.x * 2.4)}
                        cy={n(by + 5.2)}
                        rx={n(rxB * 1.05)}
                        ry={n(ryB * 0.85)}
                        fill="#050812"
                        opacity={clamp((0.20 + hoodieBodySh * 0.22) * vis, 0.06, 0.36).toFixed(3)}
                      />
                      {/* Raised hand mound highlight pressing the kangaroo pouch forward */}
                      <ellipse
                        cx={n(bx + worldLight.x * 2.8)}
                        cy={n(by - 1.8)}
                        rx={n(rxB * 0.88)}
                        ry={n(ryB * 0.84)}
                        fill={adjustColor(shirtColor, 26)}
                        opacity={clamp(0.32 * hoodieLightInt * vis, 0.08, 0.38).toFixed(3)}
                      />
                      <ellipse
                        cx={n(bx + worldLight.x * 3.0)}
                        cy={n(by - 3.6)}
                        rx={n(rxB * 0.46)}
                        ry={n(ryB * 0.42)}
                        fill="#FFF9F2"
                        opacity={clamp(0.14 * hoodieLightInt * vis, 0.03, 0.18).toFixed(3)}
                      />
                      {/* Soft diagonal pouch tension fold from the side entrance */}
                      <path
                        d={`M${n(cxWaist + dir * pocketHalfW * 0.86)},464 Q ${n(bx + dir * 3)},478, ${n(bx - dir * 7)},483`}
                        stroke="rgba(0,0,0,0.22)"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </g>
                  );
                })}
              </g>
            )}
            <path
              d={`M${n(cxWaist - pocketHalfW * 0.78)},442 L ${n(cxWaist - pocketHalfW)},488 M${n(cxWaist + pocketHalfW * 0.78)},442 L ${n(cxWaist + pocketHalfW)},488`}
              stroke="rgba(0,0,0,0.32)"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
              <path
                d={`M${n(cxHip - ribHalfW - 10)},${ribY} Q ${n(cxHip)},${ribY + 6}, ${n(cxHip + ribHalfW + 10)},${ribY} L ${n(cxHip + ribHalfW + 12)},${ribY + 24} Q ${n(cxHip)},${ribY + 30}, ${n(cxHip - ribHalfW - 12)},${ribY + 24} Z`}
                fill={shirtColor}
                stroke="rgba(0,0,0,0.20)"
                strokeWidth="1.2"
              />
              <path
                d={`M${n(cxHip - ribHalfW - 10)},${ribY} Q ${n(cxHip)},${ribY + 6}, ${n(cxHip + ribHalfW + 10)},${ribY} L ${n(cxHip + ribHalfW + 12)},${ribY + 24} Q ${n(cxHip)},${ribY + 30}, ${n(cxHip - ribHalfW - 12)},${ribY + 24} Z`}
                fill="rgba(0,0,0,0.10)"
              />
              {[-42, -28, -14, 0, 14, 28, 42].map((dx) => (
                <line key={`rib-${dx}`} x1={cxHip + dx * cEff} y1={ribY + 3} x2={cxHip + dx * cEff} y2={ribY + 23} stroke="rgba(0,0,0,0.14)" strokeWidth="1.1" />
              ))}
            </g>
          </g>
        );
      }

      case 'turtleneck': {
        const tnTopY = colTopY - 16;
        const tnBotY = colTopY + 18;
        const tnTopL = Math.min(nBaseL - 1.8, cxNeck - 13);
        const tnTopR = Math.max(nBaseR + 1.8, cxNeck + 13);
        const tnMidX = (tnTopL + tnTopR) * 0.5;
        const tnHalfTop = (tnTopR - tnTopL) * 0.5;
        const tnPath = `M${n(tnTopL)},${n(tnTopY)} Q ${n(tnMidX)},${n(tnTopY + 5)}, ${n(tnTopR)},${n(tnTopY)} L ${n(colR + 2)},${n(tnBotY)} Q ${n(tnMidX)},${n(tnBotY + 8)}, ${n(colL - 2)},${n(tnBotY)} Z`;
        return (
          <g>
            <path
              d={tnPath}
              fill={shirtColor}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.2"
            />
            {patternUrl && (
              <path
                d={tnPath}
                fill={patternUrl}
                opacity="0.7"
              />
            )}
            <path
              d={tnPath}
              fill={`url(#${uid}-shirtShade)`}
            />
            <path d={`M${n(tnTopL - 1)},${n(tnTopY + 14)} Q ${n(tnMidX)},${n(tnTopY + 20)}, ${n(tnTopR + 1)},${n(tnTopY + 14)}`} stroke="rgba(0,0,0,0.20)" strokeWidth="1.5" fill="none" />
            {[-0.68, -0.34, 0, 0.34, 0.68].map((frac) => (
              <line key={`tn-${frac}`} x1={tnMidX + tnHalfTop * frac} y1={tnTopY + 3} x2={tnMidX + (tnHalfTop + 3.5) * frac} y2={tnBotY + 1} stroke="rgba(0,0,0,0.14)" strokeWidth="1.0" />
            ))}
            <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
              <path
                d={`M${n(cxHip - hipFullW)},494 Q ${n(cxHip)},500, ${n(cxHip + hipFullW)},494 L ${n(cxHip + hipFullW + 2)},516 Q ${n(cxHip)},522, ${n(cxHip - hipFullW - 2)},516 Z`}
                fill="rgba(0,0,0,0.10)"
                stroke="rgba(0,0,0,0.18)"
                strokeWidth="1.1"
              />
            </g>
          </g>
        );
      }

      case 'jacket': {
        const pocketW = (isMale ? 24 : 20) * cEff;
        const leftEdgeTop = cxChest - jacketOpenW;
        const rightEdgeTop = cxChest + jacketOpenW;
        const leftEdgeBot = cxHip - jacketOpenW - 3;
        const rightEdgeBot = cxHip + jacketOpenW + 3;
        return (
          <g>
            <path d={leftOuterPanelPath} fill={shirtColor} />
            <path d={rightOuterPanelPath} fill={shirtColor} />
            {patternUrl && (
              <>
                <path d={leftOuterPanelPath} fill={patternUrl} opacity="0.82" />
                <path d={rightOuterPanelPath} fill={patternUrl} opacity="0.82" />
              </>
            )}
            <path d={leftOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.52" />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.52" />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />

            {!isMale && (
              <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
                {renderChestVolumeOverlay(0.68)}
              </g>
            )}

            <path d={`M${n(colL)},${n(colTopY)} L ${n(colL - (15 + effTrapBoost * 1.6) * cEff)},${n(colTopY + 28)} L ${n(leftEdgeTop - 3)},346 L ${n(leftEdgeTop)},${n(colTopY + 24)} Z`} fill={shirtColor} stroke="rgba(0,0,0,0.28)" strokeWidth="1.2" />
            <path d={`M${n(colR)},${n(colTopY)} L ${n(colR + (15 + effTrapBoost * 1.6) * cEff)},${n(colTopY + 28)} L ${n(rightEdgeTop + 3)},346 L ${n(rightEdgeTop)},${n(colTopY + 24)} Z`} fill={shirtColor} stroke="rgba(0,0,0,0.28)" strokeWidth="1.2" />

            <path d={`M${n(leftEdgeTop)},348 L ${n(leftEdgeBot)},540 M${n(rightEdgeTop)},348 L ${n(rightEdgeBot)},540`} stroke="rgba(0,0,0,0.30)" strokeWidth="1.7" />
            <path
              d={`M${n(leftEdgeTop - 4.5)},350 L ${n(leftEdgeBot - 4.5)},538 M${n(rightEdgeTop + 4.5)},350 L ${n(rightEdgeBot + 4.5)},538`}
              stroke="rgba(255,255,255,0.20)"
              strokeWidth="1.0"
              strokeDasharray="3.5 2.5"
            />

            <rect x={leftEdgeTop - 7 - pocketW} y="368" width={pocketW} height="24" rx="2" fill="rgba(0,0,0,0.08)" stroke="rgba(0,0,0,0.24)" strokeWidth="1.1" />
            <path d={`M${leftEdgeTop - 8 - pocketW},368 L ${leftEdgeTop - 6},368 L ${leftEdgeTop - 7 - pocketW / 2},378 Z`} fill={shirtColor} stroke="rgba(0,0,0,0.26)" strokeWidth="1.0" />
            <circle cx={leftEdgeTop - 7 - pocketW / 2} cy="375" r="2.0" fill="#D4AF37" stroke="rgba(0,0,0,0.4)" strokeWidth="0.6" />

            <rect x={rightEdgeTop + 7} y="368" width={pocketW} height="24" rx="2" fill="rgba(0,0,0,0.08)" stroke="rgba(0,0,0,0.24)" strokeWidth="1.1" />
            <path d={`M${rightEdgeTop + 6},368 L ${rightEdgeTop + 8 + pocketW},368 L ${rightEdgeTop + 7 + pocketW / 2},378 Z`} fill={shirtColor} stroke="rgba(0,0,0,0.26)" strokeWidth="1.0" />
            <circle cx={rightEdgeTop + 7 + pocketW / 2} cy="375" r="2.0" fill="#D4AF37" stroke="rgba(0,0,0,0.4)" strokeWidth="0.6" />

            {[368, 408, 448, 488].map((by) => {
              const t = (by - 348) / 192;
              return (
                <circle key={`jk-${by}`} cx={lerp(leftEdgeTop, leftEdgeBot, t) - 3.5} cy={by} r="2.2" fill="#CBD5E1" stroke="rgba(0,0,0,0.42)" strokeWidth="0.7" />
              );
            })}
          </g>
        );
      }

      case 'cardigan': {
        const pocketW = (isMale ? 25 : 20) * cEff;
        const leftMid = cxWaist - cardiOpenW;
        const rightMid = cxWaist + cardiOpenW;
        const leftBot = cxHip - cardiOpenW - 2;
        const rightBot = cxHip + cardiOpenW + 2;
        return (
          <g>
            <path d={leftOuterPanelPath} fill={shirtColor} />
            <path d={rightOuterPanelPath} fill={shirtColor} />
            {patternUrl && (
              <>
                <path d={leftOuterPanelPath} fill={patternUrl} opacity="0.86" />
                <path d={rightOuterPanelPath} fill={patternUrl} opacity="0.86" />
              </>
            )}
            <path d={leftOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-shirtShade)`} />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.52" />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-torsoCylShade)`} opacity="0.52" />
            <path d={leftOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />
            <path d={rightOuterPanelPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.52 + effBodyShadow * 0.44).toFixed(3)} />

            {!isMale && (
              <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
                {renderChestVolumeOverlay(0.68)}
              </g>
            )}

            <path d={`M${n(colL)},${n(colTopY)} L ${n(leftMid)},414 L ${n(leftBot)},540`} stroke="rgba(0,0,0,0.22)" strokeWidth="6.0" strokeLinecap="round" fill="none" />
            <path d={`M${n(colL)},${n(colTopY)} L ${n(leftMid)},414 L ${n(leftBot)},540`} stroke={shirtColor} strokeWidth="4.0" strokeLinecap="round" fill="none" />
            <path d={`M${n(colR)},${n(colTopY)} L ${n(rightMid)},414 L ${n(rightBot)},540`} stroke="rgba(0,0,0,0.22)" strokeWidth="6.0" strokeLinecap="round" fill="none" />
            <path d={`M${n(colR)},${n(colTopY)} L ${n(rightMid)},414 L ${n(rightBot)},540`} stroke={shirtColor} strokeWidth="4.0" strokeLinecap="round" fill="none" />

            {[420, 450, 480, 510].map((by) => {
              const t = (by - 414) / 126;
              return (
                <circle key={`cd-${by}`} cx={lerp(leftMid, leftBot, t) - 1} cy={by} r="2.9" fill="#4A3022" stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
              );
            })}
            <rect x={leftMid - 7 - pocketW} y="472" width={pocketW} height="32" rx="4" fill="rgba(0,0,0,0.06)" stroke="rgba(0,0,0,0.18)" strokeWidth="1.1" />
            <rect x={rightMid + 7} y="472" width={pocketW} height="32" rx="4" fill="rgba(0,0,0,0.06)" stroke="rgba(0,0,0,0.18)" strokeWidth="1.1" />
          </g>
        );
      }

      case 'plunge-blouse': {
        const plungeY = isMale ? 372 + colDipShift : 398;
        const plungePath =
          `M${n(colL)},${n(colTopY)} C ${n(lerp(colL, cxChest, 0.36))},${n(lerp(colTopY, plungeY, 0.54))}, ${n(cxChest - 7)},${n(plungeY - 20)}, ${n(cxChest)},${n(plungeY)} ` +
          `C ${n(cxChest + 7)},${n(plungeY - 20)}, ${n(lerp(colR, cxChest, 0.36))},${n(lerp(colTopY, plungeY, 0.54))}, ${n(colR)},${n(colTopY)}`;
        return (
          <g>
            {/* Sculpted couture plunge-neckline facing & delicate surplice wrap folds */}
            <path d={plungePath} stroke={shirtColor} strokeWidth={isMale ? '5.2' : '4.2'} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <path d={plungePath} stroke="rgba(0,0,0,0.26)" strokeWidth="1.6" strokeLinejoin="round" fill="none" />
            <path d={plungePath} stroke="rgba(255,255,255,0.18)" strokeWidth="0.95" strokeLinejoin="round" fill="none" transform="translate(0, 1.8)" />
            {/* Soft wrap drape lines radiating from deep plunge toward cinched waist */}
            <path
              d={`M${n(cxChest)},${n(plungeY)} C ${n(cxChest - 6)},${n(plungeY + 18)}, ${n(waL + 16)},${n(m.waistY - 12)}, ${n(waL + 10)},${n(beltTopY)} ` +
                `M${n(cxChest + 1.5)},${n(plungeY + 4)} C ${n(cxChest + 8)},${n(plungeY + 20)}, ${n(waR - 18)},${n(m.waistY - 12)}, ${n(waR - 14)},${n(beltTopY)}`}
              stroke="rgba(0,0,0,0.18)"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      }

      case 'sweetheart-top': {
        const strapInnerL = lerp(colL, acromionXL, 0.44);
        const strapInnerR = lerp(colR, acromionXR, 0.44);
        const strYL = lerp(296, acromionYL, 0.46);
        const strYR = lerp(296, acromionYR, 0.46);
        const archY = isMale ? 344 : 358;
        const dipY = isMale ? 356 : 386;
        const bustPeakLX = cxChest - m.bustSpacingX * cEff * 0.78;
        const bustPeakRX = cxChest + m.bustSpacingX * cEff * 0.78;
        const sweetheartPath =
          `M${n(strapInnerL)},${n(strYL)} ` +
          `C ${n(strapInnerL - 1)},${n(archY - 6)}, ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(bustPeakLX)},${n(archY)} ` +
          `C ${n(lerp(bustPeakLX, cxChest, 0.56))},${n(archY + 4)}, ${n(cxChest - 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
          `C ${n(cxChest + 6)},${n(dipY - 10)}, ${n(lerp(bustPeakRX, cxChest, 0.56))},${n(archY + 4)}, ${n(bustPeakRX)},${n(archY)} ` +
          `C ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(strapInnerR + 1)},${n(archY - 6)}, ${n(strapInnerR)},${n(strYR)}`;
        return (
          <g>
            {/* Delicate sweetheart piping & sculpted bustier princess seams */}
            <path d={sweetheartPath} stroke="rgba(0,0,0,0.24)" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <path d={sweetheartPath} stroke="rgba(255,255,255,0.22)" strokeWidth="1.0" strokeLinecap="round" fill="none" transform="translate(0, 1.8)" />
            <path
              d={`M${n(bustPeakLX)},${n(archY + 8)} C ${n(bustPeakLX - 2)},${n(m.underBustY)}, ${n(waL + 14)},${n(m.waistY - 8)}, ${n(waL + 14)},${n(beltTopY)} ` +
                `M${n(bustPeakRX)},${n(archY + 8)} C ${n(bustPeakRX + 2)},${n(m.underBustY)}, ${n(waR - 14)},${n(m.waistY - 8)}, ${n(waR - 14)},${n(beltTopY)}`}
              stroke="rgba(0,0,0,0.16)"
              strokeWidth="1.25"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      }

      case 'floral-dress': {
        const strapInnerL = lerp(colL, acromionXL, 0.44);
        const strapInnerR = lerp(colR, acromionXR, 0.44);
        const strYL = lerp(296, acromionYL, 0.46);
        const strYR = lerp(296, acromionYR, 0.46);
        const archY = isMale ? 344 : 356;
        const dipY = isMale ? 356 : 378;
        const bustPeakLX = cxChest - m.bustSpacingX * cEff * 0.78;
        const bustPeakRX = cxChest + m.bustSpacingX * cEff * 0.78;
        const necklinePath =
          `M${n(strapInnerL)},${n(strYL)} ` +
          `C ${n(strapInnerL - 1)},${n(archY - 6)}, ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(bustPeakLX)},${n(archY)} ` +
          `C ${n(lerp(bustPeakLX, cxChest, 0.56))},${n(archY + 4)}, ${n(cxChest - 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
          `C ${n(cxChest + 6)},${n(dipY - 10)}, ${n(lerp(bustPeakRX, cxChest, 0.56))},${n(archY + 4)}, ${n(bustPeakRX)},${n(archY)} ` +
          `C ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(strapInnerR + 1)},${n(archY - 6)}, ${n(strapInnerR)},${n(strYR)}`;
        const lSkirt = hiL - dressFlare * cEff;
        const rSkirt = hiR + dressFlare * cEff;
        const sashY = m.waistY - 2;
        const bowX = cxWaist + (isMale ? 0 : 12 * cEff);
        return (
          <g>
            {/* Delicate boutique neckline piping */}
            <path d={necklinePath} stroke="rgba(255,255,255,0.34)" strokeWidth="2.0" strokeLinecap="round" fill="none" />
            <path d={necklinePath} stroke="rgba(0,0,0,0.20)" strokeWidth="1.2" strokeLinecap="round" fill="none" />
            {/* Soft vertical A-line skirt gathers & swaying drape shadows */}
            <g clipPath={`url(#${uid}-torsoGarmentClip)`} pointerEvents="none">
              {[-0.62, -0.28, 0.06, 0.38, 0.68].map((f, idx) => {
                const topX = cxWaist + f * (m.waistHalfW * 0.82) * cEff;
                const botX = cxHip + f * ((rSkirt - lSkirt) * 0.44);
                return (
                  <path
                    key={`fl-fold-${idx}`}
                    d={`M${n(topX)},${n(sashY + 9)} Q ${n(lerp(topX, botX, 0.55) + f * 3)},${n(lerp(sashY + 9, 636, 0.52))}, ${n(botX)},639`}
                    stroke={idx % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.14)'}
                    strokeWidth={idx % 2 === 0 ? '2.4' : '1.6'}
                    strokeLinecap="round"
                    fill="none"
                  />
                );
              })}
              {/* Delicate scalloped hem trim */}
              <path
                d={`M${n(lSkirt)},634 Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},643, ${n(cxHip)},640 Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},643, ${n(rSkirt)},634`}
                stroke="rgba(255,255,255,0.34)"
                strokeWidth="2.2"
                strokeDasharray="4 2.5"
                fill="none"
              />
            </g>
            {/* Cinched satin waist sash & romantic tied ribbon bow */}
            <path
              d={`M${n(waL - 0.5)},${n(sashY)} Q ${n(cxWaist)},${n(sashY + 5.5)}, ${n(waR + 0.5)},${n(sashY)} ` +
                `L ${n(waR + 1.5)},${n(sashY + 9.5)} Q ${n(cxWaist)},${n(sashY + 15)}, ${n(waL - 1.5)},${n(sashY + 9.5)} Z`}
              fill={shirtSecondaryColor}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="0.95"
            />
            <path
              d={`M${n(waL)},${n(sashY + 2.5)} Q ${n(cxWaist)},${n(sashY + 8)}, ${n(waR)},${n(sashY + 2.5)}`}
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1.0"
              fill="none"
            />
            {/* Tied ribbon bow loops & flowing satin tails */}
            <path
              d={`M${n(bowX - 1)},${n(sashY + 7)} C ${n(bowX - 9)},${n(sashY + 24)}, ${n(bowX - 12)},${n(sashY + 42)}, ${n(bowX - 10)},${n(sashY + 56)} ` +
                `M${n(bowX + 1)},${n(sashY + 7)} C ${n(bowX + 6)},${n(sashY + 22)}, ${n(bowX + 9)},${n(sashY + 38)}, ${n(bowX + 7)},${n(sashY + 52)}`}
              stroke={shirtSecondaryColor}
              strokeWidth="3.2"
              strokeLinecap="round"
              fill="none"
            />
            <ellipse cx={n(bowX - 6.5)} cy={n(sashY + 6.5)} rx="6.2" ry="3.6" transform={`rotate(-18 ${n(bowX - 6.5)} ${n(sashY + 6.5)})`} fill={shirtSecondaryColor} stroke="rgba(0,0,0,0.22)" strokeWidth="0.85" />
            <ellipse cx={n(bowX + 6.5)} cy={n(sashY + 6.5)} rx="6.2" ry="3.6" transform={`rotate(18 ${n(bowX + 6.5)} ${n(sashY + 6.5)})`} fill={shirtSecondaryColor} stroke="rgba(0,0,0,0.22)" strokeWidth="0.85" />
            <circle cx={n(bowX)} cy={n(sashY + 6.8)} r="2.7" fill={shirtSecondaryColor} stroke="rgba(0,0,0,0.28)" strokeWidth="0.85" />
          </g>
        );
      }

      case 'dark-goth-dress': {
        const archY = isMale ? 344 : 356;
        const dipY = isMale ? 356 : 382;
        const bustPeakLX = cxChest - m.bustSpacingX * cEff * 0.76;
        const bustPeakRX = cxChest + m.bustSpacingX * cEff * 0.76;
        const neckW = m.neckBaseHalfW * lerp(1, c, 0.5) - 1;
        const lSkirt = hiL - dressFlare * cEff;
        const rSkirt = hiR + dressFlare * cEff;
        // Sheer gothic filigree lace upper yoke rising to Victorian scalloped choker collar
        const yokePath =
          `M${n(cxNeck - neckW)},288 Q ${n(cxNeck)},293, ${n(cxNeck + neckW)},288 ` +
          `Q ${n(scapPeakXR)},${n(scapPeakYR + 1)}, ${n(acromionXR)},${n(acromionYR + 2)} ` +
          `C ${n(lerp(acromionXR, bustPeakRX, 0.5))},${n(archY - 8)}, ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(bustPeakRX)},${n(archY)} ` +
          `C ${n(lerp(bustPeakRX, cxChest, 0.55))},${n(archY + 4)}, ${n(cxChest + 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
          `C ${n(cxChest - 6)},${n(dipY - 10)}, ${n(lerp(bustPeakLX, cxChest, 0.55))},${n(archY + 4)}, ${n(bustPeakLX)},${n(archY)} ` +
          `C ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(lerp(acromionXL, bustPeakLX, 0.5))},${n(archY - 8)}, ${n(acromionXL)},${n(acromionYL + 2)} ` +
          `Q ${n(scapPeakXL)},${n(scapPeakYL + 1)}, ${n(cxNeck - neckW)},288 Z`;
        const bodiceTopPath =
          `M${n(acromionXL)},${n(acromionYL + 2)} ` +
          `C ${n(lerp(acromionXL, bustPeakLX, 0.5))},${n(archY - 8)}, ${n(bustPeakLX - 10)},${n(archY - 2)}, ${n(bustPeakLX)},${n(archY)} ` +
          `C ${n(lerp(bustPeakLX, cxChest, 0.55))},${n(archY + 4)}, ${n(cxChest - 6)},${n(dipY - 10)}, ${n(cxChest)},${n(dipY)} ` +
          `C ${n(cxChest + 6)},${n(dipY - 10)}, ${n(lerp(bustPeakRX, cxChest, 0.55))},${n(archY + 4)}, ${n(bustPeakRX)},${n(archY)} ` +
          `C ${n(bustPeakRX + 10)},${n(archY - 2)}, ${n(lerp(acromionXR, bustPeakRX, 0.5))},${n(archY - 8)}, ${n(acromionXR)},${n(acromionYR + 2)}`;
        const laceTopY = dipY + 12;
        const laceBotY = m.waistY + 6;
        const laceRows = [0, 0.25, 0.5, 0.75, 1];
        return (
          <g>
            {/* Sheer black filigree gothic mesh yoke over collarbone */}
            <path d={yokePath} fill="#121018" opacity="0.46" />
            <path d={yokePath} fill={`url(#${uid}-clothPat-lace-goth)`} opacity="0.82" />
            {/* Victorian velvet & lace choker collar with silver-framed gothic gem */}
            <path
              d={`M${n(cxNeck - neckW - 1)},286 Q ${n(cxNeck)},292, ${n(cxNeck + neckW + 1)},286 L ${n(cxNeck + neckW + 2)},296 Q ${n(cxNeck)},302, ${n(cxNeck - neckW - 2)},296 Z`}
              fill="#14111B"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="0.8"
            />
            <ellipse cx={n(cxNeck)} cy="297" rx="4.4" ry="5.6" fill="#C4CBD6" stroke="#181520" strokeWidth="0.9" />
            <ellipse cx={n(cxNeck)} cy="297" rx="2.7" ry="3.8" fill="#7A1428" />
            <circle cx={n(cxNeck - 0.9)} cy="295.4" r="0.9" fill="#FFFFFF" opacity="0.75" />

            {/* Scalloped velvet sweetheart bodice rim */}
            <path d={bodiceTopPath} stroke="#0E0C14" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d={bodiceTopPath} stroke="rgba(210,218,232,0.26)" strokeWidth="1.1" strokeDasharray="2.2 2.2" strokeLinecap="round" fill="none" transform="translate(0, -1.6)" />

            {/* Structured velvet corset boning & metallic eyelet crisscross lacing */}
            <path
              d={`M${n(cxChest - 13 * cEff)},${n(laceTopY - 4)} L ${n(cxWaist - 10 * cEff)},${n(laceBotY + 4)} ` +
                `M${n(cxChest + 13 * cEff)},${n(laceTopY - 4)} L ${n(cxWaist + 10 * cEff)},${n(laceBotY + 4)} ` +
                `M${n(bustPeakLX - 2)},${n(archY + 12)} Q ${n(waL + 12)},${n(m.waistY - 6)}, ${n(waL + 10)},${n(laceBotY + 4)} ` +
                `M${n(bustPeakRX + 2)},${n(archY + 12)} Q ${n(waR - 12)},${n(m.waistY - 6)}, ${n(waR - 10)},${n(laceBotY + 4)}`}
              stroke="rgba(0,0,0,0.42)"
              strokeWidth="1.5"
              strokeLinecap="round"
              fill="none"
            />
            {laceRows.map((t, idx) => {
              const y = lerp(laceTopY, laceBotY, t);
              const halfW = lerp(9.5, 6.8, t) * cEff;
              const cx = lerp(cxChest, cxWaist, t);
              const nextY = idx < laceRows.length - 1 ? lerp(laceTopY, laceBotY, laceRows[idx + 1]) : null;
              const nextHalfW = idx < laceRows.length - 1 ? lerp(9.5, 6.8, laceRows[idx + 1]) * cEff : 0;
              const nextCx = idx < laceRows.length - 1 ? lerp(cxChest, cxWaist, laceRows[idx + 1]) : cx;
              return (
                <g key={`goth-lace-${idx}`}>
                  {nextY !== null && (
                    <path
                      d={`M${n(cx - halfW)},${n(y)} L ${n(nextCx + nextHalfW)},${n(nextY)} M${n(cx + halfW)},${n(y)} L ${n(nextCx - nextHalfW)},${n(nextY)}`}
                      stroke="#14111B"
                      strokeWidth="1.55"
                      strokeLinecap="round"
                    />
                  )}
                  <circle cx={n(cx - halfW)} cy={n(y)} r="1.45" fill="#CBD5E1" stroke="#0E0C14" strokeWidth="0.6" />
                  <circle cx={n(cx + halfW)} cy={n(y)} r="1.45" fill="#CBD5E1" stroke="#0E0C14" strokeWidth="0.6" />
                </g>
              );
            })}

            {/* Gothic waist V-peak corset point & dramatic pleated velvet skirt + double lace hem */}
            <path
              d={`M${n(waL)},${n(m.waistY + 1)} Q ${n(lerp(waL, cxWaist, 0.55))},${n(m.waistY + 7)}, ${n(cxWaist)},${n(m.waistY + 18)} ` +
                `Q ${n(lerp(waR, cxWaist, 0.55))},${n(m.waistY + 7)}, ${n(waR)},${n(m.waistY + 1)}`}
              stroke="rgba(0,0,0,0.44)"
              strokeWidth="2.0"
              fill="none"
            />
            <g clipPath={`url(#${uid}-torsoGarmentClip)`} pointerEvents="none">
              {[-0.68, -0.34, 0, 0.34, 0.68].map((f, idx) => {
                const topX = cxWaist + f * (m.waistHalfW * 0.86) * cEff;
                const botX = cxHip + f * ((rSkirt - lSkirt) * 0.45);
                return (
                  <path
                    key={`goth-fold-${idx}`}
                    d={`M${n(topX)},${n(m.waistY + 12)} Q ${n(lerp(topX, botX, 0.52))},${n(lerp(m.waistY + 12, 640, 0.5))}, ${n(botX)},644`}
                    stroke={idx % 2 === 0 ? 'rgba(0,0,0,0.34)' : 'rgba(255,255,255,0.08)'}
                    strokeWidth={idx % 2 === 0 ? '3.0' : '1.5'}
                    strokeLinecap="round"
                    fill="none"
                  />
                );
              })}
              {/* Scalloped black gothic lace hem border */}
              <path
                d={`M${n(lSkirt - 2)},633 Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},642, ${n(cxHip)},639 Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},642, ${n(rSkirt + 2)},633 ` +
                  `L ${n(rSkirt + 2)},649 L ${n(lSkirt - 2)},649 Z`}
                fill="#0D0B12"
                opacity="0.72"
              />
              <path
                d={`M${n(lSkirt)},635 Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},644, ${n(cxHip)},641 Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},644, ${n(rSkirt)},635`}
                stroke="rgba(220,226,238,0.28)"
                strokeWidth="1.6"
                strokeDasharray="3 2.2"
                fill="none"
              />
            </g>
          </g>
        );
      }

      case 'punk-newwave-dress': {
        const strapInnerL = lerp(colL, acromionXL, 0.24);
        const strapOuterL = lerp(colL, acromionXL, 0.66);
        const strYL = lerp(296, acromionYL, 0.36);
        const dipY = isMale ? 356 : 374;
        const rightStartY = isMale ? 356 : 358;
        const lSkirt = hiL - dressFlare * cEff;
        const rSkirt = hiR + dressFlare * cEff;
        const asymNeckPath =
          `M${n(strapInnerL)},${n(strYL)} ` +
          `C ${n(lerp(strapInnerL, cxChest, 0.45))},${n(dipY - 16)}, ${n(cxChest - 10)},${n(dipY)}, ${n(cxChest + 4)},${n(dipY)} ` +
          `C ${n(lerp(cxChest, apR, 0.58))},${n(dipY - 2)}, ${n(apR - 6)},${n(rightStartY)}, ${n(apR)},${n(m.armpitY)}`;
        // Studded diagonal leather harness strap crossing the bare right shoulder
        const harTopX = lerp(colR, acromionXR, 0.44);
        const harTopY = lerp(296, acromionYR, 0.44);
        const harEndX = cxChest - 8 * cEff;
        const harEndY = dipY - 1;
        const beltY = m.waistY - 3;
        const beltHLocal = 12;
        return (
          <g>
            {/* Asymmetric slashed neckline black leather piping */}
            <path d={asymNeckPath} stroke="#14161D" strokeWidth="2.8" strokeLinecap="round" fill="none" />
            <path d={asymNeckPath} stroke="rgba(255,255,255,0.20)" strokeWidth="0.9" strokeLinecap="round" fill="none" transform="translate(0, 1.5)" />

            {/* Studded black leather diagonal harness strap over right shoulder */}
            <path
              d={`M${n(harTopX)},${n(harTopY)} Q ${n(lerp(harTopX, harEndX, 0.48) + 4)},${n(lerp(harTopY, harEndY, 0.52))}, ${n(harEndX)},${n(harEndY)}`}
              stroke="#14161D"
              strokeWidth="6.2"
              strokeLinecap="round"
              fill="none"
            />
            {[0.18, 0.42, 0.66, 0.88].map((t, idx) => {
              const sx = lerp(harTopX, harEndX, t) + 4 * 2 * t * (1 - t);
              const sy = lerp(harTopY, harEndY, t);
              return (
                <rect
                  key={`pk-hstud-${idx}`}
                  x={(sx - 1.6).toFixed(1)}
                  y={(sy - 1.6).toFixed(1)}
                  width="3.2"
                  height="3.2"
                  transform={`rotate(45 ${sx.toFixed(1)} ${sy.toFixed(1)})`}
                  fill="#E2E8F0"
                  stroke="#0F1117"
                  strokeWidth="0.6"
                />
              );
            })}

            {/* Two boutique silver safety-pins accented along the left structured shoulder strap */}
            {[0.32, 0.66].map((t, idx) => {
              const px = lerp(strapInnerL, strapOuterL, t);
              const py = strYL + 6 + idx * 5;
              return (
                <g key={`pk-pin-${idx}`} transform={`translate(${px.toFixed(1)} ${py.toFixed(1)}) rotate(-16)`}>
                  <rect x="-5.5" y="-1.6" width="11" height="3.2" rx="1.6" fill="none" stroke="#E2E8F0" strokeWidth="1.25" />
                  <circle cx="4.8" cy="0" r="1.4" fill="#CBD5E1" stroke="#1E293B" strokeWidth="0.5" />
                </g>
              );
            })}

            {/* Asymmetric boutique metallic front zipper from neckline to waist */}
            <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
              <path
                d={`M${n(cxChest + 10 * cEff)},${n(dipY + 1)} L ${n(cxWaist + 15 * cEff)},${n(beltY)}`}
                stroke="#14161D"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d={`M${n(cxChest + 10 * cEff)},${n(dipY + 1)} L ${n(cxWaist + 15 * cEff)},${n(beltY)}`}
                stroke="#E2E8F0"
                strokeWidth="1.7"
                strokeDasharray="2.0 1.8"
                strokeLinecap="round"
              />
              {/* Silver zipper pull ring */}
              <circle cx={n(cxChest + 11 * cEff)} cy={n(dipY + 7)} r="2.7" fill="none" stroke="#F1F5F9" strokeWidth="1.2" />

              {/* Edgy asymmetric skirt pleats + layered black tulle underskirt trim */}
              {[-0.58, -0.22, 0.16, 0.54].map((f, idx) => {
                const topX = cxWaist + f * (m.waistHalfW * 0.85) * cEff;
                const botX = cxHip + f * ((rSkirt - lSkirt) * 0.44);
                const endY = lerp(620, 644, (f + 0.7) / 1.4);
                return (
                  <path
                    key={`pk-fold-${idx}`}
                    d={`M${n(topX)},${n(beltY + beltHLocal)} L ${n(botX)},${n(endY)}`}
                    stroke="rgba(0,0,0,0.28)"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                );
              })}
              {/* Layered black contrast trim along asymmetric boutique mini-skirt hem */}
              <path
                d={`M${n(lSkirt)},618 Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},628, ${n(cxHip)},636 Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},649, ${n(rSkirt)},642`}
                stroke="#11131A"
                strokeWidth="4.2"
                fill="none"
              />
              <path
                d={`M${n(lSkirt)},616 Q ${n(cxHip - (cxHip - lSkirt) * 0.45)},626, ${n(cxHip)},634 Q ${n(cxHip + (rSkirt - cxHip) * 0.45)},647, ${n(rSkirt)},640`}
                stroke="rgba(241,245,249,0.34)"
                strokeWidth="1.1"
                strokeDasharray="4 2"
                fill="none"
              />
            </g>

            {/* Statement studded black leather waist belt with silver O-ring & double draped curb chains */}
            <path
              d={`M${n(waL - 1.5)},${n(beltY)} Q ${n(cxWaist)},${n(beltY + 6)}, ${n(waR + 1.5)},${n(beltY)} ` +
                `L ${n(waR + 2.8)},${n(beltY + beltHLocal)} Q ${n(cxWaist)},${n(beltY + beltHLocal + 6)}, ${n(waL - 2.8)},${n(beltY + beltHLocal)} Z`}
              fill="#15171F"
              stroke="rgba(0,0,0,0.45)"
              strokeWidth="1.0"
            />
            {[-0.74, -0.46, -0.22, 0.22, 0.46, 0.74].map((t, idx) => {
              const bx = cxWaist + t * m.waistHalfW * cEff;
              const by = beltY + beltHLocal * 0.5 + (1 - t * t) * 5.2;
              return (
                <rect
                  key={`pk-bstud-${idx}`}
                  x={(bx - 1.9).toFixed(1)}
                  y={(by - 1.9).toFixed(1)}
                  width="3.8"
                  height="3.8"
                  transform={`rotate(45 ${bx.toFixed(1)} ${by.toFixed(1)})`}
                  fill="#E2E8F0"
                  stroke="#0F1117"
                  strokeWidth="0.6"
                />
              );
            })}
            {/* Silver O-ring centerpiece */}
            <circle cx={n(cxWaist)} cy={n(beltY + beltHLocal * 0.5 + 5.6)} r="5.6" fill="none" stroke="#E2E8F0" strokeWidth="2.3" />
            <circle cx={n(cxWaist)} cy={n(beltY + beltHLocal * 0.5 + 5.6)} r="5.6" fill="none" stroke="#0F1117" strokeWidth="0.6" />
            {/* Double draped silver hip chains */}
            <path
              d={`M${n(cxWaist + 5)},${n(beltY + beltHLocal + 3)} Q ${n(lerp(cxWaist, hiR, 0.52))},${n(beltY + beltHLocal + 38)}, ${n(waR + 4)},${n(beltY + beltHLocal + 4)}`}
              stroke="#DCE3EC"
              strokeWidth="1.9"
              strokeDasharray="3.2 1.6"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M${n(cxWaist + 5)},${n(beltY + beltHLocal + 5)} Q ${n(lerp(cxWaist, hiR, 0.56))},${n(beltY + beltHLocal + 54)}, ${n(waR + 5)},${n(beltY + beltHLocal + 6)}`}
              stroke="#B8C4D4"
              strokeWidth="1.5"
              strokeDasharray="2.8 1.6"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        );
      }
    }
  };

  // Neck accessories following 3D neck rotation
  const renderAccessory = () => {
    if (clothingAccessory === 'none') return null;
    const nw = m.neckBaseHalfW * lerp(1, c, 0.5);

    switch (clothingAccessory) {
      case 'necklace-gold':
      case 'necklace-silver': {
        const isGold = clothingAccessory === 'necklace-gold';
        const chainColor = isGold ? '#E5B95C' : '#D5DCE4';
        const chainShadow = isGold ? '#8B6218' : '#64748B';
        const dropY =
          clothingStyle === 'plunge-blouse' ||
          clothingStyle === 'sweetheart-top' ||
          clothingStyle === 'floral-dress' ||
          clothingStyle === 'punk-newwave-dress'
            ? 348
            : clothingStyle === 'vneck' || clothingStyle === 'off-shoulder' || clothingStyle === 'tank-top'
              ? 344
              : 334;
        const dropX = lerp(cxNeck, cxChest, 0.6);
        return (
          <g>
            <path
              d={`M${n(cxNeck - nw - 2)},295 C ${n(cxNeck - nw * 0.6)},318, ${n(dropX - 7)},328, ${n(dropX)},${dropY - 4} C ${n(dropX + 7)},328, ${n(cxNeck + nw * 0.6)},318, ${n(cxNeck + nw + 2)},295`}
              stroke="rgba(35,14,8,0.22)"
              strokeWidth="2.2"
              fill="none"
              transform="translate(0.8, 1.4)"
            />
            <path
              d={`M${n(cxNeck - nw - 2)},295 C ${n(cxNeck - nw * 0.6)},318, ${n(dropX - 7)},328, ${n(dropX)},${dropY - 4} C ${n(dropX + 7)},328, ${n(cxNeck + nw * 0.6)},318, ${n(cxNeck + nw + 2)},295`}
              stroke={chainColor}
              strokeWidth="1.8"
              fill="none"
            />
            <ellipse cx={dropX + 0.7} cy={dropY + 2.4} rx="4.2" ry="5.4" fill="rgba(35,14,8,0.24)" />
            <ellipse cx={dropX} cy={dropY + 1} rx="4.1" ry="5.3" fill={chainColor} stroke={chainShadow} strokeWidth="0.9" />
            <ellipse cx={dropX - 1.2} cy={dropY - 0.6} rx="1.3" ry="1.8" fill="#FFFFFF" opacity="0.82" />
          </g>
        );
      }

      case 'necklace-pearl': {
        const pearls = [-0.95, -0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72, 0.95].map((t) => ({
          x: cxNeck + t * (nw + 3),
          y: 317.5 - t * t * 20,
        }));
        return (
          <g>
            {pearls.map((p, idx) => (
              <g key={`pearl-${idx}`}>
                <circle cx={p.x + 0.6} cy={p.y + 1.1} r="3.2" fill="rgba(40,18,10,0.20)" />
                <circle cx={p.x} cy={p.y} r="3.1" fill="#FAF7F0" stroke="#C8BEB0" strokeWidth="0.7" />
                <circle cx={p.x - 0.9} cy={p.y - 0.9} r="1.0" fill="#FFFFFF" opacity="0.9" />
              </g>
            ))}
          </g>
        );
      }

      case 'choker': {
        const halfW = (m.neckTopHalfW + 3.2) * lerp(1, 0.90, headRealT);
        const chokerY = 284 + headRealT * 4.0;
        const chokerMidY = chokerY + 7.0;
        return (
          <g>
            <path d={`M${n(cxNeck - halfW)},${n(chokerY)} Q ${n(cxNeck)},${n(chokerMidY)}, ${n(cxNeck + halfW)},${n(chokerY)}`} stroke="#1E1B24" strokeWidth="5.4" strokeLinecap="round" fill="none" />
            <path d={`M${n(cxNeck - halfW + 1)},${n(chokerY)} Q ${n(cxNeck)},${n(chokerMidY - 1)}, ${n(cxNeck + halfW - 1)},${n(chokerY)}`} stroke="rgba(255,255,255,0.16)" strokeWidth="1.0" fill="none" />
            <circle cx={cxNeck} cy={n(chokerMidY + 0.5)} r="2.5" fill="#E5B95C" stroke="#7A5616" strokeWidth="0.7" />
            <circle cx={cxNeck - 0.8} cy={n(chokerMidY - 0.3)} r="0.8" fill="#FFFDF5" />
          </g>
        );
      }

      case 'scarf': {
        return (
          <g>
            <path
              d={`M${n(cxNeck + 4)},316 L ${n(cxNeck + 26)},314 C ${n(cxChest + 28)},350, ${n(cxChest + 29)},388, ${n(cxWaist + 26)},426 L ${n(cxWaist + 4)},426 C ${n(cxChest + 6)},388, ${n(cxChest + 5)},352, ${n(cxNeck + 4)},316 Z`}
              fill={shirtSecondaryColor}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="1.2"
            />
            <path
              d={`M${n(cxNeck + 4)},316 L ${n(cxNeck + 26)},314 C ${n(cxChest + 28)},350, ${n(cxChest + 29)},388, ${n(cxWaist + 26)},426 L ${n(cxWaist + 4)},426 C ${n(cxChest + 6)},388, ${n(cxChest + 5)},352, ${n(cxNeck + 4)},316 Z`}
              fill={`url(#${uid}-shirtShade)`}
              opacity="0.6"
            />
            {[7, 12, 17, 22, 26].map((dx) => (
              <line key={`fr-${dx}`} x1={cxWaist + dx} y1="426" x2={cxWaist + dx} y2="436" stroke={shirtSecondaryColor} strokeWidth="2.0" strokeLinecap="round" />
            ))}
            <path
              d={`M${n(cxNeck - nw - 11)},292 C ${n(cxNeck - nw - 5)},324, ${n(cxNeck + nw + 5)},324, ${n(cxNeck + nw + 11)},292 C ${n(cxNeck + nw + 18)},306, ${n(cxNeck + nw + 14)},328, ${n(cxNeck + nw + 2)},336 C ${n(cxNeck + 8)},342, ${n(cxNeck - 8)},342, ${n(cxNeck - nw - 2)},336 C ${n(cxNeck - nw - 14)},328, ${n(cxNeck - nw - 18)},306, ${n(cxNeck - nw - 11)},292 Z`}
              fill={shirtSecondaryColor}
              stroke="rgba(0,0,0,0.24)"
              strokeWidth="1.3"
            />
            <path
              d={`M${n(cxNeck - nw - 11)},292 C ${n(cxNeck - nw - 5)},324, ${n(cxNeck + nw + 5)},324, ${n(cxNeck + nw + 11)},292 C ${n(cxNeck + nw + 18)},306, ${n(cxNeck + nw + 14)},328, ${n(cxNeck + nw + 2)},336 C ${n(cxNeck + 8)},342, ${n(cxNeck - 8)},342, ${n(cxNeck - nw - 2)},336 C ${n(cxNeck - nw - 14)},328, ${n(cxNeck - nw - 18)},306, ${n(cxNeck - nw - 11)},292 Z`}
              fill={`url(#${uid}-shirtShade)`}
              opacity="0.55"
            />
          </g>
        );
      }
    }
  };

  // Continuous directional shading coordinates for arms, hands & bust driven directly by Light Bulb / gear orientation
  const armLightGrad = {
    x1: `${Math.round(clamp(50 + worldLight.x * 54, 0, 100))}%`,
    y1: `${Math.round(clamp(50 + worldLight.y * 46, 0, 100))}%`,
    x2: `${Math.round(clamp(50 - worldLight.x * 54, 0, 100))}%`,
    y2: `${Math.round(clamp(50 - worldLight.y * 46, 0, 100))}%`,
  };
  const leftArmGrad = armLightGrad;
  const rightArmGrad = armLightGrad;

  // Arm on the opposite side of the light vector receives deeper body-cast shadow; lit-side arm catches warmer key light
  const leftShadowSideFactor = clamp(worldLight.x, 0, 1);
  const rightShadowSideFactor = clamp(-worldLight.x, 0, 1);
  const effLightIntLocal = clamp(lightIntensity ?? 0.78, 0.15, 1.25);
  const effBodyShLocal = clamp(bodyShadowIntensity ?? 0.55, 0, 1);

  const armHlAlphaL = clamp((0.24 - leftShadowSideFactor * 0.13) * effLightIntLocal * lerp(0.65, 1.30, faceShade), 0.04, 0.34).toFixed(3);
  const armHlAlphaR = clamp((0.24 - rightShadowSideFactor * 0.13) * effLightIntLocal * lerp(0.65, 1.30, faceShade), 0.04, 0.34).toFixed(3);
  const armShAlphaL = clamp((0.28 + effBodyShLocal * 0.28 + leftShadowSideFactor * 0.24 * effBodyShLocal) * lerp(0.70, 1.35, faceShade), 0.14, 0.72).toFixed(3);
  const armShAlphaR = clamp((0.28 + effBodyShLocal * 0.28 + rightShadowSideFactor * 0.24 * effBodyShLocal) * lerp(0.70, 1.35, faceShade), 0.14, 0.72).toFixed(3);
  const armMidShadowL = (leftShadowSideFactor * 0.22 * effBodyShLocal).toFixed(3);
  const armMidShadowR = (rightShadowSideFactor * 0.22 * effBodyShLocal).toFixed(3);

  const bustLightCxL = `${Math.round(clamp(50 + worldLight.x * 24, 24, 76))}%`;
  const bustLightCxR = `${Math.round(clamp(50 + worldLight.x * 24, 24, 76))}%`;
  const bustLightCy = `${Math.round(clamp(44 + worldLight.y * 28, 18, 76))}%`;

  const showsDecolleteSkin =
    !isMale &&
    (clothingStyle === 'vneck' ||
      clothingStyle === 'plunge-blouse' ||
      clothingStyle === 'sweetheart-top' ||
      clothingStyle === 'tank-top' ||
      clothingStyle === 'sport-top' ||
      clothingStyle === 'off-shoulder' ||
      clothingStyle === 'floral-dress' ||
      clothingStyle === 'dark-goth-dress' ||
      clothingStyle === 'punk-newwave-dress' ||
      clothingStyle === 'blazer' ||
      clothingStyle === 'cardigan' ||
      clothingStyle === 'jacket');

  // Anatomical S-curved clavicle bone path points with yaw-weighted projection & thoracic inhale lift
  const clavBreathDy = -lungB * 1.15;
  const clavHeadHalfGap = lerp(6.2, 4.4, Math.abs(s) * 0.75);
  const clavStartLX = cxNeck - clavHeadHalfGap;
  const clavStartRX = cxNeck + clavHeadHalfGap;
  const clavStartY = 315.5 + clavBreathDy;
  const clavMidLX = lerp(clavStartLX, acromionXL, 0.46);
  const clavMidRX = lerp(clavStartRX, acromionXR, 0.46);
  const clavEndLX = acromionXL + 2;
  const clavEndRX = acromionXR - 2;
  const clavEndYL = acromionYL + 3.2 + clavBreathDy * 0.65;
  const clavEndYR = acromionYR + 3.2 + clavBreathDy * 0.65;
  const clavVisL = clamp(1 - Math.max(0, -s - 0.35) * 0.85, 0.28, 1);
  const clavVisR = clamp(1 - Math.max(0, s - 0.35) * 0.85, 0.28, 1);

  // Authentic gentle S-curve anatomical clavicle sweep (medial gentle forward crest -> lateral subtle dip into acromion)
  const clavPathL = `M${n(clavStartLX)},${n(clavStartY)} C ${n(lerp(clavStartLX, clavMidLX, 0.72))},${n(clavStartY + (isMale ? 2.4 : 2.1))}, ${n(lerp(clavMidLX, clavEndLX, 0.46))},${n(clavEndYL - (isMale ? 2.8 : 2.5))}, ${n(clavEndLX)},${n(clavEndYL)}`;
  const clavPathR = `M${n(clavStartRX)},${n(clavStartY)} C ${n(lerp(clavStartRX, clavMidRX, 0.72))},${n(clavStartY + (isMale ? 2.4 : 2.1))}, ${n(lerp(clavMidRX, clavEndRX, 0.46))},${n(clavEndYR - (isMale ? 2.8 : 2.5))}, ${n(clavEndRX)},${n(clavEndYR)}`;

  // Recessed posterior trapezius ridge & filled triangular muscle mass sitting cleanly BEHIND the clavicle
  const scapulaRidgeL = `M${n(nBaseL + 1)},297 Q ${n(scapPeakXL)},${n(scapPeakYL + 1.0)}, ${n(acromionXL + 4)},${n(acromionYL + 0.5)}`;
  const scapulaRidgeR = `M${n(nBaseR - 1)},297 Q ${n(scapPeakXR)},${n(scapPeakYR + 1.0)}, ${n(acromionXR - 4)},${n(acromionYR + 0.5)}`;
  const trapTopY = Math.max(276, neckTopAnchorY + 13);
  const trapMassPathL = `M${n(nTopL - 1.5)},${n(trapTopY)} C ${n(nBaseL + 3)},287, ${n(nBaseL + 1)},295, ${n(nBaseL + 0.5)},297 Q ${n(scapPeakXL)},${n(scapPeakYL - 1.0)}, ${n(acromionXL + 2)},${n(acromionYL + 1.5)} Q ${n(clavMidLX - 2)},${n(clavEndYL - 4.5)}, ${n(clavStartLX - 4)},${n(clavStartY - 3.5)} Z`;
  const trapMassPathR = `M${n(nTopR + 1.5)},${n(trapTopY)} C ${n(nBaseR - 3)},287, ${n(nBaseR - 1)},295, ${n(nBaseR - 0.5)},297 Q ${n(scapPeakXR)},${n(scapPeakYR - 1.0)}, ${n(acromionXR - 2)},${n(acromionYR + 1.5)} Q ${n(clavMidRX + 2)},${n(clavEndYR - 4.5)}, ${n(clavStartRX + 4)},${n(clavStartY - 3.5)} Z`;

  // Foreground Natural Shoulder Transition renderer — organic tapered deltoid / flush tailored sleeve drape
  const renderAnteriorShoulderCap = (side: 'left' | 'right', arm: ArmJoints) => {
    const isLeft = side === 'left';
    const isNearSide = isLeft ? s > 0.04 : s < -0.04;
    const farSin = isLeft ? Math.max(0, -s) : Math.max(0, s);
    const farWrapT = clamp((farSin - 0.28) / 0.70, 0, 1);
    const capOpacity = lerp(1, 0.30, farWrapT);
    const depthScale = isLeft ? 1 + s * 0.10 : 1 - s * 0.10;

    const capRx = m.armUpperR0 * (isMale ? 1.02 : 0.95) * depthScale * lerp(1, 0.72, farWrapT);
    const capRy = m.armUpperR0 * (isMale ? 1.20 : 1.14) * depthScale;
    const capCx = arm.sx + (isLeft ? 1.4 : -1.4) + (isNearSide ? (isLeft ? 2.2 : -2.2) * Math.abs(s) : 0);
    const capCy = arm.sy + 0.5;
    const armGradId = `${uid}-armSkinShade-${side}`;
    const sleeveGradId = `${uid}-sleeveShade-${side}`;
    const isOffShoulder = sleeveCoverage === 'off-shoulder';
    const isBareShoulder = sleeveCoverage === 'sleeveless' || isOffShoulder;
    const acrX = isLeft ? acromionXL : acromionXR;
    const acrY = isLeft ? acromionYL : acromionYR;
    const outX = isLeft ? capCx - capRx * 0.96 : capCx + capRx * 0.96;
    const inX = isLeft ? capCx + capRx * 0.68 : capCx - capRx * 0.68;

    if (isOffShoulder) {
      // Bare upper shoulder stopping cleanly right under the off-shoulder band top edge (never painting skin over fabric!)
      const bandTopY =
        (isMale ? 344 : 348) +
        (isLeft ? shYawDyL * 0.7 + shPoseDyL * 0.7 : shYawDyR * 0.7 + shPoseDyR * 0.7);
      const tuckY = bandTopY + 3.2;
      const bandInX = isLeft ? Math.min(apL - 1.5, inX) : Math.max(apR + 1.5, inX);
      const offShoulderSkinPath =
        `M${n(acrX + (isLeft ? 3.5 : -3.5))},${n(acrY + 0.4)} ` +
        `C ${n(isLeft ? outX - 1.2 : outX + 1.2)},${n(lerp(acrY, tuckY, 0.36))}, ${n(outX)},${n(lerp(acrY, tuckY, 0.78))}, ${n(outX + (isLeft ? 1.2 : -1.2))},${n(tuckY)} ` +
        `Q ${n(capCx)},${n(tuckY + 2.4)}, ${n(bandInX)},${n(tuckY - 0.5)} ` +
        `Q ${n(lerp(bandInX, acrX, 0.52))},${n(lerp(tuckY, acrY, 0.58))}, ${n(acrX + (isLeft ? 3.5 : -3.5))},${n(acrY + 0.4)} Z`;
      return (
        <g
          key={`ant-shoulder-offsh-${side}`}
          pointerEvents="none"
          opacity={capOpacity < 0.995 ? capOpacity.toFixed(3) : undefined}
        >
          <path d={offShoulderSkinPath} fill={skinColor} />
          <path d={offShoulderSkinPath} fill={`url(#${armGradId})`} opacity="0.24" />
          <path
            d={`M${n(acrX + (isLeft ? 1.8 : -1.8))},${n(acrY + 2.0)} Q ${n(isLeft ? outX + 3.2 : outX - 3.2)},${n(lerp(acrY, tuckY, 0.45))}, ${n(isLeft ? outX + 3.8 : outX - 3.8)},${n(tuckY - 3.2)}`}
            stroke="rgba(255, 250, 244, 0.24)"
            strokeWidth={isMale ? '3.6' : '3.0'}
            strokeLinecap="round"
            fill="none"
            filter={`url(#${uid}-softAnatBlur)`}
          />
        </g>
      );
    }

    if (isBareShoulder) {
      // Sleeveless bare shoulder: stays cleanly OUTSIDE the garment armhole edge (apL/apR) so straps & bodice trims never get covered by skin!
      const armholeOutX = isLeft ? apL - 2.0 : apR + 2.0;
      const topMedialX = isLeft ? Math.min(acrX - 0.5, armholeOutX - 1.0) : Math.max(acrX + 0.5, armholeOutX + 1.0);
      const organicDeltoidPath =
        `M${n(topMedialX)},${n(acrY + 0.6)} ` +
        `C ${n(isLeft ? outX - 1.4 : outX + 1.4)},${n(capCy - capRy * 0.50)}, ${n(outX)},${n(capCy + capRy * 0.24)}, ${n(outX + (isLeft ? 2.2 : -2.2))},${n(capCy + capRy * 1.02)} ` +
        `C ${n(capCx)},${n(capCy + capRy * 1.14)}, ${n(lerp(capCx, armholeOutX, 0.72))},${n(capCy + capRy * 0.88)}, ${n(armholeOutX)},${n(m.armpitY - 1.5)} ` +
        `C ${n(lerp(armholeOutX, topMedialX, 0.36))},${n(lerp(m.armpitY, acrY, 0.48))}, ${n(lerp(topMedialX, armholeOutX, 0.22))},${n(acrY + 4.8)}, ${n(topMedialX)},${n(acrY + 0.6)} Z`;
      const softDeltoCreaseAlpha = clamp(0.10 * lerp(0.65, 1.25, faceShade), 0.04, 0.14).toFixed(3);
      return (
        <g
          key={`ant-shoulder-skin-${side}`}
          pointerEvents="none"
          opacity={capOpacity < 0.995 ? capOpacity.toFixed(3) : undefined}
        >
          <path d={organicDeltoidPath} fill={skinColor} />
          <path d={organicDeltoidPath} fill={`url(#${armGradId})`} opacity="0.26" />
          <path
            d={`M${n(topMedialX + (isLeft ? -1.5 : 1.5))},${n(acrY + 2.2)} Q ${n(isLeft ? outX + 3.2 : outX - 3.2)},${n(capCy - capRy * 0.14)}, ${n(isLeft ? outX + 4.0 : outX - 4.0)},${n(capCy + capRy * 0.54)}`}
            stroke="rgba(255, 250, 244, 0.22)"
            strokeWidth={isMale ? '3.8' : '3.0'}
            strokeLinecap="round"
            fill="none"
            filter={`url(#${uid}-softAnatBlur)`}
          />
          <path
            d={`M${n(lerp(topMedialX, armholeOutX, 0.44))},${n(lerp(acrY, m.armpitY, 0.38))} Q ${n(lerp(inX, armholeOutX, 0.62))},${n(lerp(capCy, m.armpitY, 0.64))}, ${n(armholeOutX)},${n(m.armpitY)}`}
            stroke={`rgba(72, 32, 18, ${softDeltoCreaseAlpha})`}
            strokeWidth={isMale ? '2.0' : '1.5'}
            strokeLinecap="round"
            fill="none"
            filter={`url(#${uid}-softBoneHlBlur)`}
          />
        </g>
      );
    }

    // Tailored sleeved shoulder drape — crown flush with torso garment ridge and outer curve collinear with upperSleeve (zero seam ledge!)
    const garmentPad =
      clothingStyle === 'hoodie'
        ? 3.5
        : clothingStyle === 'jacket' || clothingStyle === 'blazer' || clothingStyle === 'suit-tie'
          ? 1.6
          : 0;
    const sleevePadMatch = (isMale ? 2.5 : 2.1) + (sleeveCoverage === 'long' ? 0.35 : 0);
    const acrJoinX = isLeft ? acromionXL - garmentPad * 0.5 : acromionXR + garmentPad * 0.5;
    const acrJoinY = isLeft ? acromionYL : acromionYR;
    const sOutX = isLeft ? arm.sx - m.armUpperR0 * depthScale - sleevePadMatch + 0.4 : arm.sx + m.armUpperR0 * depthScale + sleevePadMatch - 0.4;
    const grooveXBot = isLeft ? apL - garmentPad * 0.45 : apR + garmentPad * 0.45;
    const sInX = isLeft ? lerp(capCx, grooveXBot, 0.72) : lerp(capCx, grooveXBot, 0.72);
    const capBottomY = capCy + capRy * 0.92;
    const tailoredSleeveCapPath =
      `M${n(acrJoinX + (isLeft ? 2.2 : -2.2))},${n(acrJoinY - 0.3)} ` +
      `C ${n(lerp(acrJoinX, sOutX, 0.78))},${n(acrJoinY + 2.5)}, ${n(sOutX)},${n(capCy + capRy * 0.16)}, ${n(sOutX + (isLeft ? 1.2 : -1.2))},${n(capBottomY)} ` +
      `C ${n(capCx)},${n(capBottomY + 2.8)}, ${n(sInX)},${n(capBottomY - 1.5)}, ${n(grooveXBot)},${n(m.armpitY + 0.5)} ` +
      `C ${n(lerp(grooveXBot, acrJoinX, 0.34))},${n(lerp(m.armpitY, acrJoinY, 0.48))}, ${n(lerp(acrJoinX, grooveXBot, 0.24))},${n(acrJoinY + 4.5)}, ${n(acrJoinX + (isLeft ? 2.2 : -2.2))},${n(acrJoinY - 0.3)} Z`;
    return (
      <g
        key={`ant-shoulder-sleeve-${side}`}
        pointerEvents="none"
        opacity={capOpacity < 0.995 ? capOpacity.toFixed(3) : undefined}
      >
        <path d={tailoredSleeveCapPath} fill={shirtColor} />
        {patternUrl && <path d={tailoredSleeveCapPath} fill={patternUrl} opacity="0.88" />}
        {/* Match torso & sleeve tonal gradient seamlessly so the cap dissolves into the garment */}
        <path d={tailoredSleeveCapPath} fill={`url(#${uid}-shirtShade)`} opacity="0.52" />
        <path d={tailoredSleeveCapPath} fill={`url(#${sleeveGradId})`} opacity="0.34" />
        {/* Delicate fabric highlight following natural shoulder slope */}
        <path
          d={`M${n(acrJoinX + (isLeft ? 0.5 : -0.5))},${n(acrJoinY + 1.8)} Q ${n(isLeft ? sOutX + 3.6 : sOutX - 3.6)},${n(capCy - capRy * 0.12)}, ${n(isLeft ? sOutX + 4.2 : sOutX - 4.2)},${n(capCy + capRy * 0.38)}`}
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
          filter={`url(#${uid}-softBoneHlBlur)`}
        />
        {/* Whisper-soft tailored armhole drape shadow (feathered, never a hard drawn cutout line) */}
        <path
          d={`M${n(lerp(acrJoinX, grooveXBot, 0.14))},${n(acrJoinY + 4.2)} Q ${n(lerp(sInX, grooveXBot, 0.58))},${n(lerp(capCy, m.armpitY, 0.56))}, ${n(grooveXBot)},${n(m.armpitY + 1.0)}`}
          stroke="rgba(0,0,0,0.10)"
          strokeWidth="1.25"
          strokeLinecap="round"
          fill="none"
          filter={`url(#${uid}-softBoneHlBlur)`}
        />
      </g>
    );
  };

  // Off-shoulder wrap band rendered cleanly OVER the upper-arm/bare-shoulder transition (zero skin bleeding over fabric!)
  const renderOffShoulderBand = () => {
    if (clothingStyle !== 'off-shoulder') return null;
    const armOutL = leftArm.sx - m.armUpperR0 * (1 + s * 0.10) - (isMale ? 2.6 : 2.2);
    const armOutR = rightArm.sx + m.armUpperR0 * (1 - s * 0.10) + (isMale ? 2.6 : 2.2);
    const bL = Math.min(shL - 1, armOutL);
    const bR = Math.max(shR + 1, armOutR);
    const bTopYL = (isMale ? 344 : 348) + shYawDyL * 0.7 + shPoseDyL * 0.7;
    const bTopYR = (isMale ? 344 : 348) + shYawDyR * 0.7 + shPoseDyR * 0.7;
    const bDipY = isMale ? 354 : 360;
    const bBotYL = bTopYL + (isMale ? 26 : 24);
    const bBotYR = bTopYR + (isMale ? 26 : 24);
    const bBotDipY = bDipY + 24;
    const foldBand =
      `M${n(bL)},${n(bTopYL + 2)} ` +
      `C ${n(lerp(bL, cxChest, 0.34))},${n(bDipY - 2)}, ${n(lerp(bR, cxChest, 0.34))},${n(bDipY - 2)}, ${n(bR)},${n(bTopYR + 2)} ` +
      `Q ${n(bR + 1.5)},${n(lerp(bTopYR, bBotYR, 0.52))}, ${n(bR - 3.2)},${n(bBotYR)} ` +
      `C ${n(lerp(bR, cxChest, 0.36))},${n(bBotDipY)}, ${n(lerp(bL, cxChest, 0.36))},${n(bBotDipY)}, ${n(bL + 3.2)},${n(bBotYL)} ` +
      `Q ${n(bL - 1.5)},${n(lerp(bTopYL, bBotYL, 0.52))}, ${n(bL)},${n(bTopYL + 2)} Z`;
    return (
      <g pointerEvents="none">
        {/* Soft cast shadow along the bare upper chest/shoulders right above the folded band */}
        <path
          d={`M${n(bL + 1)},${n(bTopYL + 1.5)} C ${n(lerp(bL, cxChest, 0.34))},${n(bDipY - 2.5)}, ${n(lerp(bR, cxChest, 0.34))},${n(bDipY - 2.5)}, ${n(bR - 1)},${n(bTopYR + 1.5)}`}
          stroke="rgba(45, 22, 12, 0.18)"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
          filter={`url(#${uid}-softBoneHlBlur)`}
        />
        <path d={foldBand} fill={shirtColor} />
        {patternUrl && <path d={foldBand} fill={patternUrl} opacity="0.88" />}
        <path d={foldBand} fill={`url(#${uid}-shirtShade)`} opacity="0.85" />
        {/* Delicate fabric drape creases */}
        <path
          d={`M${n(lerp(bL, cxChest, 0.28))},${n(bTopYL + 8)} Q ${n(lerp(bL, cxChest, 0.25))},${n(bBotYL - 2)}, ${n(lerp(bL, cxChest, 0.30))},${n(bBotYL + 4)} ` +
            `M${n(cxChest)},${n(bDipY)} L ${n(cxChest)},${n(bBotDipY - 2)} ` +
            `M${n(lerp(bR, cxChest, 0.28))},${n(bTopYR + 8)} Q ${n(lerp(bR, cxChest, 0.25))},${n(bBotYR - 2)}, ${n(lerp(bR, cxChest, 0.30))},${n(bBotYR + 4)}`}
          stroke="rgba(0,0,0,0.15)"
          strokeWidth="1.35"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M${n(bL + 1.5)},${n(bTopYL + 2.2)} C ${n(lerp(bL, cxChest, 0.34))},${n(bDipY - 1.8)}, ${n(lerp(bR, cxChest, 0.34))},${n(bDipY - 1.8)}, ${n(bR - 1.5)},${n(bTopYR + 2.2)}`}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.25"
          fill="none"
        />
        <path
          d={`M${n(bL + 3.2)},${n(bBotYL)} C ${n(lerp(bL, cxChest, 0.36))},${n(bBotDipY)}, ${n(lerp(bR, cxChest, 0.36))},${n(bBotDipY)}, ${n(bR - 3.2)},${n(bBotYR)}`}
          stroke="rgba(0,0,0,0.20)"
          strokeWidth="1.6"
          fill="none"
        />
      </g>
    );
  };

  // Pose forearm foreground layering: hands on waist, thighs, pockets, clasped, and crossed ALWAYS render in Layer 7 foreground
  // so resting hands NEVER disappear behind the torso, hip, skirt, or jacket at any turn angle!
  const crossedMode = rp.crossed > 0.04;
  const leftArmBehind = clampedYaw < -20;
  const rightArmBehind = clampedYaw > 20;
  const leftForearmFront =
    crossedMode ||
    rp.leftHip > 0.02 ||
    (rp.leftThigh ?? 0) > 0.02 ||
    (rp.leftPocket ?? 0) > 0.02 ||
    rp.clasped > 0.02;
  const rightForearmFront =
    crossedMode ||
    rp.rightHip > 0.02 ||
    (rp.rightThigh ?? 0) > 0.02 ||
    (rp.rightPocket ?? 0) > 0.02 ||
    rp.clasped > 0.02;

  // Full-body lower-body parameters (legs, footwear & floor shadow synchronized with torso breathing & lighting)
  const skinLight = adjustColor(skinColor, 22);
  const skinDark = adjustColor(skinColor, -26);
  const skinDeep = adjustColor(skinColor, -48);
  const skinWarm = mixHex(skinColor, '#D48A6A', 0.25);
  const bodyBuild =
    bodyType === 'slim'
      ? 0.88
      : bodyType === 'sculptural'
        ? 0.98
        : bodyType === 'athletic'
          ? 1.05
          : bodyType === 'curvy'
            ? 1.12
            : bodyType === 'muscular'
              ? 1.16
              : bodyType === 'broad'
                ? 1.22
                : 1.0;
  const activeLegPoseState = legPoseState ?? DEFAULT_LEG_POSE_STATE;
  const effLightIntensity = clamp(lightIntensity ?? 0.78, 0.15, 1.25);
  const effBodyShadow = clamp(bodyShadowIntensity ?? 0.55, 0, 1);
  const worldLight3D = { x: worldLight.x, y: worldLight.y, z: worldLight.z ?? 0.46 };
  const inversePoint = (wx: number, wy: number) =>
    inverseTransformTorsoPoint(
      wx,
      wy,
      shoulderShiftX,
      shoulderBreathY,
      shoulderBreathScale,
      shoulderTilt
    );

  // Trouser/shorts/leggings pocket hand-volume presence (disabled when using hoodie kangaroo pouch, dress, or active talking gestures)
  const usesBottomPockets = clothingStyle !== 'hoodie' && !isDressStyle;
  const lowerLeftPocketDepth = usesBottomPockets && !leftActive ? clamp(rp.leftPocket ?? 0, 0, 1) : 0;
  const lowerRightPocketDepth = usesBottomPockets && !rightActive ? clamp(rp.rightPocket ?? 0, 0, 1) : 0;

  const lowerBodyCommonProps = {
    uid,
    isDress: isDressStyle,
    clothingStyle,
    bottomStyle,
    footwearStyle,
    pantsColor,
    clothingColor: shirtColor,
    isFeminine: !isMale,
    bodyBuild,
    skinColor,
    skinLight,
    skinDark,
    skinDeep,
    skinWarm,
    waistHalfW: (waR - waL) * 0.5,
    hipHalfW: (hiR - hiL) * 0.5,
    rawHipHalfW: m.hipHalfW,
    waL,
    waR,
    hiL,
    hiR,
    hipY: hipPeakY,
    waistY: m.waistY,
    cxWaist,
    cxPelvis,
    waistCenterX,
    hipCenterX,
    legPoseState: activeLegPoseState,
    worldLight: worldLight3D,
    lightIntensity: effLightIntensity,
    bodyShadowIntensity: effBodyShadow,
    inverseTransformPoint: inversePoint,
    leftPocketDepth: lowerLeftPocketDepth,
    rightPocketDepth: lowerRightPocketDepth,
    leftPocketWrist: { x: leftArm.wx, y: leftArm.wy },
    rightPocketWrist: { x: rightArm.wx, y: rightArm.wy },
  };

  // Sculpted bare midriff bridge path for cropped sport-top (tucked cleanly inside legging/shorts waistband edges so zero skin crease shows)
  const cropTopY = isMale ? 448 : 438;
  const midriffBotY = m.waistY + 20;
  const midriffSkinPath =
    `M${n(lerp(ubL, waL, 0.42) + 1.2)},${n(cropTopY)} ` +
    `L ${n(lerp(ubR, waR, 0.42) - 1.2)},${n(cropTopY)} ` +
    `C ${n(waR - 0.6)},${n(lerp(cropTopY, m.waistY, 0.65))}, ${n(waR - 1.4)},${n(m.waistY)}, ${n(lerp(waR, hiR, 0.14) - 2.2)},${n(midriffBotY)} ` +
    `L ${n(lerp(waL, hiL, 0.14) + 2.2)},${n(midriffBotY)} ` +
    `C ${n(waL + 1.4)},${n(m.waistY)}, ${n(waL + 0.6)},${n(lerp(cropTopY, m.waistY, 0.65))}, ${n(lerp(ubL, waL, 0.42) + 1.2)},${n(cropTopY)} Z`;

  return (
    <g
      transform={`translate(${shoulderShiftX.toFixed(2)} ${shoulderBreathY.toFixed(2)}) translate(150 385) scale(${shoulderBreathScale.toFixed(4)} ${(1 + (shoulderBreathScale - 1) * 0.55).toFixed(4)}) rotate(${shoulderTilt.toFixed(2)}) translate(-150 -385)`}
    >
      <defs>
        <clipPath id={`${uid}-bodySkinClip`}>
          <path d={upperBodySkinPath} />
        </clipPath>
        <clipPath id={`${uid}-torsoGarmentClip`}>
          <path d={torsoGarmentPath} />
        </clipPath>
        <clipPath id={`${uid}-lowerBodyClip`}>
          <path d={lowerBodyTrousersPath} />
        </clipPath>
        <clipPath id={`${uid}-dressLegsWindowClip`}>
          <rect x="-60" y={clothingStyle === 'punk-newwave-dress' ? '616' : '632'} width="420" height="480" />
        </clipPath>

        {/* Full-body directional torso & skin shadow wash synchronized with Light Bulb / gear orientation & bodyShadowIntensity */}
        <linearGradient
          id={`${uid}-fullBodyTorsoShadow`}
          x1={clamp(0.5 + worldLight.x * 0.54, 0, 1).toFixed(3)}
          y1={clamp(0.5 + worldLight.y * 0.48, 0, 1).toFixed(3)}
          x2={clamp(0.5 - worldLight.x * 0.54, 0, 1).toFixed(3)}
          y2={clamp(0.5 - worldLight.y * 0.48, 0, 1).toFixed(3)}
        >
          <stop offset="0%" stopColor="#FFF7ED" stopOpacity={(0.17 * effLightIntensity).toFixed(3)} />
          <stop offset="36%" stopColor="#080C16" stopOpacity="0" />
          <stop offset="68%" stopColor="#080C16" stopOpacity={(0.34 * effBodyShadow).toFixed(3)} />
          <stop offset="100%" stopColor="#03050B" stopOpacity={(0.62 * effBodyShadow).toFixed(3)} />
        </linearGradient>

        {/* Cylindrical volumetric torso depth gradient (shifts gently with torsoYaw for 3D realism) */}
        <linearGradient id={`${uid}-torsoCylShade`} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#000000" stopOpacity={clamp((0.28 - s * 0.14) * lerp(0.6, 1.4, faceShade), 0.08, 0.46)} />
          <stop offset="22%" stopColor="#FFFFFF" stopOpacity="0.07" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.11" />
          <stop offset="78%" stopColor="#000000" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#000000" stopOpacity={clamp((0.30 + s * 0.14) * lerp(0.6, 1.4, faceShade), 0.08, 0.48)} />
        </linearGradient>

        {/* Per-thigh 3D cylindrical quadriceps volume shading */}
        <linearGradient id={`${uid}-thighCylL`} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#000000" stopOpacity={clamp(0.32 * lerp(0.65, 1.35, faceShade), 0.12, 0.44)} />
          <stop offset="38%" stopColor="#FFFFFF" stopOpacity={worldLight.x < 0 ? '0.13' : '0.08'} />
          <stop offset="72%" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity={clamp(0.36 * lerp(0.65, 1.35, faceShade), 0.16, 0.48)} />
        </linearGradient>
        <linearGradient id={`${uid}-thighCylR`} x1="0" y1="0.5" x2="1" y2="0.5">
          <stop offset="0%" stopColor="#000000" stopOpacity={clamp(0.36 * lerp(0.65, 1.35, faceShade), 0.16, 0.48)} />
          <stop offset="28%" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="62%" stopColor="#FFFFFF" stopOpacity={worldLight.x > 0 ? '0.13' : '0.08'} />
          <stop offset="100%" stopColor="#000000" stopOpacity={clamp(0.32 * lerp(0.65, 1.35, faceShade), 0.12, 0.44)} />
        </linearGradient>

        {/* 3D Sculpted Bust Volumetric Radial Gradients */}
        <radialGradient id={`${uid}-bustDomeL`} cx={bustLightCxL} cy={bustLightCy} r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={clamp(0.22 * lerp(0.7, 1.25, faceShade), 0.10, 0.30)} />
          <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="78%" stopColor="#000000" stopOpacity={clamp(0.14 * lerp(0.7, 1.35, faceShade), 0.06, 0.22)} />
          <stop offset="100%" stopColor="#000000" stopOpacity={clamp(0.26 * lerp(0.7, 1.35, faceShade), 0.12, 0.36)} />
        </radialGradient>
        <radialGradient id={`${uid}-bustDomeR`} cx={bustLightCxR} cy={bustLightCy} r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={clamp(0.22 * lerp(0.7, 1.25, faceShade), 0.10, 0.30)} />
          <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="78%" stopColor="#000000" stopOpacity={clamp(0.14 * lerp(0.7, 1.35, faceShade), 0.06, 0.22)} />
          <stop offset="100%" stopColor="#000000" stopOpacity={clamp(0.26 * lerp(0.7, 1.35, faceShade), 0.12, 0.36)} />
        </radialGradient>

        {/* Arm skin, hands & sleeve directional volume shading driven continuously by gear lighting orientation */}
        <linearGradient id={`${uid}-armSkinShade-left`} {...leftArmGrad}>
          <stop offset="0%" stopColor="#FFF8F0" stopOpacity={armHlAlphaL} />
          <stop offset="42%" stopColor="#26100A" stopOpacity={armMidShadowL} />
          <stop offset="100%" stopColor="#240B05" stopOpacity={armShAlphaL} />
        </linearGradient>
        <linearGradient id={`${uid}-armSkinShade-right`} {...rightArmGrad}>
          <stop offset="0%" stopColor="#FFF8F0" stopOpacity={armHlAlphaR} />
          <stop offset="42%" stopColor="#26100A" stopOpacity={armMidShadowR} />
          <stop offset="100%" stopColor="#240B05" stopOpacity={armShAlphaR} />
        </linearGradient>
        <linearGradient id={`${uid}-sleeveShade-left`} {...leftArmGrad}>
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={clamp((0.18 - leftShadowSideFactor * 0.10) * effLightIntensity, 0.03, 0.26)} />
          <stop offset="42%" stopColor="#050811" stopOpacity={(leftShadowSideFactor * 0.22 * effBodyShadow).toFixed(3)} />
          <stop offset="100%" stopColor="#03050B" stopOpacity={clamp(0.24 + effBodyShadow * 0.34 + leftShadowSideFactor * 0.22 * effBodyShadow, 0.14, 0.68)} />
        </linearGradient>
        <linearGradient id={`${uid}-sleeveShade-right`} {...rightArmGrad}>
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity={clamp((0.18 - rightShadowSideFactor * 0.10) * effLightIntensity, 0.03, 0.26)} />
          <stop offset="42%" stopColor="#050811" stopOpacity={(rightShadowSideFactor * 0.22 * effBodyShadow).toFixed(3)} />
          <stop offset="100%" stopColor="#03050B" stopOpacity={clamp(0.24 + effBodyShadow * 0.34 + rightShadowSideFactor * 0.22 * effBodyShadow, 0.14, 0.68)} />
        </linearGradient>

        {/* Soft feathered dermal shading & satin bone highlight filters for organic neck, clavicles & shoulders */}
        <filter id={`${uid}-softAnatBlur`} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>
        <filter id={`${uid}-softBoneHlBlur`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="0.95" />
        </filter>

        {/* GPU-cached zero-filter fabric patterns */}
        <pattern id={`${uid}-clothPat-stripes-h`} patternUnits="userSpaceOnUse" width="20" height="14">
          <rect x="0" y="0" width="20" height="5" fill={shirtSecondaryColor} fillOpacity="0.46" />
        </pattern>
        <pattern id={`${uid}-clothPat-stripes-v`} patternUnits="userSpaceOnUse" width="12" height="20">
          <rect x="0" y="0" width="2.6" height="20" fill={shirtSecondaryColor} fillOpacity="0.42" />
        </pattern>
        <pattern id={`${uid}-clothPat-plaid`} patternUnits="userSpaceOnUse" width="22" height="22">
          <rect x="0" y="0" width="22" height="5" fill={shirtSecondaryColor} fillOpacity="0.34" />
          <rect x="0" y="0" width="5" height="22" fill={shirtSecondaryColor} fillOpacity="0.34" />
          <line x1="0" y1="12" x2="22" y2="12" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
          <line x1="12" y1="0" x2="12" y2="22" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1" />
        </pattern>
        <pattern id={`${uid}-clothPat-dots`} patternUnits="userSpaceOnUse" width="16" height="16">
          <circle cx="4" cy="4" r="2.1" fill={shirtSecondaryColor} fillOpacity="0.58" />
          <circle cx="12" cy="12" r="2.1" fill={shirtSecondaryColor} fillOpacity="0.58" />
        </pattern>
        <pattern id={`${uid}-clothPat-knit`} patternUnits="userSpaceOnUse" width="10" height="10">
          <path d="M0,3 L5,8 L10,3" stroke="#000000" strokeOpacity="0.15" strokeWidth="1.2" fill="none" />
          <path d="M0,8 L5,3 L10,8" stroke="#FFFFFF" strokeOpacity="0.10" strokeWidth="0.9" fill="none" />
        </pattern>
        {/* Boutique Botanical Floral Pattern (delicate petals, warm golden centers & sage leaves) */}
        <pattern id={`${uid}-clothPat-floral`} patternUnits="userSpaceOnUse" width="38" height="38">
          {/* Soft sage botanical leaves */}
          <ellipse cx="14" cy="14" rx="4.2" ry="1.8" transform="rotate(-32 14 14)" fill="#4D7C5D" fillOpacity="0.55" />
          <ellipse cx="6" cy="15" rx="3.8" ry="1.6" transform="rotate(28 6 15)" fill="#4D7C5D" fillOpacity="0.50" />
          <ellipse cx="32" cy="31" rx="4.0" ry="1.7" transform="rotate(-24 32 31)" fill="#4D7C5D" fillOpacity="0.55" />
          <ellipse cx="23" cy="24" rx="3.4" ry="1.5" transform="rotate(42 23 24)" fill="#5E8C6B" fillOpacity="0.48" />
          {/* Primary blossom */}
          <g transform="translate(10, 9)">
            <circle cx="0" cy="-3.3" r="2.7" fill="#FFF4F0" fillOpacity="0.82" />
            <circle cx="3.1" cy="-1.0" r="2.7" fill="#FAD4DA" fillOpacity="0.82" />
            <circle cx="1.9" cy="2.7" r="2.7" fill="#FFF4F0" fillOpacity="0.82" />
            <circle cx="-1.9" cy="2.7" r="2.7" fill="#FAD4DA" fillOpacity="0.82" />
            <circle cx="-3.1" cy="-1.0" r="2.7" fill="#FFF4F0" fillOpacity="0.82" />
            <circle cx="0" cy="0" r="1.7" fill="#E6B450" fillOpacity="0.90" />
          </g>
          {/* Secondary rose blossom */}
          <g transform="translate(28, 26)">
            <circle cx="0" cy="-2.9" r="2.4" fill="#F29EB0" fillOpacity="0.78" />
            <circle cx="2.7" cy="-0.8" r="2.4" fill="#FFD9E0" fillOpacity="0.78" />
            <circle cx="1.7" cy="2.4" r="2.4" fill="#F29EB0" fillOpacity="0.78" />
            <circle cx="-1.7" cy="2.4" r="2.4" fill="#FFD9E0" fillOpacity="0.78" />
            <circle cx="-2.7" cy="-0.8" r="2.4" fill="#F29EB0" fillOpacity="0.78" />
            <circle cx="0" cy="0" r="1.4" fill="#F4C96B" fillOpacity="0.90" />
          </g>
          {/* Accent tiny buds */}
          <circle cx="29" cy="8" r="2.0" fill={shirtSecondaryColor} fillOpacity="0.68" />
          <circle cx="29" cy="8" r="0.8" fill="#F5D06B" fillOpacity="0.85" />
          <circle cx="7" cy="30" r="1.8" fill="#FFE6EC" fillOpacity="0.72" />
        </pattern>
        {/* Midnight Dark Boutique Rose Pattern */}
        <pattern id={`${uid}-clothPat-floral-dark`} patternUnits="userSpaceOnUse" width="40" height="40">
          <ellipse cx="15" cy="15" rx="4.4" ry="1.7" transform="rotate(-35 15 15)" fill="#2F4640" fillOpacity="0.68" />
          <ellipse cx="33" cy="32" rx="4.2" ry="1.6" transform="rotate(26 33 32)" fill="#2F4640" fillOpacity="0.68" />
          <g transform="translate(10, 10)">
            <circle cx="0" cy="-3.2" r="2.8" fill="#8E1C36" fillOpacity="0.82" />
            <circle cx="3.0" cy="-0.9" r="2.8" fill="#5D1024" fillOpacity="0.84" />
            <circle cx="1.8" cy="2.6" r="2.8" fill="#8E1C36" fillOpacity="0.82" />
            <circle cx="-1.8" cy="2.6" r="2.8" fill="#5D1024" fillOpacity="0.84" />
            <circle cx="-3.0" cy="-0.9" r="2.8" fill="#8E1C36" fillOpacity="0.82" />
            <circle cx="0" cy="0" r="1.5" fill="#D4A6B4" fillOpacity="0.72" />
          </g>
          <g transform="translate(29, 28)">
            <circle cx="0" cy="-2.6" r="2.3" fill="#6E2046" fillOpacity="0.78" />
            <circle cx="2.5" cy="0.6" r="2.3" fill="#4B1432" fillOpacity="0.82" />
            <circle cx="-2.5" cy="0.6" r="2.3" fill="#6E2046" fillOpacity="0.78" />
            <circle cx="0" cy="0" r="1.2" fill="#C4B5C8" fillOpacity="0.66" />
          </g>
        </pattern>
        {/* Victorian Gothic Filigree Lace Pattern */}
        <pattern id={`${uid}-clothPat-lace-goth`} patternUnits="userSpaceOnUse" width="16" height="16">
          <path d="M8,0 L16,8 L8,16 L0,8 Z" stroke="#08070C" strokeOpacity="0.48" strokeWidth="0.9" fill="none" />
          <path d="M0,0 L16,16 M16,0 L0,16" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="0.6" fill="none" />
          <circle cx="8" cy="8" r="1.8" fill="#0A0910" fillOpacity="0.52" />
          <circle cx="8" cy="8" r="0.7" fill="#E2E8F0" fillOpacity="0.22" />
        </pattern>
        {/* High-Fashion 80s Punk New Wave Tartan Check */}
        <pattern id={`${uid}-clothPat-punk-tartan`} patternUnits="userSpaceOnUse" width="28" height="28">
          <rect x="0" y="0" width="28" height="7" fill="#101218" fillOpacity="0.52" />
          <rect x="0" y="0" width="7" height="28" fill="#101218" fillOpacity="0.52" />
          <rect x="13" y="0" width="3.5" height="28" fill={shirtSecondaryColor} fillOpacity="0.46" />
          <rect x="0" y="13" width="28" height="3.5" fill={shirtSecondaryColor} fillOpacity="0.46" />
          <line x1="21" y1="0" x2="21" y2="28" stroke="#F8FAFC" strokeOpacity="0.28" strokeWidth="0.9" />
          <line x1="0" y1="21" x2="28" y2="21" stroke="#F8FAFC" strokeOpacity="0.28" strokeWidth="0.9" />
        </pattern>
        {/* Classic Editorial Pied-de-Poule (Houndstooth) */}
        <pattern id={`${uid}-clothPat-houndstooth`} patternUnits="userSpaceOnUse" width="16" height="16">
          <path
            d="M0,0 L8,0 L8,4 L12,0 L16,0 L16,4 L12,8 L16,8 L16,12 L12,12 L8,16 L4,16 L8,12 L4,12 L4,8 L0,12 L0,8 L4,4 L0,4 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.56"
          />
          <path d="M4,4 L8,0 M12,12 L16,8" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="0.7" />
        </pattern>
        {/* Couture Missoni-style Chevron Zigzag */}
        <pattern id={`${uid}-clothPat-chevron`} patternUnits="userSpaceOnUse" width="24" height="14">
          <path
            d="M0,10 L12,2 L24,10 L24,14 L12,6 L0,14 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.52"
          />
          <path
            d="M0,3 L12,-5 L24,3"
            stroke="#FFFFFF"
            strokeOpacity="0.24"
            strokeWidth="1.2"
            fill="none"
          />
          <path
            d="M0,10 L12,2 L24,10"
            stroke="#000000"
            strokeOpacity="0.14"
            strokeWidth="0.8"
            fill="none"
          />
        </pattern>
        {/* Tailored Luxury Herringbone Weave */}
        <pattern id={`${uid}-clothPat-herringbone`} patternUnits="userSpaceOnUse" width="16" height="12">
          <path d="M0,6 L8,0 L16,6" stroke={shirtSecondaryColor} strokeOpacity="0.46" strokeWidth="1.8" fill="none" />
          <path d="M0,12 L8,6 L16,12" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.2" fill="none" />
          <path d="M0,3 L8,-3 L16,3" stroke="#000000" strokeOpacity="0.14" strokeWidth="0.8" fill="none" />
        </pattern>
        {/* Preppy Editorial Argyle Diamonds */}
        <pattern id={`${uid}-clothPat-argyle`} patternUnits="userSpaceOnUse" width="26" height="34">
          <polygon points="13,0 26,17 13,34 0,17" fill={shirtSecondaryColor} fillOpacity="0.38" />
          <polygon points="0,0 13,0 0,17" fill="#000000" fillOpacity="0.16" />
          <polygon points="26,0 13,0 26,17" fill="#000000" fillOpacity="0.16" />
          <polygon points="0,34 13,34 0,17" fill="#000000" fillOpacity="0.16" />
          <polygon points="26,34 13,34 26,17" fill="#000000" fillOpacity="0.16" />
          <path d="M0,0 L26,34 M26,0 L0,34" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="0.85" strokeDasharray="2.5 2" />
        </pattern>
        {/* Animal Print Leopard Rosettes */}
        <pattern id={`${uid}-clothPat-leopard`} patternUnits="userSpaceOnUse" width="34" height="34">
          <g fill="#1D140E" fillOpacity="0.62">
            <path d="M6,5 C9,3 14,4 15,8 C16,11 13,15 9,14 C5,14 3,10 6,5 Z" />
            <path d="M22,18 C26,16 31,18 31,22 C31,26 27,29 23,28 C19,27 19,21 22,18 Z" />
            <path d="M5,23 C8,21 12,23 12,26 C12,29 9,31 6,30 C3,29 3,25 5,23 Z" />
            <path d="M23,4 C26,3 29,5 29,8 C29,11 26,12 24,11 C21,10 21,6 23,4 Z" />
            <circle cx="17" cy="14" r="1.6" />
            <circle cx="16" cy="29" r="1.8" />
          </g>
          <g fill={shirtSecondaryColor} fillOpacity="0.64">
            <ellipse cx="9.6" cy="9.2" rx="3.1" ry="2.6" transform="rotate(-14 9.6 9.2)" />
            <ellipse cx="25.6" cy="23.2" rx="3.2" ry="2.7" transform="rotate(18 25.6 23.2)" />
            <ellipse cx="7.8" cy="26.4" rx="2.3" ry="1.9" transform="rotate(-10 7.8 26.4)" />
            <ellipse cx="25.4" cy="7.6" rx="2.1" ry="1.7" transform="rotate(12 25.4 7.6)" />
          </g>
        </pattern>
        {/* Editorial Fluid Zebra Stripes */}
        <pattern id={`${uid}-clothPat-zebra`} patternUnits="userSpaceOnUse" width="36" height="28">
          <path
            d="M-2,4 C8,1 14,9 24,6 C30,4 34,2 38,4 L38,8 C32,6 28,9 21,11 C13,13 7,6 -2,8 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.62"
          />
          <path
            d="M-2,17 C7,14 15,21 25,18 C31,16 34,15 38,17 L38,22 C33,19 29,21 22,23 C14,25 6,19 -2,21 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.56"
          />
          <path
            d="M11,11 C16,10 21,13 26,12 L24,14.5 C19,15 15,13 10,13.5 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.48"
          />
        </pattern>
        {/* Tropical Botanical Leaves */}
        <pattern id={`${uid}-clothPat-botanical-leaves`} patternUnits="userSpaceOnUse" width="40" height="40">
          <path
            d="M6,20 C8,10 16,5 23,6 C20,14 16,20 6,20 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.48"
          />
          <path d="M7,19 Q15,13 21,7" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="0.8" fill="none" />
          <path
            d="M35,34 C33,24 25,19 18,20 C21,28 25,34 35,34 Z"
            fill={shirtSecondaryColor}
            fillOpacity="0.44"
          />
          <path d="M34,33 Q26,27 20,21" stroke="#FFFFFF" strokeOpacity="0.26" strokeWidth="0.8" fill="none" />
          <ellipse cx="30" cy="11" rx="5.2" ry="2.2" transform="rotate(-36 30 11)" fill="#4B7B5C" fillOpacity="0.44" />
          <ellipse cx="10" cy="32" rx="4.8" ry="2.0" transform="rotate(32 10 32)" fill="#4B7B5C" fillOpacity="0.40" />
        </pattern>
        {/* Art Deco Gilded Fan Arches */}
        <pattern id={`${uid}-clothPat-art-deco`} patternUnits="userSpaceOnUse" width="24" height="24">
          <path d="M0,24 A12,12 0 0,1 24,24" stroke={shirtSecondaryColor} strokeOpacity="0.58" strokeWidth="1.2" fill="none" />
          <path d="M4,24 A8,8 0 0,1 20,24" stroke={shirtSecondaryColor} strokeOpacity="0.42" strokeWidth="0.9" fill="none" />
          <path d="M8,24 A4,4 0 0,1 16,24" stroke={shirtSecondaryColor} strokeOpacity="0.34" strokeWidth="0.8" fill="none" />
          <path d="M-12,12 A12,12 0 0,1 12,12 M12,12 A12,12 0 0,1 36,12" stroke={shirtSecondaryColor} strokeOpacity="0.54" strokeWidth="1.1" fill="none" />
          <path d="M-8,12 A8,8 0 0,1 8,12 M16,12 A8,8 0 0,1 32,12" stroke={shirtSecondaryColor} strokeOpacity="0.36" strokeWidth="0.85" fill="none" />
          <line x1="12" y1="12" x2="12" y2="24" stroke={shirtSecondaryColor} strokeOpacity="0.30" strokeWidth="0.7" />
        </pattern>
        {/* Sculptural Fluid Marble Veining */}
        <pattern id={`${uid}-clothPat-marble`} patternUnits="userSpaceOnUse" width="48" height="48">
          <path
            d="M-4,12 C8,6 18,22 32,16 C40,12 45,8 52,12"
            stroke={shirtSecondaryColor}
            strokeOpacity="0.46"
            strokeWidth="2.4"
            fill="none"
          />
          <path
            d="M-4,14 C10,9 19,24 33,18 C41,14 45,10 52,14"
            stroke="#FFFFFF"
            strokeOpacity="0.28"
            strokeWidth="0.9"
            fill="none"
          />
          <path
            d="M-4,36 C10,30 20,42 34,34 C42,30 46,32 52,36"
            stroke={shirtSecondaryColor}
            strokeOpacity="0.40"
            strokeWidth="1.8"
            fill="none"
          />
          <path
            d="M14,-4 C18,12 28,22 24,38 C22,44 26,48 30,52"
            stroke="#FFFFFF"
            strokeOpacity="0.18"
            strokeWidth="1.2"
            fill="none"
          />
        </pattern>
        {/* Modernist Architectural Terrazzo Chips */}
        <pattern id={`${uid}-clothPat-terrazzo`} patternUnits="userSpaceOnUse" width="32" height="32">
          <polygon points="4,5 10,3 9,9 3,8" fill={shirtSecondaryColor} fillOpacity="0.62" />
          <polygon points="18,6 24,8 21,13 16,10" fill="#FFFFFF" fillOpacity="0.34" />
          <polygon points="26,18 31,17 29,24 24,22" fill={shirtSecondaryColor} fillOpacity="0.54" />
          <polygon points="8,19 14,17 15,23 9,25" fill="#18181B" fillOpacity="0.32" />
          <polygon points="18,24 22,26 20,30 15,28" fill="#E5C089" fillOpacity="0.52" />
          <circle cx="27" cy="6" r="1.4" fill={shirtSecondaryColor} fillOpacity="0.55" />
          <circle cx="4" cy="27" r="1.5" fill="#FFFFFF" fillOpacity="0.32" />
        </pattern>
        {/* Celestial Evening Starlets */}
        <pattern id={`${uid}-clothPat-stars`} patternUnits="userSpaceOnUse" width="32" height="32">
          <path d="M9,4 L10.1,7.9 L14,9 L10.1,10.1 L9,14 L7.9,10.1 L4,9 L7.9,7.9 Z" fill={shirtSecondaryColor} fillOpacity="0.72" />
          <path d="M24,19 L24.9,22.1 L28,23 L24.9,23.9 L24,27 L23.1,23.9 L20,23 L23.1,22.1 Z" fill={shirtSecondaryColor} fillOpacity="0.64" />
          <circle cx="25" cy="7" r="1.1" fill="#FFFFFF" fillOpacity="0.52" />
          <circle cx="7" cy="24" r="1.0" fill="#FFFFFF" fillOpacity="0.48" />
          <circle cx="17" cy="15" r="0.8" fill={shirtSecondaryColor} fillOpacity="0.55" />
        </pattern>
        {/* Parisian Couture Bouclé Tweed */}
        <pattern id={`${uid}-clothPat-tweed`} patternUnits="userSpaceOnUse" width="16" height="16">
          <rect x="0" y="2" width="16" height="2" fill={shirtSecondaryColor} fillOpacity="0.34" />
          <rect x="0" y="10" width="16" height="1.6" fill="#FFFFFF" fillOpacity="0.22" />
          <rect x="3" y="0" width="2" height="16" fill={shirtSecondaryColor} fillOpacity="0.34" />
          <rect x="11" y="0" width="1.6" height="16" fill="#000000" fillOpacity="0.22" />
          <line x1="0" y1="6" x2="7" y2="6" stroke="#F6E5C3" strokeOpacity="0.42" strokeWidth="1.1" />
          <line x1="9" y1="14" x2="16" y2="14" stroke="#F6E5C3" strokeOpacity="0.38" strokeWidth="1.1" />
          <line x1="7" y1="1" x2="7" y2="8" stroke="#FFFFFF" strokeOpacity="0.26" strokeWidth="1" />
        </pattern>
        {/* Fine Diamond Fishnet Pattern for Punk Boutique Tights */}
        <pattern id={`${uid}-fishnetPat`} patternUnits="userSpaceOnUse" width="9" height="11">
          <path d="M4.5,0 L9,5.5 L4.5,11 L0,5.5 Z" stroke="#12131A" strokeOpacity="0.58" strokeWidth="0.85" fill="none" />
        </pattern>
      </defs>

      {/* 0. Grounded Floor Contact & Cast Shadow (always behind body, arms & feet at FLOOR_Y) */}
      {showLegs && <LowerBodyLegs {...lowerBodyCommonProps} layer="floor-shadow" />}

      {/* 1. Background Arm Layer (ONLY used when far arm tucks behind chest on deep >24° manual 3/4 turns) */}
      {leftArmBehind && renderUpperArmAndRest('left', leftArm, leftForearmFront ? 'upper-only' : 'all')}
      {rightArmBehind && renderUpperArmAndRest('right', rightArm, rightForearmFront ? 'upper-only' : 'all')}

      {/* 1B. Back-of-Neck Collar Arch (strictly BEHIND neck skin cylinder so the collar wraps naturally around the nape!) */}
      {(clothingStyle === 'polo' ||
        clothingStyle === 'dress-shirt' ||
        clothingStyle === 'suit-tie' ||
        clothingStyle === 'blazer' ||
        clothingStyle === 'jacket' ||
        clothingStyle === 'hoodie' ||
        clothingStyle === 'tshirt') && (() => {
        const backArchLift =
          clothingStyle === 'polo'
            ? (isMale ? 9.5 : 11.0)
            : clothingStyle === 'dress-shirt' || clothingStyle === 'suit-tie'
              ? 10.5
              : clothingStyle === 'hoodie'
                ? 12.5
                : clothingStyle === 'tshirt'
                  ? 5.5
                  : 8.5;
        const sidePad = clothingStyle === 'polo' || clothingStyle === 'dress-shirt' ? 4.2 : 2.6;
        const backCollarFill =
          clothingStyle === 'suit-tie'
            ? '#CBD5E1'
            : adjustColor(shirtColor, -26);
        const backCollarRim =
          clothingStyle === 'suit-tie'
            ? '#E2E8F0'
            : adjustColor(shirtColor, -10);
        const backCollarPath =
          `M${n(colL - sidePad)},${n(colTopY + 4)} ` +
          `C ${n(colL - sidePad + 1)},${n(colTopY - backArchLift * 0.72)}, ${n(cxNeck - collarHalfW * 0.52)},${n(colTopY - backArchLift)}, ${n(cxNeck)},${n(colTopY - backArchLift)} ` +
          `C ${n(cxNeck + collarHalfW * 0.52)},${n(colTopY - backArchLift)}, ${n(colR + sidePad - 1)},${n(colTopY - backArchLift * 0.72)}, ${n(colR + sidePad)},${n(colTopY + 4)} ` +
          `L ${n(colR - 1)},${n(colTopY + 12)} L ${n(colL + 1)},${n(colTopY + 12)} Z`;
        return (
          <g pointerEvents="none">
            <path d={backCollarPath} fill={backCollarFill} stroke="rgba(0,0,0,0.34)" strokeWidth="1.05" />
            <path
              d={`M${n(colL - sidePad + 0.8)},${n(colTopY + 2)} C ${n(colL - sidePad + 1.5)},${n(colTopY - backArchLift * 0.68)}, ${n(cxNeck - collarHalfW * 0.52)},${n(colTopY - backArchLift + 0.9)}, ${n(cxNeck)},${n(colTopY - backArchLift + 0.9)} ` +
                `C ${n(cxNeck + collarHalfW * 0.52)},${n(colTopY - backArchLift + 0.9)}, ${n(colR + sidePad - 1.5)},${n(colTopY - backArchLift * 0.68)}, ${n(colR + sidePad - 0.8)},${n(colTopY + 2)}`}
              stroke={backCollarRim}
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
              opacity="0.72"
            />
          </g>
        );
      })()}

      {/* 2. Unified Neck, Superior Scapula/Trapezius Ridge ABOVE Shoulder, Clavicle Bones, Deltoid Caps & Upper Chest Skin */}
      {hasRearCollarBand && (
        <path
          d={`M${n(colL - 1.5)},${n(colTopY + 8)} L ${n(colL)},${n(colTopY - 2.5)} Q ${n((colL + colR) * 0.5)},${n(colTopY - (clothingStyle === 'turtleneck' ? 18 : clothingStyle === 'track-jacket' ? 15 : 8.5))}, ${n(colR)},${n(colTopY - 2.5)} L ${n(colR + 1.5)},${n(colTopY + 8)} Z`}
          fill={adjustColor(shirtColor, -28)}
          stroke="rgba(0,0,0,0.24)"
          strokeWidth="0.9"
        />
      )}
      <path d={upperBodySkinPath} fill={skinColor} />
      <g clipPath={`url(#${uid}-bodySkinClip)`}>
        <rect x="24" y="244" width="252" height="184" fill={`url(#${uid}-neckCylShade)`} />
        {/* Full-body directional lighting & shadow across neck, shoulders, clavicles & upper chest */}
        <rect
          x="24"
          y="244"
          width="252"
          height="184"
          fill={`url(#${uid}-fullBodyTorsoShadow)`}
          opacity={(0.46 + effBodyShadow * 0.50).toFixed(3)}
        />
        {skinTexIntensity > 0.01 && (
          <rect
            x="24"
            y="244"
            width="252"
            height="184"
            fill={
              activeSkinTexture === 'matte'
                ? `url(#${uid}-skinVelvetPattern)`
                : activeSkinTexture === 'textured'
                  ? `url(#${uid}-skinRichPattern)`
                  : `url(#${uid}-skinPoresPattern)`
            }
            opacity={(skinTexIntensity * (activeSkinTexture === 'textured' ? 0.50 : 0.30)).toFixed(3)}
          />
        )}

        {/* Refined Sternocleidomastoid (SCM) soft neck planes & natural suprasternal hollow */}
        <g pointerEvents="none">
          {(() => {
            const scmAlphaBase = clamp(0.11 * lerp(0.65, 1.32, faceShade), 0.04, 0.19);
            const leftScmTurnVis = sinY >= 0 ? lerp(1, 1.15, headProfileT) : lerp(1, 0.16, headProfileT);
            const rightScmTurnVis = sinY <= 0 ? lerp(1, 1.15, headProfileT) : lerp(1, 0.16, headProfileT);
            const leftScmEmph = clamp((1 + s * 0.42 - worldLight.x * 0.14) * leftScmTurnVis, 0.12, 1.38);
            const rightScmEmph = clamp((1 - s * 0.42 + worldLight.x * 0.14) * rightScmTurnVis, 0.12, 1.38);
            const scmStartY = lerp(neckTopAnchorY, 296, 0.24);
            const scmCtrlY1 = lerp(scmStartY, clavStartY - 2.5, 0.44);
            const scmCtrlY2 = lerp(scmStartY, clavStartY - 2.5, 0.78);
            const scmStartLX = lerp(nTopL, nBaseL, 0.20) + headProfileT * (sinY >= 0 ? 4.2 : 1.0);
            const scmStartRX = lerp(nTopR, nBaseR, 0.20) - headProfileT * (sinY <= 0 ? 4.2 : 1.0);
            const leftScmPath = `M${n(scmStartLX)},${n(scmStartY)} C ${n(lerp(scmStartLX, clavStartLX + 1.2, 0.36))},${n(scmCtrlY1)}, ${n(lerp(scmStartLX, clavStartLX + 1.2, 0.72))},${n(scmCtrlY2)}, ${n(clavStartLX + 1.2)},${n(clavStartY - 2.2)}`;
            const rightScmPath = `M${n(scmStartRX)},${n(scmStartY)} C ${n(lerp(scmStartRX, clavStartRX - 1.2, 0.36))},${n(scmCtrlY1)}, ${n(lerp(scmStartRX, clavStartRX - 1.2, 0.72))},${n(scmCtrlY2)}, ${n(clavStartRX - 1.2)},${n(clavStartY - 2.2)}`;
            return (
              <>
                <g filter={`url(#${uid}-softAnatBlur)`}>
                  <path
                    d={leftScmPath}
                    stroke={`rgba(58, 25, 14, ${clamp(scmAlphaBase * leftScmEmph, 0.02, 0.22).toFixed(3)})`}
                    strokeWidth={isMale ? '4.2' : '2.8'}
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path
                    d={rightScmPath}
                    stroke={`rgba(58, 25, 14, ${clamp(scmAlphaBase * rightScmEmph, 0.02, 0.22).toFixed(3)})`}
                    strokeWidth={isMale ? '4.2' : '2.8'}
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
                {/* Delicate satin highlight along each SCM sternal tendon */}
                <g filter={`url(#${uid}-softBoneHlBlur)`}>
                  <path
                    d={leftScmPath}
                    stroke={`rgba(255, 250, 244, ${clamp(0.16 * leftScmEmph, 0.02, 0.22).toFixed(3)})`}
                    strokeWidth={isMale ? '1.5' : '1.05'}
                    strokeLinecap="round"
                    fill="none"
                    transform="translate(-1.3, -0.3)"
                  />
                  <path
                    d={rightScmPath}
                    stroke={`rgba(255, 250, 244, ${clamp(0.16 * rightScmEmph, 0.02, 0.22).toFixed(3)})`}
                    strokeWidth={isMale ? '1.5' : '1.05'}
                    strokeLinecap="round"
                    fill="none"
                    transform="translate(1.3, -0.3)"
                  />
                </g>
              </>
            );
          })()}
          {/* Softly feathered suprasternal (jugular) hollow & gentle manubrium light lip */}
          <ellipse
            cx={n(cxNeck)}
            cy={n(309.4 + clavBreathDy * 0.6)}
            rx={isMale ? '6.4' : '5.2'}
            ry={isMale ? '3.5' : '2.8'}
            fill={`rgba(58, 24, 14, ${clamp(0.15 * lerp(0.68, 1.32, faceShade), 0.05, 0.22).toFixed(3)})`}
            filter={`url(#${uid}-softAnatBlur)`}
          />
          <path
            d={`M${n(cxNeck - 5.2)},${n(313.6 + clavBreathDy * 0.7)} Q ${n(cxNeck)},${n(315.8 + clavBreathDy * 0.7)}, ${n(cxNeck + 5.2)},${n(313.6 + clavBreathDy * 0.7)}`}
            stroke="rgba(255, 250, 244, 0.22)"
            strokeWidth="1.25"
            strokeLinecap="round"
            fill="none"
            filter={`url(#${uid}-softBoneHlBlur)`}
          />
          {/* Subtle upper sternum / manubrium dermal plane between medial clavicles */}
          <path
            d={`M${n(cxNeck - 3.8)},${n(316 + clavBreathDy)} L ${n(cxNeck + 3.8)},${n(316 + clavBreathDy)} L ${n(cxNeck + 2.4)},${n(340 + clavBreathDy)} L ${n(cxNeck - 2.4)},${n(340 + clavBreathDy)} Z`}
            fill="rgba(255, 248, 240, 0.08)"
            filter={`url(#${uid}-softAnatBlur)`}
          />
        </g>

        {/* Projected chin & jawline contour shadow cast onto neck (scaled 1:1 with headScale so shadow tracks the real chin) */}
        {softNeckShadow > 0.01 && (
          <g
            transform={
              Math.abs(effHeadScale - 1) > 0.003
                ? `translate(150 ${headScalePivotY}) scale(${effHeadScale.toFixed(4)}) translate(-150 ${-headScalePivotY}) translate(${relHeadToNeckX.toFixed(2)} ${relHeadToNeckY.toFixed(2)}) rotate(${headTilt.toFixed(2)} 150 155)`
                : `translate(${relHeadToNeckX.toFixed(2)} ${relHeadToNeckY.toFixed(2)}) rotate(${headTilt.toFixed(2)} 150 155)`
            }
          >
            <g
              transform={`translate(${(sinY * 3.6 + neckCastShiftX).toFixed(2)}, ${(20 + headNodY * 0.35 - sinP * 6.0 + neckCastShiftY).toFixed(2)})`}
              opacity={clamp(softNeckShadow * (0.34 + pitchDownT * 0.12 - pitchUpT * 0.08), 0, 0.42).toFixed(3)}
              filter={`url(#${uid}-softAnatBlur)`}
            >
              <path d={facePath} fill="#36160B" />
            </g>
            <g
              transform={`translate(${(sinY * 2.2 + neckCastShiftX * 0.72).toFixed(2)}, ${(13.0 + headNodY * 0.3 - sinP * 4.2 + neckCastShiftY * 0.7).toFixed(2)})`}
              filter={`url(#${uid}-softBoneHlBlur)`}
            >
              <path d={facePath} fill={`url(#${uid}-chinContourCast)`} />
            </g>
            <g
              transform={`translate(${(sinY * 0.9 + neckCastShiftX * 0.32).toFixed(2)}, ${(4.8 - sinP * 2.0 + neckCastShiftY * 0.32).toFixed(2)})`}
              opacity={clamp(softNeckShadow * (0.62 + pitchDownT * 0.14), 0, 0.66).toFixed(3)}
              filter={`url(#${uid}-softBoneHlBlur)`}
            >
              <path d={facePath} fill="#260E06" />
            </g>
          </g>
        )}

        {/* Central throat wrap falloff */}
        <ellipse
          cx={cxNeck + headTilt * 0.45 + sinY * 10 * effHeadScale + neckCastShiftX * 0.65}
          cy={(isMale ? 286 : 279) + headRealT * (isMale ? 6.5 : 9.5) + headNodY * 0.55 - sinP * 14 * effHeadScale + chinDeltaY * 0.7 + neckCastShiftY * 0.55}
          rx={(isMale ? 24 : 18) * lerp(1, 0.80, headRealT)}
          ry={18 * lerp(1, 0.74, headRealT)}
          fill={`url(#${uid}-chinCastNeck)`}
          opacity="0.34"
        />

        {/* SOFT NATURAL TRAPEZIUS SLOPE & SUPRACLAVICULAR HOLLOW */}
        <g pointerEvents="none">
          <g filter={`url(#${uid}-softAnatBlur)`}>
            <path
              d={trapMassPathL}
              fill={`rgba(62, 27, 15, ${clamp((0.08 - s * 0.05 + (effTrapBoost * 0.04)) * lerp(0.7, 1.3, faceShade), 0.03, 0.19).toFixed(3)})`}
            />
            <path
              d={trapMassPathR}
              fill={`rgba(62, 27, 15, ${clamp((0.08 + s * 0.05 + (effTrapBoost * 0.04)) * lerp(0.7, 1.3, faceShade), 0.03, 0.19).toFixed(3)})`}
            />
            {/* Delicate feathered supraclavicular hollow nestled above each collarbone */}
            <path
              d={`M${n(clavStartLX - 5)},${n(clavStartY - 3.6)} Q ${n(clavMidLX)},${n(lerp(scapPeakYL, clavEndYL, 0.74))}, ${n(clavEndLX + 9)},${n(clavEndYL - 2.8)}`}
              stroke={`rgba(62, 26, 15, ${clamp(0.14 * clavVisL * lerp(0.68, 1.3, faceShade), 0.04, 0.21).toFixed(3)})`}
              strokeWidth={isMale ? '4.4' : '3.6'}
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={`M${n(clavStartRX + 5)},${n(clavStartY - 3.6)} Q ${n(clavMidRX)},${n(lerp(scapPeakYR, clavEndYR, 0.74))}, ${n(clavEndRX - 9)},${n(clavEndYR - 2.8)}`}
              stroke={`rgba(62, 26, 15, ${clamp(0.14 * clavVisR * lerp(0.68, 1.3, faceShade), 0.04, 0.21).toFixed(3)})`}
              strokeWidth={isMale ? '4.4' : '3.6'}
              strokeLinecap="round"
              fill="none"
            />
          </g>
          {/* Smooth natural satin rim along superior trapezius line */}
          <g filter={`url(#${uid}-softBoneHlBlur)`}>
            <path
              d={scapulaRidgeL}
              stroke={`rgba(255, 250, 244, ${clamp(0.20 + Math.max(0, s) * 0.10 + Math.max(0, -worldLight.x) * 0.08, 0.08, 0.34).toFixed(3)})`}
              strokeWidth={isMale ? '1.9' : '1.5'}
              strokeLinecap="round"
              fill="none"
            />
            <path
              d={scapulaRidgeR}
              stroke={`rgba(255, 250, 244, ${clamp(0.20 + Math.max(0, -s) * 0.10 + Math.max(0, worldLight.x) * 0.08, 0.08, 0.34).toFixed(3)})`}
              strokeWidth={isMale ? '1.9' : '1.5'}
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>

        {/* NATURAL FEATHERED CLAVICLE BONES (soft sculpted shading + satin crest highlight, no harsh stamped lines or dots) */}
        <g pointerEvents="none">
          {/* Soft feathered infraclavicular dermal falloff beneath each collarbone */}
          <g filter={`url(#${uid}-softAnatBlur)`}>
            <path
              d={clavPathL}
              stroke={`rgba(68, 30, 16, ${clamp(0.20 * clavVisL * lerp(0.68, 1.3, faceShade), 0.06, 0.28).toFixed(3)})`}
              strokeWidth={isMale ? '4.2' : '3.4'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, 2.6)"
            />
            <path
              d={clavPathR}
              stroke={`rgba(68, 30, 16, ${clamp(0.20 * clavVisR * lerp(0.68, 1.3, faceShade), 0.06, 0.28).toFixed(3)})`}
              strokeWidth={isMale ? '4.2' : '3.4'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, 2.6)"
            />
          </g>
          {/* Delicate defined lower collarbone edge */}
          <g filter={`url(#${uid}-softBoneHlBlur)`}>
            <path
              d={clavPathL}
              stroke={`rgba(82, 38, 22, ${clamp(0.16 * clavVisL * lerp(0.65, 1.3, faceShade), 0.05, 0.23).toFixed(3)})`}
              strokeWidth={isMale ? '1.5' : '1.2'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, 1.35)"
            />
            <path
              d={clavPathR}
              stroke={`rgba(82, 38, 22, ${clamp(0.16 * clavVisR * lerp(0.65, 1.3, faceShade), 0.05, 0.23).toFixed(3)})`}
              strokeWidth={isMale ? '1.5' : '1.2'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, 1.35)"
            />
            {/* Warm ivory satin highlight tracing the upper silhouette of the clavicle bone */}
            <path
              d={clavPathL}
              stroke={`rgba(255, 250, 244, ${(0.38 * clavVisL).toFixed(3)})`}
              strokeWidth={isMale ? '2.0' : '1.75'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, -0.35)"
            />
            <path
              d={clavPathR}
              stroke={`rgba(255, 250, 244, ${(0.38 * clavVisR).toFixed(3)})`}
              strokeWidth={isMale ? '2.0' : '1.75'}
              strokeLinecap="round"
              fill="none"
              transform="translate(0, -0.35)"
            />
            {/* Subtle soft sternoclavicular & acromion bony light catches */}
            <ellipse cx={n(clavStartLX)} cy={n(clavStartY - 0.3)} rx="2.6" ry="1.4" fill={`rgba(255,250,244,${(0.24 * clavVisL).toFixed(3)})`} />
            <ellipse cx={n(clavStartRX)} cy={n(clavStartY - 0.3)} rx="2.6" ry="1.4" fill={`rgba(255,250,244,${(0.24 * clavVisR).toFixed(3)})`} />
            <ellipse cx={n(acromionXL + 2)} cy={n(acromionYL + 2.4)} rx={n(5.2 * lerp(1, 0.72, Math.max(0, -s)))} ry="2.1" transform={`rotate(-14 ${n(acromionXL + 2)} ${n(acromionYL + 2.4)})`} fill={`rgba(255,250,244,${(0.22 * clavVisL).toFixed(3)})`} />
            <ellipse cx={n(acromionXR - 2)} cy={n(acromionYR + 2.4)} rx={n(5.2 * lerp(1, 0.72, Math.max(0, s)))} ry="2.1" transform={`rotate(14 ${n(acromionXR - 2)} ${n(acromionYR + 2.4)})`} fill={`rgba(255,250,244,${(0.22 * clavVisR).toFixed(3)})`} />
          </g>
        </g>

        {/* Subtle feminine upper-bust décolleté contour (respects bustSeparation, 3D torsoYaw & bust breathing) */}
        {showsDecolleteSkin && (
          <g transform={`translate(0 ${(-bustB * 1.65).toFixed(2)})`}>
            <ellipse
              cx={n(cxChest - m.bustSpacingX * cEff * 0.72)}
              cy={n(m.bustApexY - m.bustRadiusY * 1.12)}
              rx={n(m.bustRadiusX * 0.60 * (1 + bustB * 0.025))}
              ry={n(m.bustRadiusY * 0.40 * (1 + bustB * 0.03))}
              fill={`rgba(255, 248, 240, ${clamp(0.16 * m.bustVolume * (1 + bustB * 0.14), 0.06, 0.24).toFixed(3)})`}
              filter={`url(#${uid}-softAnatBlur)`}
            />
            <ellipse
              cx={n(cxChest + m.bustSpacingX * cEff * 0.72)}
              cy={n(m.bustApexY - m.bustRadiusY * 1.12)}
              rx={n(m.bustRadiusX * 0.60 * (1 + bustB * 0.025))}
              ry={n(m.bustRadiusY * 0.40 * (1 + bustB * 0.03))}
              fill={`rgba(255, 248, 240, ${clamp(0.16 * m.bustVolume * (1 + bustB * 0.14), 0.06, 0.24).toFixed(3)})`}
              filter={`url(#${uid}-softAnatBlur)`}
            />
            {m.bustSeparationFactor < 0.55 ? (
              <path
                d={`M${n(cxChest)},${n(m.bustApexY - m.bustRadiusY * 1.12)} L ${n(cxChest)},${n(m.bustApexY - m.bustRadiusY * 0.34)}`}
                stroke={`rgba(74, 34, 20, ${clamp(0.22 * m.bustVolume * clamp(1 - m.bustSeparationFactor * 0.9, 0.15, 1.1) * lerp(0.7, 1.3, faceShade), 0.05, 0.30).toFixed(3)})`}
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
                filter={`url(#${uid}-softBoneHlBlur)`}
              />
            ) : (
              /* Soft separated inner upper-bust arcs over natural sternum plane */
              <path
                d={`M${n(cxChest - 8)},${n(m.bustApexY - m.bustRadiusY * 1.05)} Q ${n(cxChest - 5.5)},${n(m.bustApexY - m.bustRadiusY * 0.65)}, ${n(cxChest - 7)},${n(m.bustApexY - m.bustRadiusY * 0.35)} ` +
                  `M${n(cxChest + 8)},${n(m.bustApexY - m.bustRadiusY * 1.05)} Q ${n(cxChest + 5.5)},${n(m.bustApexY - m.bustRadiusY * 0.65)}, ${n(cxChest + 7)},${n(m.bustApexY - m.bustRadiusY * 0.35)}`}
                stroke={`rgba(74, 34, 20, ${clamp(0.15 * m.bustVolume * lerp(0.7, 1.3, faceShade), 0.05, 0.22).toFixed(3)})`}
                strokeWidth="1.35"
                strokeLinecap="round"
                fill="none"
                filter={`url(#${uid}-softBoneHlBlur)`}
              />
            )}
          </g>
        )}

        {/* Smooth feathered bare-shoulder slope sheen & subtle anterior axillary fold */}
        <path
          d={`M${n(acromionXL + 3)},${n(acromionYL + 4)} Q ${n(lerp(acromionXL, apL, 0.48))},${n(shDropYL + 8)}, ${n(apL - 1)},${n(m.armpitY - 3)} ` +
            `M${n(acromionXR - 3)},${n(acromionYR + 4)} Q ${n(lerp(acromionXR, apR, 0.48))},${n(shDropYR + 8)}, ${n(apR + 1)},${n(m.armpitY - 3)}`}
          stroke={`rgba(74, 34, 20, ${(0.09 * lerp(0.7, 1.25, faceShade)).toFixed(3)})`}
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
          filter={`url(#${uid}-softBoneHlBlur)`}
        />
      </g>

      {/* 2B. Sculpted bare midriff skin for cropped sport-top (with organic diaphragmatic belly breathing) */}
      {isSportCrop && (
        <g>
          <path d={midriffSkinPath} fill={skinColor} stroke={skinDeep} strokeWidth="0.55" strokeOpacity="0.35" />
          <path d={midriffSkinPath} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity="0.88" />
          {/* Soft diaphragmatic belly expansion catchlight & subtle exhale hollow */}
          {Math.abs(bellyB) > 0.04 && (
            <ellipse
              cx={n(cxWaist + worldLight.x * 3.5)}
              cy={n(m.waistY - 11 - bellyB * 1.4)}
              rx={n((waR - waL) * (0.28 + Math.max(0, bellyB) * 0.04))}
              ry={n(15 + Math.max(0, bellyB) * 2.5)}
              fill={bellyB > 0 ? '#FFF7EE' : '#240E08'}
              opacity={clamp(Math.abs(bellyB) * (bellyB > 0 ? 0.095 : 0.065), 0, 0.11).toFixed(3)}
            />
          )}
          {/* Subtle athletic abdominal midline & navel shifting gently with belly breath */}
          <path
            d={`M${n(cxWaist)},${n(cropTopY + 12)} L ${n(cxWaist)},${n(m.waistY - 3 - bellyB * 1.1)}`}
            stroke={skinDark}
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.28"
          />
          <ellipse cx={n(cxWaist)} cy={n(m.waistY - 1 - bellyB * 1.25)} rx={n(2.1 + bellyB * 0.14)} ry={n(3.2 - bellyB * 0.12)} fill={skinDeep} opacity="0.36" />
          {/* Soft shadow cast by sports top underband onto upper abdomen */}
          <path
            d={`M${n(lerp(ubL, waL, 0.45))},${n(cropTopY + 8)} Q ${n(cxWaist)},${n(cropTopY + 13 - lungB * 0.9)}, ${n(lerp(ubR, waR, 0.45))},${n(cropTopY + 8)}`}
            stroke="rgba(26,10,6,0.30)"
            strokeWidth="4.5"
            fill="none"
          />
        </g>
      )}

      {/* 3A. Full-Body Grounded Legs, Bottoms & Feet (rendered BEHIND untucked tops, sport-top & dresses) */}
      {showLegs && (showUntuckedHem || isDressStyle || isSportCrop) && (
        <LowerBodyLegs
          {...lowerBodyCommonProps}
          clipAboveDressHem={isDressStyle}
          layer="legs"
        />
      )}

      {/* 3. Main Torso / Boutique Dress Garment Base */}
      <path d={torsoGarmentPath} fill={isLayeredOpen ? innerShirtFill : shirtColor} />

      <g clipPath={`url(#${uid}-torsoGarmentClip)`}>
        {!isLayeredOpen && effectivePatternUrl && (
          <rect
            x="16"
            y="286"
            width="268"
            height={isDressStyle ? '382' : '264'}
            fill={effectivePatternUrl}
            opacity={clothingStyle === 'dark-goth-dress' ? '0.68' : '0.90'}
          />
        )}

        <rect x="16" y="286" width="268" height={isDressStyle ? '382' : '264'} fill={`url(#${uid}-shirtShade)`} />
        <rect x="16" y="286" width="268" height={isDressStyle ? '382' : '264'} fill={`url(#${uid}-torsoCylShade)`} opacity="0.62" />
        <rect x="16" y="286" width="268" height={isDressStyle ? '382' : '264'} fill={`url(#${uid}-fullBodyTorsoShadow)`} opacity={(0.55 + effBodyShadow * 0.45).toFixed(3)} />

        {/* Subtle shoulder specular highlights riding over the rotating shoulders */}
        {clothingStyle !== 'off-shoulder' &&
          clothingStyle !== 'tank-top' &&
          clothingStyle !== 'sport-top' &&
          clothingStyle !== 'sweetheart-top' &&
          clothingStyle !== 'floral-dress' &&
          clothingStyle !== 'punk-newwave-dress' && (
            <>
              <ellipse cx={n(lerp(colL, acromionXL, 0.58))} cy={n(lerp(298, acromionYL, 0.52) + 4)} rx="20" ry="5" transform={`rotate(-14 ${n(lerp(colL, acromionXL, 0.58))} ${n(lerp(298, acromionYL, 0.52) + 4)})`} fill="rgba(255,255,255,0.13)" />
              <ellipse cx={n(lerp(colR, acromionXR, 0.58))} cy={n(lerp(298, acromionYR, 0.52) + 4)} rx="20" ry="5" transform={`rotate(14 ${n(lerp(colR, acromionXR, 0.58))} ${n(lerp(298, acromionYR, 0.52) + 4)})`} fill="rgba(255,255,255,0.13)" />
            </>
          )}

        {/* Sculpted 3D Bust / Pectoral Volumetric Modeling */}
        {renderChestVolumeOverlay(1.0)}

        {/* Whisper-soft multi-zone respiratory light modulation over upper lungs/ribcage & belly/diaphragm */}
        {!isSportCrop && (Math.abs(lungB) > 0.04 || Math.abs(bellyB) > 0.04) && (
          <g pointerEvents="none">
            {/* Upper thoracic lung fill catchlight across upper sternum / ribcage */}
            {lungB > 0.04 && (
              <ellipse
                cx={n(cxChest + worldLight.x * 4)}
                cy={n(m.bustApexY - 14 - lungB * 1.4)}
                rx={n((buR - buL) * 0.34)}
                ry={n(16 + lungB * 2.2)}
                fill="#FFFFFF"
                opacity={clamp(lungB * 0.068 * effLightIntensity, 0, 0.085).toFixed(3)}
              />
            )}
            {/* Diaphragmatic / abdominal soft breath volume over upper-mid belly */}
            {Math.abs(bellyB) > 0.04 && (
              <>
                <ellipse
                  cx={n(cxWaist + worldLight.x * 4.5)}
                  cy={n(m.waistY - 14 - bellyB * 1.6)}
                  rx={n((waR - waL) * (0.31 + Math.max(0, bellyB) * 0.035))}
                  ry={n(20 + Math.max(0, bellyB) * 3.0)}
                  fill={bellyB > 0 ? '#FFF9F2' : '#050812'}
                  opacity={clamp(Math.abs(bellyB) * (bellyB > 0 ? 0.072 * effLightIntensity : 0.055), 0, 0.088).toFixed(3)}
                />
                {/* Whisper-soft lower-belly shadow drop when abdomen expands gently forward on inhale */}
                {bellyB > 0.08 && (
                  <path
                    d={`M${n(waL + 16)},${n(m.waistY + 5 + bellyB * 1.2)} Q ${n(cxWaist)},${n(m.waistY + 11 + bellyB * 1.8)}, ${n(waR - 16)},${n(m.waistY + 5 + bellyB * 1.2)}`}
                    stroke="#040710"
                    strokeWidth="4.2"
                    strokeLinecap="round"
                    fill="none"
                    opacity={clamp(bellyB * 0.095 * (0.4 + effBodyShadow * 0.6), 0, 0.11).toFixed(3)}
                  />
                )}
              </>
            )}
          </g>
        )}

        {/* Natural armpit & side-waist fabric folds (subtly responsive to rib & belly breath) */}
        <path
          d={`M${n(apL)},${n(m.armpitY)} C ${n(apL + 7)},${n(m.armpitY + 14)}, ${n(ubL + 3)},${n(m.underBustY - 4)}, ${n(ubL + 6)},${n(m.underBustY + 6)} ` +
            `M${n(apR)},${n(m.armpitY)} C ${n(apR - 7)},${n(m.armpitY + 14)}, ${n(ubR - 3)},${n(m.underBustY - 4)}, ${n(ubR - 6)},${n(m.underBustY + 6)}`}
          stroke="rgba(0,0,0,0.14)"
          strokeWidth="2.0"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M${n(waL + 2)},${n(m.waistY - 4 - bellyB * 0.6)} C ${n(waL + 12)},${n(m.waistY + 1)}, ${n(waL + 20)},${n(m.waistY + 2)}, ${n(waL + 28)},${n(m.waistY + 3)} ` +
            `M${n(waR - 2)},${n(m.waistY - 4 - bellyB * 0.6)} C ${n(waR - 12)},${n(m.waistY + 1)}, ${n(waR - 20)},${n(m.waistY + 2)}, ${n(waR - 28)},${n(m.waistY + 3)}`}
          stroke="rgba(0,0,0,0.11)"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
        />

        {/* Natural turn-only silhouette light & subtle under-glute drape shadow on boutique dresses (ZERO frontal blobs!) */}
        {isDressStyle && hipTurnFrac > 0.22 && (() => {
          const rawT = clamp((hipTurnFrac - 0.22) / 0.65, 0, 1);
          const turnVis = rawT * rawT * (3 - 2 * rawT);
          const sideDir = sh >= 0 ? 1 : -1;
          const edgeX = sh >= 0 ? hiL : hiR;
          return (
            <g pointerEvents="none" opacity={turnVis.toFixed(3)}>
              {/* Delicate curved highlight hugging strictly along the turned outer hip/glute silhouette */}
              <path
                d={`M${n(edgeX + sideDir * 3.5)},${n(hipPeakY - 18)} Q ${n(edgeX + sideDir * 1.5)},${n(hipPeakY + 2)}, ${n(edgeX + sideDir * 5.5)},${n(hipPeakY + 24)}`}
                fill="none"
                stroke="rgba(255, 250, 245, 0.30)"
                strokeWidth="5.0"
                strokeLinecap="round"
                opacity={clamp(0.45 * effLightIntensity, 0.14, 0.55).toFixed(3)}
              />
              {/* Subtle soft drape shadow under the turned curve */}
              <path
                d={`M${n(edgeX + sideDir * 1.5)},${n(hipPeakY + 24)} Q ${n(edgeX + sideDir * 14)},${n(hipPeakY + 34)}, ${n(edgeX + sideDir * 28)},${n(hipPeakY + 25)}`}
                fill="none"
                stroke="rgba(4, 6, 14, 0.34)"
                strokeWidth="5.5"
                strokeLinecap="round"
                opacity={clamp(0.55 * (0.45 + effBodyShadow * 0.55), 0.14, 0.55).toFixed(3)}
              />
            </g>
          );
        })()}

        {/* Sculpted 3D fabric hand volume bulge for side-seam pockets on boutique dresses */}
        {isDressStyle && (((rp.leftPocket ?? 0) > 0.04 && !leftActive) || ((rp.rightPocket ?? 0) > 0.04 && !rightActive)) && (
          <g pointerEvents="none">
            {(
              [
                { side: 'left', raw: leftActive ? 0 : (rp.leftPocket ?? 0), wrist: leftArm, inDir: 1 },
                { side: 'right', raw: rightActive ? 0 : (rp.rightPocket ?? 0), wrist: rightArm, inDir: -1 },
              ] as const
            ).map(({ side, raw, wrist, inDir }) => {
              const v = clamp(raw, 0, 1);
              const vis = v * v * (3 - 2 * v);
              if (vis <= 0.03) return null;
              const bx = wrist.wx + inDir * 5.0;
              const by = wrist.wy + 21.5;
              const rot = side === 'left' ? -12 : 12;
              return (
                <g key={`dress-pkt-vol-${side}`} opacity={vis.toFixed(3)}>
                  <g transform={`translate(${n(bx)} ${n(by)}) rotate(${rot})`}>
                    <ellipse
                      cx={n(-worldLight.x * 2.8 - inDir * 1.2)}
                      cy={n(4.6)}
                      rx="12.2"
                      ry="16.5"
                      fill="#050812"
                      opacity={clamp((0.18 + effBodyShadow * 0.22) * vis, 0.06, 0.34).toFixed(3)}
                    />
                    <ellipse
                      cx={n(worldLight.x * 2.8)}
                      cy={n(-1.8)}
                      rx="10.2"
                      ry="14.2"
                      fill={adjustColor(shirtColor, 26)}
                      opacity={clamp(0.28 * effLightIntensity * vis, 0.06, 0.34).toFixed(3)}
                    />
                    <ellipse
                      cx={n(worldLight.x * 3.0 - inDir * 1.5)}
                      cy={n(-4.2)}
                      rx="5.2"
                      ry="6.6"
                      fill="#FFF8F2"
                      opacity={clamp(0.13 * effLightIntensity * vis, 0.03, 0.16).toFixed(3)}
                    />
                  </g>
                  <path
                    d={`M${n(wrist.wx + inDir * 7.5)},${n(wrist.wy + 3.5)} Q ${n(bx + inDir * 8.5)},${n(by - 2.5)}, ${n(bx + inDir * 4.5)},${n(by + 12.5)}`}
                    stroke="rgba(0,0,0,0.22)"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* Crisp bottom hem stitch / ribbing on untucked tops */}
        {showUntuckedHem && (
          <g>
            <path
              d={`M${n(lowerHiL - 2)},518.5 Q ${n(cxHip)},525.5, ${n(lowerHiR + 2)},518.5`}
              stroke="rgba(0,0,0,0.28)"
              strokeWidth="1.8"
              fill="none"
            />
            {clothingStyle === 'tshirt' ? (
              <path
                d={`M${n(lowerHiL - 2)},514 Q ${n(cxHip)},521, ${n(lowerHiR + 2)},514`}
                stroke="rgba(0,0,0,0.16)"
                strokeWidth="1.0"
                strokeDasharray="3 2"
                fill="none"
              />
            ) : (
              <path
                d={`M${n(lowerHiL - 2)},510 Q ${n(cxHip)},517, ${n(lowerHiR + 2)},510`}
                stroke="rgba(0,0,0,0.18)"
                strokeWidth="1.4"
                fill="none"
              />
            )}
          </g>
        )}

        {/* Embroidered Company Logo / Brand Monogram stitched directly onto clothing fabric (zero outer box/border) */}
        {(() => {
          const validDataUrl =
            typeof companyLogoDataUrl === 'string' &&
            /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(companyLogoDataUrl)
              ? companyLogoDataUrl
              : '';
          const cleanText = typeof companyLogoText === 'string' ? companyLogoText.trim().slice(0, 14) : '';
          if (!validDataUrl && !cleanText) return null;

          const placement: CompanyLogoPlacement = companyLogoPlacement ?? 'left-chest';
          const logoScale = clamp(companyLogoSize ?? 1, 0.6, 1.5);
          const sideOffset =
            placement === 'center-chest'
              ? 0
              : placement === 'left-chest'
                ? (isMale ? 22.5 : 17.5)
                : -(isMale ? 22.5 : 17.5);
          const logoX = cxChest + sideOffset * cEff;
          const logoY =
            placement === 'center-chest'
              ? m.bustApexY + (isMale ? 5 : 8) - lungB * 1.1
              : m.bustApexY - (isMale ? 6 : 4) - lungB * 1.1;
          const baseSize = (placement === 'center-chest' ? 38 : 26) * logoScale;
          const half = baseSize / 2;
          const skewY = clamp(-s * 10, -8, 8);
          const scaleX = clamp(cEff, 0.72, 1);

          // Determine shirt brightness so embroidered thread text contrasts cleanly directly on the cloth
          const hex = shirtColor.replace('#', '');
          const sr = hex.length === 6 ? parseInt(hex.slice(0, 2), 16) : 30;
          const sg = hex.length === 6 ? parseInt(hex.slice(2, 4), 16) : 40;
          const sb = hex.length === 6 ? parseInt(hex.slice(4, 6), 16) : 60;
          const shirtLum = (0.299 * sr + 0.587 * sg + 0.114 * sb) / 255;
          const isLightShirt = shirtLum > 0.62;
          const threadFill = isLightShirt ? '#1E293B' : '#F8FAFC';
          const threadAccent = isLightShirt ? '#0F766E' : '#FDE047';
          const threadShadow = isLightShirt ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.58)';
          const textHalfW = Math.max(12, cleanText.length * 2.7 * logoScale);

          return (
            <g
              transform={`translate(${n(logoX)} ${n(logoY)}) scale(${scaleX.toFixed(3)} 1) skewY(${skewY.toFixed(1)})`}
              pointerEvents="none"
            >
              {validDataUrl ? (
                <g>
                  {/* Subtle recessed thread shadow on cloth beneath the embroidered cutout */}
                  <image
                    href={validDataUrl}
                    x={(-half + 0.85).toFixed(1)}
                    y={(-half + 1.05).toFixed(1)}
                    width={baseSize.toFixed(1)}
                    height={baseSize.toFixed(1)}
                    preserveAspectRatio="xMidYMid meet"
                    opacity="0.22"
                    style={{ filter: 'brightness(0)' }}
                  />
                  {/* Frameless cut-out emblem integrated directly on the fabric */}
                  <image
                    href={validDataUrl}
                    x={(-half).toFixed(1)}
                    y={(-half).toFixed(1)}
                    width={baseSize.toFixed(1)}
                    height={baseSize.toFixed(1)}
                    preserveAspectRatio="xMidYMid meet"
                    opacity="0.95"
                  />
                  {/* Delicate diagonal satin-stitch fabric sheen unifying the emblem with garment fibers */}
                  <g opacity="0.16" stroke={isLightShirt ? '#0F172A' : '#FFFFFF'} strokeWidth="0.45" strokeDasharray="1.8 2.2">
                    <line x1={(-half * 0.72).toFixed(1)} y1={(-half * 0.45).toFixed(1)} x2={(half * 0.72).toFixed(1)} y2={(-half * 0.55).toFixed(1)} />
                    <line x1={(-half * 0.78).toFixed(1)} y1="0" x2={(half * 0.78).toFixed(1)} y2={(-half * 0.1).toFixed(1)} />
                    <line x1={(-half * 0.68).toFixed(1)} y1={(half * 0.45).toFixed(1)} x2={(half * 0.68).toFixed(1)} y2={(half * 0.35).toFixed(1)} />
                  </g>
                </g>
              ) : (
                <g>
                  {/* Direct embroidered satin-stitch lettering with zero outer box */}
                  <text
                    x="0.55"
                    y={(2.9 * logoScale).toFixed(1)}
                    textAnchor="middle"
                    fontSize={(7.6 * logoScale).toFixed(1)}
                    fontWeight="800"
                    letterSpacing="0.8"
                    fill={threadShadow}
                    style={{ fontFamily: 'system-ui, sans-serif' }}
                  >
                    {cleanText.toUpperCase()}
                  </text>
                  <text
                    x="0"
                    y={(2.2 * logoScale).toFixed(1)}
                    textAnchor="middle"
                    fontSize={(7.6 * logoScale).toFixed(1)}
                    fontWeight="800"
                    letterSpacing="0.8"
                    fill={threadFill}
                    style={{ fontFamily: 'system-ui, sans-serif' }}
                  >
                    {cleanText.toUpperCase()}
                  </text>
                  {/* Embroidered thread underline accent */}
                  <line
                    x1={(-textHalfW * 0.72).toFixed(1)}
                    y1={(5.2 * logoScale).toFixed(1)}
                    x2={(textHalfW * 0.72).toFixed(1)}
                    y2={(5.2 * logoScale).toFixed(1)}
                    stroke={threadAccent}
                    strokeWidth={(1.15 * logoScale).toFixed(2)}
                    strokeLinecap="round"
                    strokeDasharray="2.4 1.0"
                    opacity="0.85"
                  />
                </g>
              )}
            </g>
          );
        })()}
      </g>

      {/* 4. Full-Body Grounded Legs, Waistband/Belt & Feet for tucked & layered-open outfits */}
      {showTuckedBelt && (
        <g>
          {/* Subtle tucked-waist shadow above waistband */}
          <path
            d={`M${n(lowerWaL - 2)},${n(beltTopY - 1.5)} Q ${n(cxWaist)},${n(beltTopY + 5)}, ${n(lowerWaR + 2)},${n(beltTopY - 1.5)}`}
            stroke="rgba(0,0,0,0.24)"
            strokeWidth="3.6"
            fill="none"
          />
          {showLegs && (
            <LowerBodyLegs
              {...lowerBodyCommonProps}
              clipAboveDressHem={false}
              layer="legs"
            />
          )}
        </g>
      )}

      {/* 5. Outfit-Specific Architectural Details (lapels, collars, buttons, tie, open blazer/jacket/cardigan panels) */}
      {renderGarmentDetails()}

      {/* Soft cast shadow under layered open blazer/jacket/cardigan lower hem onto hips/thighs */}
      {isLayeredOpen && (
        <path
          d={`M${n(lowerHiL - 2)},541.5 L ${n(lowerHiR + 2)},541.5`}
          stroke="rgba(0,0,0,0.28)"
          strokeWidth="3.5"
          fill="none"
        />
      )}

      {/* 5B. Stable Foreground Shoulders & Arms (consistently IN FRONT of recessed scapula & outer hips — zero popping!) */}
      {!leftArmBehind && renderUpperArmAndRest('left', leftArm, leftForearmFront ? 'upper-only' : 'all')}
      {!rightArmBehind && renderUpperArmAndRest('right', rightArm, rightForearmFront ? 'upper-only' : 'all')}
      {renderAnteriorShoulderCap('left', leftArm)}
      {renderAnteriorShoulderCap('right', rightArm)}
      {/* 5C. Off-Shoulder Wrap Band cleanly seated OVER the bare-shoulder / upper-sleeve junction */}
      {renderOffShoulderBand()}

      {/* 6. Neck Accessory */}
      {renderAccessory()}

      {/* 7. Foreground Pose Forearms (hands on waist, clasped & crossed ALWAYS stay crisply in front of torso/clothes!) */}
      {leftForearmFront && renderUpperArmAndRest('left', leftArm, 'forearm-only')}
      {rightForearmFront && renderUpperArmAndRest('right', rightArm, 'forearm-only')}

      {/* Subtle directional key-light rim accent along sculptural torso & hip curve */}
      <g pointerEvents="none" opacity={(0.14 + effLightIntensity * 0.14).toFixed(3)}>
        <path
          d={
            worldLight.x < 0
              ? `M${n(buL + 2)},${n(m.bustApexY + 4)} C ${n(ubL + 2)},${n(m.underBustY + 12)}, ${n(waL + 2)},${n(m.waistY)}, ${n(lowerHiL + 3)},${n(hipPeakY)}`
              : `M${n(buR - 2)},${n(m.bustApexY + 4)} C ${n(ubR - 2)},${n(m.underBustY + 12)}, ${n(waR - 2)},${n(m.waistY)}, ${n(lowerHiR - 3)},${n(hipPeakY)}`
          }
          stroke="#FFF9F0"
          strokeWidth="1.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </g>
  );
};

export default React.memo(TorsoClothing);
