import React, { useState } from 'react';
import { AvatarModality, LandingPropKind } from '../types';
import { SingleHandState } from './HandGestures';

interface AvatarInteractivePropProps {
  uid: string;
  modality?: AvatarModality;
  landingProp?: LandingPropKind;
  landingPropActionSeq?: number;
  landingPropLabel?: string;
  isSpeaking: boolean;
  breathY: number;
  handX: number;
  handY: number;
  handActive: boolean;
  rightHand?: SingleHandState;
  isMale?: boolean;
  businessName?: string;
  skinColor?: string;
}

/**
 * Projects a local point (lx, ly) inside HandGestures' SingleHandSvg (side='right')
 * into exact world SVG coordinates so props lock pixel-perfectly onto the avatar's real fingers/palm.
 */
function transformRightHandLocalToWorld(
  hand: SingleHandState,
  isMale: boolean,
  lx: number,
  ly: number
): { x: number; y: number } {
  const sx = hand.scale * (isMale ? 1.19 : 0.94);
  const sy = hand.scale * (isMale ? 1.17 : 0.96);
  const wRad = (hand.wristWave * Math.PI) / 180;
  const cosW = Math.cos(wRad);
  const sinW = Math.sin(wRad);
  const wx = lx * cosW - ly * sinW;
  const wy = lx * sinW + ly * cosW;
  const scx = wx * sx;
  const scy = wy * sy;
  const rRad = (hand.rotate * Math.PI) / 180;
  const cosR = Math.cos(rRad);
  const sinR = Math.sin(rRad);
  return {
    x: hand.x + scx * cosR - scy * sinR,
    y: hand.y + scx * sinR + scy * cosR,
  };
}


/**
 * High-impact 3D-perspective animated SVG showcase props physically anchored to the avatar's REAL right hand:
 * - food-pizza: Giant wood-fired artisanal pizza spinning directly on the avatar's real raised index fingertip
 * - food-burger: Close-up extra-juicy rotating double smash burger cradled directly in the avatar's real right palm
 * - food-sweets: Luxury velvet gift box resting on the avatar's real open right palm, smoothly swinging open its hinged lid to reveal 9 gourmet bonbons
 * - property-maintenance: Renovation kit (animated paint roller, wrench & floorplan blueprint)
 * - tech-training: Technical diagnostic tablet/clipboard with active checklist
 */
const AvatarInteractiveProp: React.FC<AvatarInteractivePropProps> = ({
  uid,
  modality = 'general',
  landingProp = 'none',
  landingPropActionSeq = 0,
  landingPropLabel,
  isSpeaking,
  breathY,
  handX,
  handY,
  handActive,
  rightHand,
  isMale = false,
  businessName,
  skinColor = '#E6B28A',
}) => {
  const [pulseCount, setPulseCount] = useState(0);

  const hasLandingProp = Boolean(landingProp && landingProp !== 'none' && landingProp !== 'diamond-ring-hand');
  if (!hasLandingProp && (!modality || modality === 'general' || modality === 'sports-trainer')) {
    return null;
  }

  const isFoodProp =
    !hasLandingProp &&
    (modality === 'food-pizza' || modality === 'food-burger' || modality === 'food-sweets');

  const isBoosted = (pulseCount + landingPropActionSeq) % 2 === 1;
  const hasRealRightHand = Boolean(rightHand && rightHand.opacity > 0.15);

  // Compute pixel-locked world anchor directly on the avatar's REAL right finger/palm
  let anchorX = handActive ? Math.max(212, Math.min(250, handX + 8)) : 230;
  let anchorY = handActive ? Math.max(352, Math.min(444, handY - 12)) : 408;
  let followTiltDeg = isSpeaking ? Math.sin(Date.now() * 0.0085) * 2.4 : 0;

  if (hasLandingProp) {
    if (hasRealRightHand && rightHand) {
      // Lock the object directly onto Sofia's real palm / cradled fingers so it moves 1:1 with her hand & arm
      const localAnchorY =
        landingProp === 'jewelry-box' || landingProp === 'material-swatch' || landingProp === 'botanical-jar'
          ? -30.0
          : landingProp === 'arch-blueprint'
            ? -26.0
            : landingProp === 'jewelry-necklace'
              ? -24.0
              : -28.0;
      const localAnchorX =
        landingProp === 'jewelry-box' || landingProp === 'botanical-jar'
          ? -2.0
          : landingProp === 'smartphone'
            ? -1.5
            : -1.0;
      const palm = transformRightHandLocalToWorld(rightHand, isMale, localAnchorX, localAnchorY);
      anchorX = palm.x;
      anchorY =
        palm.y -
        (landingProp === 'jewelry-box'
          ? 9.5
          : landingProp === 'serum-dropper' || landingProp === 'botanical-jar'
            ? 10.5
            : landingProp === 'jewelry-necklace'
              ? -4.0
              : 8.0);
      followTiltDeg =
        landingProp === 'jewelry-box' || landingProp === 'botanical-jar'
          ? (rightHand.rotate + 38) * 0.42 + rightHand.wristWave * 0.55
          : landingProp === 'jewelry-necklace'
            ? rightHand.wristWave * 0.42
            : (rightHand.rotate + 18) * 0.52 + rightHand.wristWave * 0.65;
    } else {
      anchorX = isMale ? 228 : 218;
      anchorY = isMale ? 386 : 376;
    }
  } else if (modality === 'food-pizza') {
    if (hasRealRightHand && rightHand) {
      // Exact tip of the avatar's real upright right index finger: local (-9.8, -56.0)
      const tip = transformRightHandLocalToWorld(rightHand, isMale, -9.8, -56.0);
      anchorX = tip.x;
      // Sit pizza underside flush onto the fingertip pad
      anchorY = tip.y - 4.5;
      followTiltDeg = rightHand.wristWave * 0.55 + (rightHand.rotate + 9) * 0.35;
    } else {
      anchorX = isMale ? 226 : 220;
      anchorY = isMale ? 344 : 346;
    }
  } else if (modality === 'food-burger') {
    if (hasRealRightHand && rightHand) {
      // Seat bottom bun + deli paper snugly inside the horizontal cupped palm cradle (rotate ≈ -90°)
      const cup = transformRightHandLocalToWorld(rightHand, isMale, 2.0, -24.0);
      anchorX = cup.x;
      anchorY = cup.y - 26.0;
      followTiltDeg = (rightHand.rotate + 90) * 0.48 + rightHand.wristWave * 0.45;
    } else {
      anchorX = isMale ? 216 : 210;
      anchorY = isMale ? 385 : 376;
    }
  } else if (modality === 'food-sweets') {
    if (hasRealRightHand && rightHand) {
      // Seat luxury velvet bonbon box squarely on the horizontal upward-cupped palm (rotate ≈ -92°)
      const cup = transformRightHandLocalToWorld(rightHand, isMale, 3.0, -24.0);
      anchorX = cup.x - 4.0;
      anchorY = cup.y - 31.0;
      followTiltDeg = (rightHand.rotate + 92) * 0.35 + rightHand.wristWave * 0.35;
    } else {
      anchorX = isMale ? 210 : 204;
      anchorY = isMale ? 388 : 379;
    }
  }

  // Dynamic scale tied gently to the real hand's close-up reach (especially for the burger offering closer!)
  const handScaleBoost =
    hasRealRightHand && rightHand && modality === 'food-burger' && !hasLandingProp
      ? Math.max(0.95, Math.min(1.14, rightHand.scale / (isMale ? 1.14 : 1.22)))
      : 1;

  const baseScale = hasLandingProp
    ? landingProp === 'jewelry-box'
      ? 1.12
      : landingProp === 'serum-dropper'
        ? 1.14
        : landingProp === 'ev-keyfob'
          ? 1.08
          : 1.06
    : modality === 'food-pizza'
      ? 1.48
      : modality === 'food-burger'
        ? 1.32 * handScaleBoost
        : modality === 'food-sweets'
          ? 1.24
          : 1.06;

  const interactiveLift = isBoosted ? (hasLandingProp ? -4.5 : -6.5) : 0;
  const interactiveTilt = isBoosted ? (hasLandingProp ? -4.2 : -3.0) : 0;
  const interactiveScale = baseScale * (isBoosted ? 1.06 : 1);

  const nonFoodBobY =
    isFoodProp || hasLandingProp
      ? 0
      : breathY * 1.3 + (isSpeaking ? Math.sin(Date.now() * 0.011) * 2.2 : 0);
  const transform = `translate(${anchorX.toFixed(2)} ${(anchorY + nonFoodBobY + interactiveLift).toFixed(2)}) rotate(${(followTiltDeg + interactiveTilt).toFixed(2)}) scale(${interactiveScale.toFixed(3)})`;

  const handlePropTap = () => {
    setPulseCount((c) => c + 1);
  };

  const pizzaSpinDur = isBoosted ? '1.35s' : isSpeaking ? '2.05s' : '2.8s';
  const burgerSpinDur = isBoosted ? '2.4s' : isSpeaking ? '3.3s' : '4.3s';

  return (
    <g>
      <g
        transform={transform}
        onClick={handlePropTap}
        className="cursor-pointer"
        role="button"
        aria-label={`Elemento interativo: ${modality}`}
      >
        <defs>
          {/* Pizza gradients */}
          <radialGradient id={`${uid}-pizzaDough`} cx="42%" cy="38%" r="64%">
            <stop offset="0%" stopColor="#FCE0A6" />
            <stop offset="68%" stopColor="#DDA04B" />
            <stop offset="92%" stopColor="#B86B22" />
            <stop offset="100%" stopColor="#854010" />
          </radialGradient>
          <radialGradient id={`${uid}-pizzaSauce`} cx="45%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="72%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1B" />
          </radialGradient>
          <radialGradient id={`${uid}-pizzaCheese`} cx="40%" cy="36%" r="65%">
            <stop offset="0%" stopColor="#FEFCE8" />
            <stop offset="38%" stopColor="#FDE047" />
            <stop offset="78%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </radialGradient>
          <linearGradient id={`${uid}-pizzaUnderside`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C4782B" />
            <stop offset="60%" stopColor="#924A14" />
            <stop offset="100%" stopColor="#5C2B09" />
          </linearGradient>
          <linearGradient id={`${uid}-pizzaSpinArc`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FEF08A" stopOpacity="0" />
            <stop offset="50%" stopColor="#FEF08A" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </linearGradient>

          {/* Juicy Burger gradients */}
          <radialGradient id={`${uid}-burgerBun3d`} cx="32%" cy="22%" r="76%">
            <stop offset="0%" stopColor="#FFF0C2" />
            <stop offset="32%" stopColor="#F09F42" />
            <stop offset="74%" stopColor="#BA5D17" />
            <stop offset="100%" stopColor="#7C3409" />
          </radialGradient>
          <linearGradient id={`${uid}-burgerBottomBun`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E69B46" />
            <stop offset="58%" stopColor="#B85F19" />
            <stop offset="100%" stopColor="#7C370C" />
          </linearGradient>
          <linearGradient id={`${uid}-pattyJuicy`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7A3B21" />
            <stop offset="42%" stopColor="#4F2312" />
            <stop offset="100%" stopColor="#2A1007" />
          </linearGradient>
          <linearGradient id={`${uid}-cheddarMelt`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="36%" stopColor="#FACC15" />
            <stop offset="80%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`${uid}-baconGrad`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#991B1B" />
            <stop offset="28%" stopColor="#DC2626" />
            <stop offset="52%" stopColor="#FDE2E2" />
            <stop offset="76%" stopColor="#B91C1C" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
          <linearGradient id={`${uid}-sauceDrip`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="55%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id={`${uid}-deliPaper`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>

          {/* Clip paths for seamless 360° rotating burger layers */}
          <clipPath id={`${uid}-bunTopClip`}>
            <path d="M -29,-11 C -29,-37 29,-37 29,-11 C 29,-5.2 -29,-5.2 -29,-11 Z" />
          </clipPath>
          <clipPath id={`${uid}-burgerMidClip`}>
            <rect x="-33" y="-12" width="66" height="32" rx="8" />
          </clipPath>

          {/* Luxury Bonbon Box gradients */}
          <linearGradient id={`${uid}-chocLidOuter`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#BE185D" />
            <stop offset="52%" stopColor="#9D174D" />
            <stop offset="100%" stopColor="#6B0F34" />
          </linearGradient>
          <linearGradient id={`${uid}-chocLidInner`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF7F9" />
            <stop offset="55%" stopColor="#FCE7F3" />
            <stop offset="100%" stopColor="#F5C2D7" />
          </linearGradient>
          <linearGradient id={`${uid}-chocBoxFront`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BE185D" />
            <stop offset="100%" stopColor="#6B0F34" />
          </linearGradient>
          <linearGradient id={`${uid}-chocBoxSide`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7A113C" />
            <stop offset="100%" stopColor="#42061E" />
          </linearGradient>
          <linearGradient id={`${uid}-goldRibbon`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF9C3" />
            <stop offset="48%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#A16207" />
          </linearGradient>
          <radialGradient id={`${uid}-truffleBelga`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#9A5330" />
            <stop offset="52%" stopColor="#4A2111" />
            <stop offset="100%" stopColor="#1C0B05" />
          </radialGradient>
          <radialGradient id={`${uid}-trufflePistache`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#ECFCCB" />
            <stop offset="55%" stopColor="#65A30D" />
            <stop offset="100%" stopColor="#365314" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleNinho`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="58%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleMorango`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FCE7F3" />
            <stop offset="55%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#9D174D" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleOuro`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="52%" stopColor="#451A03" />
            <stop offset="100%" stopColor="#1C0A00" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleChurros`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FED7AA" />
            <stop offset="55%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#7C2D12" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleRubi`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="55%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#881337" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleBranco`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#FFFDF5" />
            <stop offset="60%" stopColor="#F5E6C8" />
            <stop offset="100%" stopColor="#B49A74" />
          </radialGradient>
          <radialGradient id={`${uid}-truffleAvela`} cx="35%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#C87E45" />
            <stop offset="55%" stopColor="#713F12" />
            <stop offset="100%" stopColor="#3B1E08" />
          </radialGradient>

          <linearGradient id={`${uid}-rollerBlue`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>

          {/* Soft vertical fade gradients for organic curling food steam (zero blur filter for 60fps) */}
          <linearGradient id={`${uid}-steamGrad`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="72%" stopColor="#FFF7ED" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${uid}-aromaGrad`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.05" />
            <stop offset="35%" stopColor="#FDE68A" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#FFFBEB" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Subtle warm showcase halo behind prop (zero blur filter for 60fps) */}
        <ellipse
          cx="0"
          cy={modality === 'food-pizza' && !hasLandingProp ? '-6' : '-4'}
          rx={hasLandingProp ? '32' : isFoodProp ? '48' : '46'}
          ry={hasLandingProp ? '22' : isFoodProp ? '32' : '34'}
          fill={
            hasLandingProp
              ? landingProp === 'jewelry-box' || landingProp === 'jewelry-necklace'
                ? 'rgba(217, 183, 122, 0.22)'
                : landingProp === 'ev-keyfob'
                  ? 'rgba(190, 242, 100, 0.18)'
                  : landingProp === 'serum-dropper' || landingProp === 'botanical-jar'
                    ? 'rgba(52, 211, 153, 0.18)'
                    : landingProp === 'material-swatch'
                      ? 'rgba(225, 68, 36, 0.16)'
                      : 'rgba(214, 196, 170, 0.18)'
              : modality === 'food-pizza'
                ? 'rgba(251, 191, 36, 0.18)'
                : modality === 'food-burger'
                  ? 'rgba(249, 115, 22, 0.20)'
                  : modality === 'food-sweets'
                    ? 'rgba(244, 114, 182, 0.18)'
                    : modality === 'property-maintenance'
                      ? 'rgba(56, 189, 248, 0.15)'
                      : 'rgba(34, 211, 238, 0.15)'
          }
        />

        {/* ========================================================================
            LANDING PAGE INTERACTIVE OBJECTS (held & manipulated live by Sofia's hand)
            ======================================================================== */}
        {hasLandingProp && landingProp === 'jewelry-box' && (
          <g transform="translate(0 -2)">
            {/* Contact shadow on Sofia's palm */}
            <ellipse cx="0" cy="17" rx="22" ry="6.2" fill="rgba(12, 8, 6, 0.38)" />
            {/* Hinged dark-obsidian velvet lid (gently breathes open/presents) */}
            <g transform="translate(0 -6)">
              <path
                d="M -20,-4 L 18,-8 L 22,-24 C 22,-27 19,-29 15,-29 L -16,-25 C -20,-24.5 -22,-22 -22,-18 Z"
                fill="#18151D"
                stroke="#D9B77A"
                strokeWidth="1.05"
                strokeLinejoin="round"
              />
              {/* Champagne satin inner lid */}
              <path
                d="M -17,-6 L 15,-9.5 L 18.5,-22 L -14,-19 Z"
                fill="#292330"
                stroke="#D9B77A"
                strokeWidth="0.55"
                opacity="0.92"
              />
              {/* Fine Maison monogram hairline */}
              <line x1="-6" y1="-15" x2="6" y2="-16.2" stroke="#D9B77A" strokeWidth="0.9" opacity="0.7" />
            </g>
            {/* Velvet ring box base */}
            <path
              d="M -22,-3 L 20,-7 L 24,8 L -18,12 Z"
              fill="#221D28"
              stroke="#D9B77A"
              strokeWidth="1.0"
              strokeLinejoin="round"
            />
            <path
              d="M -18,12 L 24,8 L 23,18 L -17,22 Z"
              fill="#141118"
              stroke="#9E7E48"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
            {/* Gold magnetic clasp */}
            <rect x="0" y="12.5" width="7" height="3.2" rx="1" transform="skewY(-6)" fill="#E7CA94" />
            {/* Velvet cushion slot */}
            <path d="M -11,3.5 L 12,1.2" stroke="#0A080D" strokeWidth="2.4" strokeLinecap="round" />
            {/* 18k Champagne Gold Ring Band + Emerald-Cut Diamond Solitaire */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,0; 0,-1.8; 0,0"
                dur="2.8s"
                repeatCount="indefinite"
              />
              <ellipse cx="1" cy="-2" rx="7.5" ry="7.8" fill="none" stroke="#E7CA94" strokeWidth="2.4" />
              <ellipse cx="1" cy="-2" rx="7.5" ry="7.8" fill="none" stroke="#FFF4D6" strokeWidth="0.8" opacity="0.7" />
              {/* Emerald-cut diamond crown */}
              <polygon
                points="-3.8,-13.5 5.8,-14.2 8.2,-9.5 4.8,-5.8 -2.8,-5.2 -6.0,-9.0"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.75"
              />
              <polygon
                points="-1.8,-12.0 4.0,-12.5 5.4,-9.6 3.2,-7.2 -1.2,-6.8 -3.2,-9.2"
                fill="#E0F2FE"
                opacity="0.9"
              />
              {/* Animated diamond star glint */}
              <g fill="#FEFCE8">
                <path d="M 5.5,-16.5 L 6.3,-19.8 L 7.1,-16.5 L 10.4,-15.7 L 7.1,-14.9 L 6.3,-11.6 L 5.5,-14.9 L 2.2,-15.7 Z">
                  <animate attributeName="opacity" values="0.2;1;0.2" dur="1.6s" repeatCount="indefinite" />
                </path>
              </g>
            </g>
          </g>
        )}

        {hasLandingProp && landingProp === 'arch-blueprint' && (
          <g transform="translate(0 -4)">
            <ellipse cx="0" cy="21" rx="18" ry="5.5" fill="rgba(22, 16, 12, 0.28)" />
            {/* Rolled cream travertine architectural folio */}
            <g transform="rotate(-12)">
              <rect x="-15" y="-26" width="30" height="44" rx="2.5" fill="#F5F0E6" stroke="#9A5B2F" strokeWidth="1.2" />
              {/* Subtle blueprint architectural grid & pavilion floorplan */}
              <rect x="-11" y="-21" width="22" height="16" fill="none" stroke="#9A5B2F" strokeWidth="0.75" opacity="0.78" />
              <line x1="-11" y1="-13" x2="11" y2="-13" stroke="#9A5B2F" strokeWidth="0.65" opacity="0.65" />
              <line x1="0" y1="-21" x2="0" y2="-5" stroke="#9A5B2F" strokeWidth="0.65" opacity="0.65" />
              <path d="M -9,1 L 9,1 M -9,5.5 L 6,5.5 M -9,10 L 10,10" stroke="#78716C" strokeWidth="0.9" strokeLinecap="round" />
              {/* Rolled brass drafting cylinder beside folio */}
              <rect x="11" y="-29" width="7.5" height="48" rx="3.5" fill="#B58958" stroke="#6E4A24" strokeWidth="0.9" />
              <line x1="13.5" y1="-26" x2="13.5" y2="16" stroke="#F6E2C4" strokeWidth="1.2" opacity="0.55" />
            </g>
          </g>
        )}

        {hasLandingProp && landingProp === 'ev-keyfob' && (
          <g transform="translate(0 -4)">
            <ellipse cx="0" cy="20" rx="14" ry="4.8" fill="rgba(8, 10, 12, 0.36)" />
            {/* Sculpted aerodynamic matte-obsidian GT-01 key fob */}
            <path
              d="M -11,-24 C -11,-30 11,-30 11,-24 L 13,10 C 13,18 6,22 0,22 C -6,22 -13,18 -13,10 Z"
              fill="#14171E"
              stroke="#52525B"
              strokeWidth="1.2"
            />
            {/* Brushed titanium chamfer highlight */}
            <path
              d="M -8,-22 L -9.5,9 C -9.5,14 -4,17.5 0,17.5"
              fill="none"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            {/* Glowing lime-volt 800V telemetry arc */}
            <path d="M -6,-12 A 7,7 0 0,1 6,-12" fill="none" stroke="#BEF264" strokeWidth="2.0" strokeLinecap="round">
              <animate attributeName="opacity" values="0.45;1;0.45" dur="1.8s" repeatCount="indefinite" />
            </path>
            <circle cx="0" cy="-3" r="4.8" fill="#0B0C0E" stroke="#BEF264" strokeWidth="1.0" />
            <circle cx="0" cy="-3" r="1.8" fill="#BEF264" />
            <line x1="-5" y1="7" x2="5" y2="7" stroke="#A1A1AA" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="-3.5" y1="11.5" x2="3.5" y2="11.5" stroke="#71717A" strokeWidth="1.0" strokeLinecap="round" />
          </g>
        )}

        {hasLandingProp && landingProp === 'material-swatch' && (
          <g transform="translate(0 -2)">
            <ellipse cx="0" cy="18" rx="22" ry="5.5" fill="rgba(10, 10, 14, 0.34)" />
            {/* Swatch 1: Warm European Oak */}
            <g transform="rotate(-24 0 10)">
              <rect x="-11" y="-24" width="22" height="36" rx="2.5" fill="#A67C52" stroke="#6B4C2F" strokeWidth="0.95" />
              <line x1="-6" y1="-20" x2="-6" y2="7" stroke="#7E5938" strokeWidth="0.7" opacity="0.6" />
              <line x1="2" y1="-20" x2="2" y2="7" stroke="#C59D73" strokeWidth="0.7" opacity="0.55" />
            </g>
            {/* Swatch 2: Raw Basalt Stone */}
            <g transform="rotate(-4 0 10)">
              <rect x="-11" y="-26" width="22" height="38" rx="2.5" fill="#2A2B30" stroke="#52525B" strokeWidth="0.95" />
              <circle cx="-3" cy="-14" r="1.2" fill="#52525B" opacity="0.6" />
              <circle cx="4" cy="-6" r="1.0" fill="#71717A" opacity="0.5" />
            </g>
            {/* Swatch 3: Brushed Aluminum */}
            <g transform="rotate(18 0 10)">
              <rect x="-11" y="-25" width="22" height="37" rx="2.5" fill="#D4D4D8" stroke="#71717A" strokeWidth="0.95" />
              <line x1="-8" y1="-18" x2="8" y2="-18" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.65" />
              <line x1="-8" y1="-10" x2="8" y2="-10" stroke="#A1A1AA" strokeWidth="0.7" opacity="0.5" />
              <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#FFFFFF" strokeWidth="0.8" opacity="0.55" />
            </g>
            {/* Vermilion-accent brass binding rivet */}
            <circle cx="0" cy="9" r="3.6" fill="#E14424" stroke="#F4F4F5" strokeWidth="1.0" />
          </g>
        )}

        {hasLandingProp && landingProp === 'serum-dropper' && (
          <g transform="translate(0 -4)">
            <ellipse cx="0" cy="21" rx="14" ry="4.8" fill="rgba(18, 32, 24, 0.30)" />
            {/* Frosted emerald botanical apothecary bottle */}
            <rect x="-12" y="-8" width="24" height="27" rx="5.5" fill="#1F4E3D" stroke="#0F2D22" strokeWidth="1.15" />
            {/* Botanical cream label */}
            <rect x="-9.5" y="-1.5" width="19" height="14.5" rx="1.5" fill="#FAF8F2" stroke="#D6CFC2" strokeWidth="0.65" />
            <line x1="-5.5" y1="3.5" x2="5.5" y2="3.5" stroke="#1F4E3D" strokeWidth="1.2" strokeLinecap="round" />
            <line x1="-4" y1="7.5" x2="4" y2="7.5" stroke="#8A8172" strokeWidth="0.85" strokeLinecap="round" />
            {/* Glass specular highlight */}
            <path d="M -8.5,-5 L -8.5,14" stroke="rgba(255,255,255,0.42)" strokeWidth="1.8" strokeLinecap="round" />
            {/* Brushed gold collar + white pipette bulb */}
            <rect x="-6.5" y="-14" width="13" height="6.2" rx="1.2" fill="#D9B77A" stroke="#8C6B32" strokeWidth="0.85" />
            <path d="M -4.2,-14 L -3.6,-24 C -3.6,-27.5 3.6,-27.5 3.6,-24 L 4.2,-14 Z" fill="#F5F3EE" stroke="#A8A29E" strokeWidth="0.85" />
            {/* Luminous botanical essence droplet shimmer */}
            <circle cx="8.5" cy="-18" r="2.2" fill="#FDE68A" opacity="0.85">
              <animate attributeName="opacity" values="0.25;0.95;0.25" dur="2.1s" repeatCount="indefinite" />
            </circle>
          </g>
        )}

        {hasLandingProp && landingProp === 'smartphone' && (
          <g transform="translate(0 -4)">
            <ellipse cx="0" cy="22" rx="15" ry="4.8" fill="rgba(8, 10, 16, 0.34)" />
            {/* Titanium sleek bezel-less smartphone */}
            <rect x="-13" y="-26" width="26" height="46" rx="4.5" fill="#18181B" stroke="#A1A1AA" strokeWidth="1.35" />
            <rect x="-10.8" y="-23.2" width="21.6" height="40.4" rx="2.6" fill="#0F172A" />
            {/* Subtle interactive dashboard UI inside screen */}
            <rect x="-8" y="-19" width="16" height="10" rx="1.6" fill="#1E293B" stroke="#38BDF8" strokeWidth="0.65" />
            <line x1="-5.5" y1="-15" x2="4" y2="-15" stroke="#E0F2FE" strokeWidth="1.1" strokeLinecap="round" />
            <line x1="-5.5" y1="-12" x2="1.5" y2="-12" stroke="#38BDF8" strokeWidth="0.9" strokeLinecap="round" />
            {/* Animated live voice bars on phone screen */}
            <g fill="#38BDF8">
              <rect x="-6.5" y="-3" width="2.4" height="8" rx="1">
                <animate attributeName="height" values="4;10;4" dur="1.1s" repeatCount="indefinite" />
              </rect>
              <rect x="-2.2" y="-5" width="2.4" height="12" rx="1">
                <animate attributeName="height" values="10;5;12;10" dur="1.3s" repeatCount="indefinite" />
              </rect>
              <rect x="2.1" y="-2" width="2.4" height="7" rx="1">
                <animate attributeName="height" values="5;11;5" dur="0.95s" repeatCount="indefinite" />
              </rect>
              <rect x="6.0" y="-4" width="2.4" height="9" rx="1">
                <animate attributeName="height" values="8;4;9;8" dur="1.2s" repeatCount="indefinite" />
              </rect>
            </g>
            {/* Diagonal glass reflection */}
            <path d="M -9,-22 L 8,-22 L -9,-4 Z" fill="rgba(255,255,255,0.09)" />
          </g>
        )}

        {hasLandingProp && landingProp === 'jewelry-necklace' && (
          <g transform="translate(0 4)">
            {/* Graceful draped 18k champagne-gold chain suspended from Sofia's fingertips */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-3.5 0 -12; 3.5 0 -12; -3.5 0 -12"
                dur="3.4s"
                repeatCount="indefinite"
              />
              <path
                d="M -4,-13 C -12,2 -9,20 0,24 C 9,20 12,2 4,-13"
                fill="none"
                stroke="#D9B77A"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <path
                d="M -3.5,-13 C -10.5,2 -7.8,19 0,23 C 7.8,19 10.5,2 3.5,-13"
                fill="none"
                stroke="#FFF5D6"
                strokeWidth="0.55"
                opacity="0.72"
              />
              {/* 18k Gold teardrop bezel + luminous pear diamond pendant */}
              <path
                d="M 0,18.5 L 5.6,27.5 C 5.6,31.2 3.2,33.5 0,33.5 C -3.2,33.5 -5.6,31.2 -5.6,27.5 Z"
                fill="#1D1924"
                stroke="#E7CA94"
                strokeWidth="1.35"
              />
              <polygon
                points="0,20.5 3.7,27.2 0,31.8 -3.7,27.2"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="0.55"
              />
              <polygon points="0,22.2 2.0,27.0 0,29.8 -2.0,27.0" fill="#E0F2FE" opacity="0.92" />
              <path d="M 3.2,23 L 3.8,20.2 L 4.4,23 L 7.2,23.6 L 4.4,24.2 L 3.8,27 L 3.2,24.2 L 0.4,23.6 Z" fill="#FFFBEB">
                <animate attributeName="opacity" values="0.2;1;0.2" dur="1.7s" repeatCount="indefinite" />
              </path>
            </g>
          </g>
        )}

        {hasLandingProp && landingProp === 'house-key' && (
          <g transform="translate(0 -4)">
            <ellipse cx="0" cy="20" rx="16" ry="5.0" fill="rgba(26, 18, 12, 0.28)" />
            {/* Cognac leather architectural tag + sculpted brushed brass residence key */}
            <g transform="rotate(-14)">
              {/* Saddle-stitched cognac leather fob */}
              <rect x="-14" y="-6" width="15" height="24" rx="5.5" fill="#9A5B2F" stroke="#5E3316" strokeWidth="1.05" />
              <rect x="-11.5" y="-3.2" width="10" height="18.4" rx="3.8" fill="none" stroke="#E7CBA7" strokeWidth="0.6" strokeDasharray="2 1.6" opacity="0.85" />
              <circle cx="-6.5" cy="1.2" r="2.1" fill="#E7CA94" stroke="#6E4A24" strokeWidth="0.7" />
              {/* Brass keyring */}
              <circle cx="-1" cy="-6" r="5.2" fill="none" stroke="#D9B77A" strokeWidth="1.65" />
              {/* Architectural monogram brass key bow + precision blade */}
              <circle cx="8" cy="-16" r="7.4" fill="#D9B77A" stroke="#85622C" strokeWidth="1.05" />
              <circle cx="8" cy="-16" r="3.1" fill="#FAF7F0" stroke="#85622C" strokeWidth="0.75" />
              <path
                d="M 5.6,-9.2 L 10.4,-9.2 L 10.4,12.5 L 13.8,12.5 L 13.8,15.4 L 10.4,15.4 L 10.4,18.2 L 12.8,18.2 L 12.8,20.8 L 5.6,20.8 Z"
                fill="#E7CA94"
                stroke="#85622C"
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
              <line x1="7.8" y1="-7.5" x2="7.8" y2="18.5" stroke="#FFF8E1" strokeWidth="0.95" opacity="0.68" />
            </g>
          </g>
        )}

        {hasLandingProp && landingProp === 'botanical-jar' && (
          <g transform="translate(0 -2)">
            <ellipse cx="0" cy="18" rx="20" ry="5.5" fill="rgba(18, 32, 24, 0.28)" />
            {/* Heavy frosted cream glass apothecary jar */}
            <rect x="-18" y="-8" width="36" height="25" rx="6.5" fill="#F4F1E8" stroke="#B7AEA0" strokeWidth="1.15" />
            {/* Frosted emerald inner tint + studio specular */}
            <rect x="-15.5" y="-5" width="31" height="19" rx="4.5" fill="#EAE6DA" opacity="0.78" />
            <path d="M -13,-4 L -13,12" stroke="rgba(255,255,255,0.72)" strokeWidth="2.4" strokeLinecap="round" />
            {/* Botanical minimalist cream & sage label */}
            <rect x="-11.5" y="-1.5" width="23" height="12.5" rx="1.5" fill="#FAF8F2" stroke="#D2C9B8" strokeWidth="0.65" />
            <line x1="-6.5" y1="3.2" x2="6.5" y2="3.2" stroke="#1F4E3D" strokeWidth="1.25" strokeLinecap="round" />
            <line x1="-4.2" y1="7.0" x2="4.2" y2="7.0" stroke="#7A766B" strokeWidth="0.85" strokeLinecap="round" />
            {/* Brushed deep-emerald ceramic screw lid + gold hairline */}
            <rect x="-19" y="-16.5" width="38" height="9.2" rx="3.2" fill="#1F4E3D" stroke="#0F2D22" strokeWidth="1.05" />
            <line x1="-18" y1="-7.4" x2="18" y2="-7.4" stroke="#D9B77A" strokeWidth="1.25" />
            <path d="M -13,-13.5 L 6,-13.5" stroke="rgba(255,255,255,0.28)" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        )}

        {/* ========================================================================
            1. PIZZARIA: Oversized Wood-Fired Pizza Spinning Directly on the Avatar's Real Raised Index Finger!
            ======================================================================== */}
        {!hasLandingProp && modality === 'food-pizza' && (
          <g transform="translate(0 -4)">
            {/* Subtle gyroscopic wobble complementing the avatar's real wrist twirl */}
            <g>
              <animateTransform
                attributeName="transform"
                type="rotate"
                values="-4.5; 4.2; -3.2; 4.5; -4.5"
                dur="2.2s"
                repeatCount="indefinite"
              />

              {/* Circular spin-motion speed arcs around the spinning pizza */}
              <g pointerEvents="none">
                <path
                  d="M -45,0 A 47,25 0 0,1 -28,-22"
                  stroke={`url(#${uid}-pizzaSpinArc)`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                >
                  <animate attributeName="opacity" values="0.2;0.95;0.2" dur="1.1s" repeatCount="indefinite" />
                </path>
                <path
                  d="M 29,-21 A 47,25 0 0,1 46,1"
                  stroke={`url(#${uid}-pizzaSpinArc)`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  fill="none"
                >
                  <animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.1s" repeatCount="indefinite" />
                </path>
                <path
                  d="M 35,14 A 46,24 0 0,1 -24,18"
                  stroke={`url(#${uid}-pizzaSpinArc)`}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  fill="none"
                >
                  <animate attributeName="opacity" values="0.35;0.85;0.35" dur="1.4s" repeatCount="indefinite" />
                </path>
              </g>

              {/* Soft contact shadow right on top of the avatar's real index fingertip */}
              <ellipse cx="0" cy="8.2" rx="14" ry="5.5" fill="rgba(22, 10, 4, 0.36)" />

              {/* Stationary 3D thick baked crust underside rim resting on the fingertip */}
              <ellipse cx="0" cy="3.6" rx="40.5" ry="21.2" fill={`url(#${uid}-pizzaUnderside)`} stroke="#5C2B09" strokeWidth="1.1" />

              {/* True 3D-perspective foreshortened spinning pizza disc */}
              <g transform="scale(1 0.53)">
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="rotate"
                    from="0 0 0"
                    to="360 0 0"
                    dur={pizzaSpinDur}
                    repeatCount="indefinite"
                  />

                  {/* Puffy golden Neapolitan cornicione crust */}
                  <circle cx="0" cy="0" r="40.5" fill={`url(#${uid}-pizzaDough)`} stroke="#8B4513" strokeWidth="1.3" />
                  <circle cx="0" cy="0" r="35.8" fill="none" stroke="#FDE68A" strokeWidth="1.6" opacity="0.45" />

                  {/* Wood-fired leopard char blisters around the spinning rim */}
                  {[
                    { x: -37.2, y: -4, r: 2.8 },
                    { x: -24, y: -29.5, r: 3.1 },
                    { x: 11, y: -36.5, r: 2.7 },
                    { x: 35.5, y: -14, r: 3.2 },
                    { x: 32, y: 20, r: 2.9 },
                    { x: 2, y: 37.5, r: 3.0 },
                    { x: -28.5, y: 25, r: 2.8 },
                  ].map((b, i) => (
                    <circle key={`blister-${i}`} cx={b.x} cy={b.y} r={b.r} fill="#5C260B" opacity="0.62" />
                  ))}

                  {/* Rich San Marzano tomato sauce base */}
                  <circle cx="0" cy="0" r="33.4" fill={`url(#${uid}-pizzaSauce)`} />

                  {/* Bubbly melted golden mozzarella */}
                  <circle cx="0" cy="0" r="31.2" fill={`url(#${uid}-pizzaCheese)`} />

                  {/* Melted cheese golden caramelized bubbles */}
                  <circle cx="-11" cy="-14" r="5.5" fill="#FEF9C3" opacity="0.58" />
                  <circle cx="15" cy="-8" r="6.2" fill="#FEF9C3" opacity="0.52" />
                  <circle cx="-14" cy="14" r="5.8" fill="#FEF9C3" opacity="0.55" />
                  <circle cx="9" cy="17" r="5.2" fill="#FEF9C3" opacity="0.52" />
                  <circle cx="0" cy="0" r="4.2" fill="#FEF08A" opacity="0.65" />

                  {/* Crisp 8-slice radial cut lines rotating with the pizza */}
                  <g stroke="#B45309" strokeWidth="1.05" opacity="0.56">
                    <line x1="-31" y1="0" x2="31" y2="0" />
                    <line x1="0" y1="-31" x2="0" y2="31" />
                    <line x1="-22" y1="-22" x2="22" y2="22" />
                    <line x1="-22" y1="22" x2="22" y2="-22" />
                  </g>

                  {/* Generous crispy cupped calabresa / pepperoni slices with glistening oil highlights */}
                  {[
                    { x: -16, y: -15, r: 6.2 },
                    { x: 14, y: -16, r: 6.4 },
                    { x: 22, y: 4, r: 6.0 },
                    { x: 8, y: 20, r: 6.3 },
                    { x: -15, y: 17, r: 6.1 },
                    { x: -23, y: 2, r: 5.8 },
                    { x: -2, y: -4, r: 5.6 },
                  ].map((p, i) => (
                    <g key={`pep-${i}`}>
                      <circle cx={p.x} cy={p.y} r={p.r} fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.05" />
                      <circle cx={p.x - 1.5} cy={p.y - 1.5} r={p.r * 0.42} fill="#FCA5A5" opacity="0.56" />
                      <circle cx={p.x + 1.4} cy={p.y + 1.2} r={p.r * 0.18} fill="#FEF2F2" opacity="0.48" />
                    </g>
                  ))}

                  {/* Black olive rings & crisp purple onion slivers */}
                  {[
                    { x: 2, y: -23 },
                    { x: 21, y: -7 },
                    { x: -4, y: 13 },
                    { x: -18, y: -3 },
                  ].map((ol, i) => (
                    <circle key={`ol-${i}`} cx={ol.x} cy={ol.y} r="3.1" fill="none" stroke="#1E1B4B" strokeWidth="1.8" />
                  ))}
                  <path d="M -9,-22 Q -2,-26 4,-20" stroke="#9333EA" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.82" />
                  <path d="M 14,12 Q 20,14 22,7" stroke="#9333EA" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.82" />
                  <path d="M -21,10 Q -16,16 -10,12" stroke="#9333EA" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.82" />

                  {/* Fresh vibrant basil leaves */}
                  {[
                    { x: 0, y: -13, rot: -25 },
                    { x: 13, y: 6, rot: 40 },
                    { x: -11, y: 6, rot: 145 },
                    { x: 6, y: -2, rot: -65 },
                  ].map((leaf, i) => (
                    <g key={`basil-${i}`} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rot})`}>
                      <ellipse cx="0" cy="0" rx="5.2" ry="2.7" fill="#16A34A" stroke="#14532D" strokeWidth="0.6" />
                      <line x1="-3.8" y1="0" x2="3.8" y2="0" stroke="#86EFAC" strokeWidth="0.65" />
                    </g>
                  ))}

                  {/* Oregano flecks */}
                  <g fill="#14532D" opacity="0.65">
                    <circle cx="-7" cy="-9" r="0.9" />
                    <circle cx="9" cy="-12" r="0.9" />
                    <circle cx="15" cy="1" r="0.9" />
                    <circle cx="2" cy="10" r="0.9" />
                    <circle cx="-13" cy="9" r="0.9" />
                    <circle cx="-18" cy="-8" r="0.9" />
                  </g>
                </g>
              </g>

              {/* Stationary top studio light sheen across the spinning pizza */}
              <ellipse cx="-11" cy="-7" rx="18" ry="6.2" transform="rotate(-10 -11 -7)" fill="#FFFFFF" opacity="0.18" pointerEvents="none" />

              {/* Golden freshness sparkles popping around the spinning pizza */}
              <g fill="#FEF08A" pointerEvents="none">
                <path d="M -38,-22 L -36.5,-26 L -35,-22 L -31,-20.5 L -35,-19 L -36.5,-15 L -38,-19 L -42,-20.5 Z">
                  <animate attributeName="opacity" values="0.15;1;0.15" dur="1.5s" repeatCount="indefinite" />
                </path>
                <path d="M 38,-18 L 39.2,-21.5 L 40.4,-18 L 44,-16.8 L 40.4,-15.6 L 39.2,-12 L 38,-15.6 L 34.5,-16.8 Z">
                  <animate attributeName="opacity" values="0.95;0.15;0.95" dur="1.7s" repeatCount="indefinite" />
                </path>
              </g>
            </g>

            {/* Layered rising hot wood-fired oven steam ("fumacinha") */}
            <g pointerEvents="none" opacity={isSpeaking ? '0.98' : '0.88'}>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,2; -2.2,-11; 1.2,-26" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.84;0.58;0" keyTimes="0;0.24;0.72;1" dur="2.5s" repeatCount="indefinite" />
                <path d="M -16,-16 C -22,-24 -11,-32 -17,-41 C -22,-47 -13,-53 -16,-59" stroke={`url(#${uid}-steamGrad)`} strokeWidth="5.2" strokeLinecap="round" fill="none" opacity="0.34" />
                <path d="M -16,-16 C -22,-24 -11,-32 -17,-41 C -22,-47 -13,-53 -16,-59" stroke={`url(#${uid}-steamGrad)`} strokeWidth="2.1" strokeLinecap="round" fill="none" />
              </g>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,3; 2.4,-12; -1.5,-29" dur="2.9s" begin="-1.0s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.92;0.64;0" keyTimes="0;0.22;0.72;1" dur="2.9s" begin="-1.0s" repeatCount="indefinite" />
                <path d="M 1,-20 C 8,-29 -4,-37 4,-48 C 10,-55 1,-61 5,-68" stroke={`url(#${uid}-steamGrad)`} strokeWidth="6.0" strokeLinecap="round" fill="none" opacity="0.36" />
                <path d="M 1,-20 C 8,-29 -4,-37 4,-48 C 10,-55 1,-61 5,-68" stroke={`url(#${uid}-steamGrad)`} strokeWidth="2.3" strokeLinecap="round" fill="none" />
              </g>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,2; -1.8,-10; 2.0,-24" dur="2.3s" begin="-0.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.84;0.54;0" keyTimes="0;0.25;0.74;1" dur="2.3s" begin="-0.5s" repeatCount="indefinite" />
                <path d="M 19,-15 C 25,-23 14,-31 21,-40 C 26,-46 18,-51 21,-57" stroke={`url(#${uid}-steamGrad)`} strokeWidth="4.6" strokeLinecap="round" fill="none" opacity="0.32" />
                <path d="M 19,-15 C 25,-23 14,-31 21,-40 C 26,-46 18,-51 21,-57" stroke={`url(#${uid}-steamGrad)`} strokeWidth="1.9" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>
        )}

        {/* ========================================================================
            2. HAMBURGUERIA: Close-Up Ultra-Juicy Spinning Gourmet Burger Seated Directly in the Avatar's Real Palm!
            ======================================================================== */}
        {!hasLandingProp && modality === 'food-burger' && (
          <g transform="translate(0 -4)">
            {/* Contact shadow cast onto the avatar's real palm & waxed deli paper wrap */}
            <ellipse cx="0" cy="24" rx="26" ry="7.2" fill="rgba(22, 10, 4, 0.36)" />
            <path
              d="M -29,12 C -26,22 -12,28 2,28 C 16,28 26,22 29,11 L 23,19 C 14,25 -12,26 -24,18 Z"
              fill={`url(#${uid}-deliPaper)`}
              stroke="#D97706"
              strokeWidth="0.75"
              opacity="0.92"
            />

            {/* ULTRA-JUICY SPINNING DOUBLE SMASH BURGER */}
            <g transform="translate(0 1) scale(1.08)">
              {/* Bottom toasted golden brioche bun */}
              <path
                d="M -27,10.5 C -27,17.5 27,17.5 27,10.5 L 25,18.8 C 25,24.4 -25,24.4 -25,18.8 Z"
                fill={`url(#${uid}-burgerBottomBun)`}
                stroke="#7A380C"
                strokeWidth="1.05"
              />
              <ellipse cx="0" cy="10.5" rx="27" ry="5.8" fill="#EBA95D" />

              {/* Creamy burger sauce glaze oozing on lower bun */}
              <path
                d="M -24,11 Q -15,15.5 -6,12 Q 4,17 13,12 Q 20,15 24,11.5 L 22,14 Q 14,19 5,15 Q -5,19.5 -14,15 Q -20,17 -24,13 Z"
                fill={`url(#${uid}-sauceDrip)`}
              />

              {/* Bottom Thick Flame-Seared Smash Patty */}
              <path
                d="M -29.5,3 C -29.5,9.8 29.5,9.8 29.5,3 L 28.5,11.2 C 28.5,17.2 -28.5,17.2 -28.5,11.2 Z"
                fill={`url(#${uid}-pattyJuicy)`}
                stroke="#1F0B04"
                strokeWidth="1.0"
              />
              <ellipse cx="0" cy="3" rx="29.5" ry="6.4" fill="#6D341C" />

              {/* Upper Thick Flame-Seared Smash Patty */}
              <path
                d="M -28.5,-5.5 C -28.5,1.2 28.5,1.2 28.5,-5.5 L 27.5,2.4 C 27.5,8.4 -27.5,8.4 -27.5,2.4 Z"
                fill={`url(#${uid}-pattyJuicy)`}
                stroke="#220C05"
                strokeWidth="1.0"
              />
              <ellipse cx="0" cy="-5.5" rx="28.5" ry="6.0" fill="#7D3E23" />

              {/* SEAMLESSLY ROTATING MIDDLE LAYERS (grill marks, dripping cheddar waterfalls, crispy bacon, lettuce, tomato) */}
              <g clipPath={`url(#${uid}-burgerMidClip)`}>
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="0 0"
                    to="-64 0"
                    dur={burgerSpinDur}
                    repeatCount="indefinite"
                  />
                  {[0, 64].map((offsetX) => (
                    <g key={`mid-tile-${offsetX}`} transform={`translate(${offsetX} 0)`}>
                      <path
                        d="M -22,9 L -18,13.5 M -8,10.5 L -4,14.8 M 7,10 L 11,14.5 M 21,9 L 25,13.5 M 35,10 L 39,14"
                        stroke="#1A0904"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <path
                        d="M -16,9.8 Q -12,11 -8,9.8 M 12,9.5 Q 17,11.2 21,9.5 M -2,1.5 Q 4,3 9,1.5 M 24,1.2 Q 29,2.6 34,1.2"
                        stroke="#FCA5A5"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.38"
                      />
                      <path
                        d="M -32,2.5 L 32,2.5 L 27,13.8 L 17,6.8 L 6,19.2 L -6,7.8 L -18,16.5 L -27,7.5 L -32,12 Z"
                        fill={`url(#${uid}-cheddarMelt)`}
                        stroke="#B45309"
                        strokeWidth="0.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 4.5,9.5 L 6,17.2 M -16.8,9 L -18,14.8 M 24.5,6.8 L 26.5,12"
                        stroke="#FEFCE8"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        opacity="0.92"
                      />
                      <path
                        d="M -32,-6 Q -22,-11.5 -12,-5.2 Q -2,-10 9,-5.2 Q 20,-10.8 32,-6 Q 27,-0.2 16,-1.8 Q 5,2.2 -6,-1.6 Q -19,2.2 -32,-6 Z"
                        fill={`url(#${uid}-baconGrad)`}
                        stroke="#7F1D1D"
                        strokeWidth="0.8"
                      />
                      <path
                        d="M -27,-5.2 Q -16,-7.8 -5,-4.4 M 7,-4.6 Q 18,-7.8 28,-4.6"
                        stroke="#FECACA"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.82"
                      />
                      <path
                        d="M -32,-6 L 32,-6 L 26,5.2 L 15,-1.2 L 2,9.2 L -11,-0.8 L -23,5.8 L -32,-1 Z"
                        fill={`url(#${uid}-cheddarMelt)`}
                        stroke="#CA8A04"
                        strokeWidth="0.65"
                        strokeLinejoin="round"
                      />
                      <path d="M 1.2,1.2 L 2,7.6 M -21.8,0.5 L -23,4.5" stroke="#FEFCE8" strokeWidth="1.35" strokeLinecap="round" opacity="0.88" />
                      <ellipse cx="-17" cy="-8.2" rx="8.5" ry="2.6" fill="#15803D" stroke="#14532D" strokeWidth="0.6" />
                      <ellipse cx="14" cy="-8.0" rx="8.5" ry="2.6" fill="#16A34A" stroke="#14532D" strokeWidth="0.6" />
                      <path d="M -32,-9.8 L 32,-9.8 L 32,-5.6 L -32,-5.6 Z" fill="#DC2626" opacity="0.92" />
                      <ellipse cx="-8" cy="-7.6" rx="9" ry="1.9" fill="#FCA5A5" opacity="0.45" />
                      <ellipse cx="22" cy="-7.6" rx="8" ry="1.8" fill="#FCA5A5" opacity="0.42" />
                      <path
                        d="M -32,-10.2 Q -25,-16.8 -17,-10.2 Q -9,-17 0,-10.2 Q 9,-17 17,-10.2 Q 25,-16.8 32,-10.2 L 32,-6.5 Q 16,-4.2 0,-6 Q -16,-4.2 -32,-6.5 Z"
                        fill="#22C55E"
                        stroke="#15803D"
                        strokeWidth="0.85"
                      />
                      <path
                        d="M -24,-12 Q -17,-8.5 -10,-12 M 4,-12 Q 11,-8.5 18,-12"
                        stroke="#86EFAC"
                        strokeWidth="1.1"
                        strokeLinecap="round"
                        fill="none"
                        opacity="0.72"
                      />
                    </g>
                  ))}
                </g>
              </g>

              {/* Animated glistening juicy cheddar & savory sauce droplets */}
              <g pointerEvents="none">
                <ellipse cx="6.2" cy="18.5" rx="2.1" ry="2.9" fill="#FACC15" stroke="#D97706" strokeWidth="0.45">
                  <animateTransform attributeName="transform" type="translate" values="0,0; 0,3.2; 0,0" dur="2.1s" repeatCount="indefinite" />
                </ellipse>
                <ellipse cx="-14.5" cy="14.2" rx="1.6" ry="2.3" fill="#FB923C" opacity="0.92">
                  <animateTransform attributeName="transform" type="translate" values="0,0; 0,2.8; 0,0" dur="2.5s" begin="-0.9s" repeatCount="indefinite" />
                </ellipse>
                <circle cx="15.5" cy="11.5" r="1.4" fill="#FEF08A" opacity="0.88">
                  <animate attributeName="opacity" values="0.35;1;0.35" dur="1.7s" repeatCount="indefinite" />
                </circle>
              </g>

              {/* Tall Glossy 3D Brioche Dome Top Bun */}
              <path
                d="M -29,-10.8 C -29,-37 29,-37 29,-10.8 C 29,-4.6 -29,-4.6 -29,-10.8 Z"
                fill={`url(#${uid}-burgerBun3d)`}
                stroke="#8A420E"
                strokeWidth="1.2"
              />

              {/* Rotating Toasted Sesame Seeds gliding smoothly around the curved brioche dome */}
              <g clipPath={`url(#${uid}-bunTopClip)`}>
                <g>
                  <animateTransform
                    attributeName="transform"
                    type="translate"
                    from="0 0"
                    to="-64 0"
                    dur={burgerSpinDur}
                    repeatCount="indefinite"
                  />
                  {[0, 64].map((offsetX) => (
                    <g key={`sesame-tile-${offsetX}`} transform={`translate(${offsetX} 0)`} fill="#FEF9C3" stroke="#D97706" strokeWidth="0.32">
                      <ellipse cx="-24" cy="-18" rx="2.4" ry="1.15" transform="rotate(-24 -24 -18)" />
                      <ellipse cx="-14" cy="-24" rx="2.5" ry="1.2" transform="rotate(-14 -14 -24)" />
                      <ellipse cx="-4" cy="-27.5" rx="2.6" ry="1.25" transform="rotate(-4 -4 -27.5)" />
                      <ellipse cx="7" cy="-26" rx="2.5" ry="1.2" transform="rotate(10 7 -26)" />
                      <ellipse cx="18" cy="-22" rx="2.4" ry="1.15" transform="rotate(20 18 -22)" />
                      <ellipse cx="27" cy="-16" rx="2.2" ry="1.1" transform="rotate(26 27 -16)" />
                      <ellipse cx="-18" cy="-13.5" rx="2.2" ry="1.05" transform="rotate(-10 -18 -13.5)" />
                      <ellipse cx="-6" cy="-17.5" rx="2.3" ry="1.1" transform="rotate(6 -6 -17.5)" />
                      <ellipse cx="5" cy="-15.5" rx="2.3" ry="1.1" transform="rotate(-8 5 -15.5)" />
                      <ellipse cx="16" cy="-13.5" rx="2.2" ry="1.05" transform="rotate(16 16 -13.5)" />
                    </g>
                  ))}
                </g>
              </g>

              {/* Rich glossy melted-butter specular sheen across top bun */}
              <ellipse cx="-10" cy="-22.5" rx="11.5" ry="4.8" transform="rotate(-18 -10 -22.5)" fill="rgba(255, 253, 244, 0.48)" />
              <ellipse cx="9" cy="-25" rx="4.8" ry="2.0" transform="rotate(14 9 -25)" fill="rgba(255, 253, 244, 0.30)" />

              {/* Artisan wooden burger skewer pick with glossy cherry tomato */}
              <line x1="1.5" y1="-30.5" x2="5.5" y2="-40.5" stroke="#FDE68A" strokeWidth="2.3" strokeLinecap="round" />
              <circle cx="5.8" cy="-41" r="2.8" fill="#EF4444" stroke="#991B1B" strokeWidth="0.55" />
              <circle cx="4.9" cy="-41.9" r="0.9" fill="#FCA5A5" opacity="0.85" />
            </g>

            {/* Layered rising hot grill steam ("fumacinha") rising off the close-up burger */}
            <g pointerEvents="none" opacity={isSpeaking ? '0.98' : '0.9'}>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,2; -2.4,-11; 1.4,-27" dur="2.5s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.88;0.58;0" keyTimes="0;0.24;0.72;1" dur="2.5s" repeatCount="indefinite" />
                <path d="M -15,-34 C -22,-42 -10,-50 -17,-59 C -22,-66 -13,-71 -16,-77" stroke={`url(#${uid}-steamGrad)`} strokeWidth="5.6" strokeLinecap="round" fill="none" opacity="0.36" />
                <path d="M -15,-34 C -22,-42 -10,-50 -17,-59 C -22,-66 -13,-71 -16,-77" stroke={`url(#${uid}-steamGrad)`} strokeWidth="2.2" strokeLinecap="round" fill="none" />
              </g>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,3; 2.6,-12; -1.6,-29" dur="2.9s" begin="-1.0s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.94;0.64;0" keyTimes="0;0.22;0.72;1" dur="2.9s" begin="-1.0s" repeatCount="indefinite" />
                <path d="M 0,-39 C 7,-48 -5,-56 3,-66 C 9,-73 0,-79 4,-85" stroke={`url(#${uid}-steamGrad)`} strokeWidth="6.0" strokeLinecap="round" fill="none" opacity="0.38" />
                <path d="M 0,-39 C 7,-48 -5,-56 3,-66 C 9,-73 0,-79 4,-85" stroke={`url(#${uid}-steamGrad)`} strokeWidth="2.3" strokeLinecap="round" fill="none" />
              </g>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,2; -1.6,-10; 2.2,-24" dur="2.2s" begin="-0.45s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.86;0.54;0" keyTimes="0;0.25;0.74;1" dur="2.2s" begin="-0.45s" repeatCount="indefinite" />
                <path d="M 16,-33 C 22,-41 11,-49 18,-58 C 23,-64 15,-69 18,-75" stroke={`url(#${uid}-steamGrad)`} strokeWidth="4.8" strokeLinecap="round" fill="none" opacity="0.34" />
                <path d="M 16,-33 C 22,-41 11,-49 18,-58 C 23,-64 15,-69 18,-75" stroke={`url(#${uid}-steamGrad)`} strokeWidth="2.0" strokeLinecap="round" fill="none" />
              </g>
            </g>
          </g>
        )}

        {/* ========================================================================
            3. CAIXA DE BOMBONS: Hinged Luxury Gift Box Resting Directly on the Avatar's Real Open Right Palm!
            ======================================================================== */}
        {!hasLandingProp && modality === 'food-sweets' && (
          <g transform="translate(0 -4)">
            {/* Contact shadow cast directly onto the avatar's open palm */}
            <ellipse cx="3" cy="30" rx="34" ry="9.5" fill="rgba(16, 6, 12, 0.36)" />

            {/* 3D Isometric Luxury Box Base: Recessed Tray */}
            <path
              d="M -38,-7 L 36,-14 L 46,13 L -28,22 Z"
              fill="#9D174D"
              stroke="#F472B6"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M -32.5,-4.5 L 32,-10.5 L 40.5,11 L -24,18.2 Z"
              fill="#FFF1F2"
              stroke="#FBCFE8"
              strokeWidth="0.95"
            />
            {/* Gold 3x3 compartment dividers */}
            <path
              d="M -29.8,3.2 L 35.0,-3.2 M -26.8,10.8 L 38.0,4.2 M -11.5,-6.5 L -3.5,16.0 M 10.5,-8.6 L 18.8,13.6"
              stroke="#E5B869"
              strokeWidth="0.9"
              opacity="0.78"
            />

            {/* 3D Front Velvet Burgundy Wall */}
            <path
              d="M -28,22 L 46,13 L 44.8,24.5 L -26.8,33.5 Z"
              fill={`url(#${uid}-chocBoxFront)`}
              stroke="#BE185D"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            {/* Gold magnetic clasp emblem on front wall */}
            <rect
              x="4"
              y="20.5"
              width="11.5"
              height="5.4"
              rx="1.8"
              transform="skewY(-7)"
              fill={`url(#${uid}-goldRibbon)`}
              stroke="#854D0E"
              strokeWidth="0.7"
            />
            {/* 3D Left Receding Side Wall */}
            <path
              d="M -38,-7 L -28,22 L -26.8,33.5 L -36.8,5 Z"
              fill={`url(#${uid}-chocBoxSide)`}
              stroke="#831843"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />

            {/* 9 Oversized Gourmet Artisanal Bonbons & Truffles (gently rise & gleam as the box opens!) */}
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,2.5; 0,-1.8; 0,-1.8; 0,2.5; 0,2.5"
                keyTimes="0; 0.22; 0.80; 0.92; 1"
                dur="6.4s"
                repeatCount="indefinite"
              />
              {[
                { cx: -20, cy: -2.2, grad: `url(#${uid}-truffleBelga)`, dot: '#FDE68A', cup: '#FDE68A', swirl: '#FEF08A' },
                { cx: 0, cy: -4.2, grad: `url(#${uid}-trufflePistache)`, dot: '#ECFCCB', cup: '#FBCFE8', swirl: '#D9F99D' },
                { cx: 20, cy: -6.2, grad: `url(#${uid}-truffleBranco)`, dot: '#92400E', cup: '#FDE68A', swirl: '#B45309' },
                { cx: -16.5, cy: 5.0, grad: `url(#${uid}-truffleMorango)`, dot: '#FFF1F2', cup: '#FBCFE8', swirl: '#FFE4E6' },
                { cx: 3.5, cy: 3.0, grad: `url(#${uid}-truffleOuro)`, dot: '#FACC15', cup: '#FDE68A', swirl: '#FEF08A' },
                { cx: 23.5, cy: 1.0, grad: `url(#${uid}-truffleAvela)`, dot: '#FEF3C7', cup: '#FBCFE8', swirl: '#FDE68A' },
                { cx: -13, cy: 12.2, grad: `url(#${uid}-truffleRubi)`, dot: '#FFE4E6', cup: '#FDE68A', swirl: '#FFF1F2' },
                { cx: 7, cy: 10.2, grad: `url(#${uid}-truffleNinho)`, dot: '#78350F', cup: '#FBCFE8', swirl: '#92400E' },
                { cx: 27, cy: 8.2, grad: `url(#${uid}-truffleChurros)`, dot: '#FEF3C7', cup: '#FDE68A', swirl: '#FED7AA' },
              ].map((b, idx) => (
                <g key={`bonbon-${idx}`}>
                  <ellipse cx={b.cx + 0.7} cy={b.cy + 2.4} rx="6.8" ry="3.9" fill="rgba(131, 24, 67, 0.28)" />
                  <path
                    d={`M ${b.cx - 6.3},${b.cy + 0.2} L ${b.cx - 5.0},${b.cy + 4.0} Q ${b.cx},${b.cy + 5.8} ${b.cx + 5.0},${b.cy + 4.0} L ${b.cx + 6.3},${b.cy + 0.2} Z`}
                    fill={b.cup}
                    stroke="#BE185D"
                    strokeWidth="0.52"
                  />
                  <circle cx={b.cx} cy={b.cy - 1.1} r="5.6" fill={b.grad} stroke="rgba(0,0,0,0.26)" strokeWidth="0.48" />
                  {idx % 2 === 0 ? (
                    <path
                      d={`M ${b.cx - 3.6},${b.cy - 2.4} Q ${b.cx},${b.cy - 4.2} ${b.cx + 3.6},${b.cy - 1.6} M ${b.cx - 3.2},${b.cy + 0.4} Q ${b.cx},${b.cy - 1.2} ${b.cx + 3.2},${b.cy + 1.0}`}
                      stroke={b.swirl}
                      strokeWidth="0.9"
                      strokeLinecap="round"
                      fill="none"
                      opacity="0.82"
                    />
                  ) : (
                    <>
                      <circle cx={b.cx - 2.0} cy={b.cy - 2.4} r="1.05" fill={b.dot} />
                      <circle cx={b.cx + 1.8} cy={b.cy - 1.8} r="0.95" fill={b.dot} />
                      <circle cx={b.cx - 0.2} cy={b.cy + 0.8} r="0.95" fill={b.dot} />
                      <circle cx={b.cx + 2.1} cy={b.cy + 0.5} r="0.85" fill={b.dot} />
                    </>
                  )}
                  {idx === 4 && (
                    <circle cx={b.cx} cy={b.cy - 2.4} r="1.7" fill="#FACC15" stroke="#92400E" strokeWidth="0.4" />
                  )}
                  <ellipse
                    cx={b.cx - 1.9}
                    cy={b.cy - 3.1}
                    rx="2.0"
                    ry="1.05"
                    transform={`rotate(-25 ${b.cx - 1.9} ${b.cy - 3.1})`}
                    fill="rgba(255,255,255,0.58)"
                  />
                </g>
              ))}
            </g>

            {/* ANIMATED HINGED 3D LID: Smoothly swings open from closed over the box -> wide open -> gently closes! */}
            <g transform="translate(-1 -10.5)">
              <g>
                <animateTransform
                  attributeName="transform"
                  type="scale"
                  values="1,-0.92; 1,0.12; 1,1; 1,1; 1,0.12; 1,-0.92; 1,-0.92"
                  keyTimes="0; 0.11; 0.22; 0.78; 0.86; 0.94; 1"
                  dur="6.4s"
                  repeatCount="indefinite"
                />

                {/* OPEN-STATE INNER SATIN LID LINING */}
                <g>
                  <animate
                    attributeName="opacity"
                    values="0; 0; 1; 1; 0; 0; 0"
                    keyTimes="0; 0.10; 0.12; 0.84; 0.87; 0.94; 1"
                    dur="6.4s"
                    repeatCount="indefinite"
                  />
                  <path
                    d="M -37,3.5 L -24,-29.5 L 31,-34.5 L 37,-3.5 Z"
                    fill={`url(#${uid}-chocLidInner)`}
                    stroke="#9D174D"
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                  <path d="M -24,-29.5 L 31,-34.5 L 33,-31.5 L -21.5,-26.8 Z" fill="#FFFFFF" opacity="0.85" />
                  <path
                    d="M -18,-14 L 22,-18 M -16,-7 L 24,-11 M -4,-25 L 1,-5 M 10,-26 L 15,-6"
                    stroke="#F5D0A9"
                    strokeWidth="0.7"
                    opacity="0.65"
                  />
                  <path d="M -30.5,-13 L 34,-19" stroke={`url(#${uid}-goldRibbon)`} strokeWidth="4.4" />
                  <path d="M 2,-31.5 L 7,-2" stroke={`url(#${uid}-goldRibbon)`} strokeWidth="3.4" opacity="0.92" />
                  <ellipse cx="-4" cy="-17" rx="7.6" ry="3.6" transform="rotate(-14 -4 -17)" fill="#FACC15" stroke="#A16207" strokeWidth="0.85" />
                  <ellipse cx="10" cy="-18.2" rx="7.6" ry="3.6" transform="rotate(10 10 -18.2)" fill="#FEF08A" stroke="#A16207" strokeWidth="0.85" />
                  <circle cx="3" cy="-17.6" r="3.6" fill="#FEF9C3" stroke="#92400E" strokeWidth="0.85" />
                </g>

                {/* CLOSED-STATE OUTER LUXURY VELVET LID & GOLD RIBBON BOW (flush under scale(1, -0.92)) */}
                <g>
                  <animate
                    attributeName="opacity"
                    values="1; 1; 0; 0; 1; 1; 1"
                    keyTimes="0; 0.10; 0.12; 0.84; 0.87; 0.94; 1"
                    dur="6.4s"
                    repeatCount="indefinite"
                  />
                  <path
                    d="M -37,-3.8 L -27,-35.3 L 47,-25.5 L 37,3.8 Z"
                    fill={`url(#${uid}-chocLidOuter)`}
                    stroke="#F472B6"
                    strokeWidth="1.35"
                    strokeLinejoin="round"
                  />
                  <path d="M -27,-35.3 L 47,-25.5 L 46,-28.5 L -26,-38 Z" fill="#F9A8D4" opacity="0.55" />
                  <path d="M -32,-19.5 L 42,-10.8" stroke={`url(#${uid}-goldRibbon)`} strokeWidth="5.4" />
                  <path d="M 0,0 L 10,-30.5" stroke={`url(#${uid}-goldRibbon)`} strokeWidth="4.8" />
                  <ellipse cx="-3" cy="-15.8" rx="9.2" ry="4.4" transform="rotate(-12 -3 -15.8)" fill="#FACC15" stroke="#92400E" strokeWidth="0.9" />
                  <ellipse cx="13" cy="-14.2" rx="9.2" ry="4.4" transform="rotate(16 13 -14.2)" fill="#FEF08A" stroke="#92400E" strokeWidth="0.9" />
                  <circle cx="5" cy="-15" r="4.3" fill="#FEF9C3" stroke="#92400E" strokeWidth="0.95" />
                </g>
              </g>
            </g>

            {/* Delicate warm cocoa/caramel aroma curls + celebratory golden reveal sparkles */}
            <g pointerEvents="none">
              <animate
                attributeName="opacity"
                values="0; 0; 0.96; 0.96; 0; 0"
                keyTimes="0; 0.16; 0.25; 0.78; 0.86; 1"
                dur="6.4s"
                repeatCount="indefinite"
              />
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,3; -1.6,-9; 1,-21" dur="3.0s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.78;0.48;0" keyTimes="0;0.26;0.74;1" dur="3.0s" repeatCount="indefinite" />
                <path d="M -9,-8 C -14,-16 -5,-23 -10,-32 C -14,-38 -7,-43 -9,-48" stroke={`url(#${uid}-aromaGrad)`} strokeWidth="2.8" strokeLinecap="round" fill="none" opacity="0.34" />
                <path d="M -9,-8 C -14,-16 -5,-23 -10,-32 C -14,-38 -7,-43 -9,-48" stroke={`url(#${uid}-aromaGrad)`} strokeWidth="1.4" strokeLinecap="round" fill="none" />
              </g>
              <g>
                <animateTransform attributeName="transform" type="translate" values="0,3; 1.8,-10; -1,-22" dur="3.3s" begin="-1.3s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0;0.80;0.50;0" keyTimes="0;0.24;0.74;1" dur="3.3s" begin="-1.3s" repeatCount="indefinite" />
                <path d="M 14,-11 C 19,-19 10,-26 16,-35 C 20,-41 13,-46 15,-51" stroke={`url(#${uid}-aromaGrad)`} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.32" />
                <path d="M 14,-11 C 19,-19 10,-26 16,-35 C 20,-41 13,-46 15,-51" stroke={`url(#${uid}-aromaGrad)`} strokeWidth="1.4" strokeLinecap="round" fill="none" />
              </g>
              <g fill="#FEF08A">
                <path d="M -27,-35 L -25.2,-40 L -23.4,-35 L -18.5,-33.2 L -23.4,-31.4 L -25.2,-26.5 L -27,-31.4 L -31.8,-33.2 Z">
                  <animate attributeName="opacity" values="0.2;1;0.2" dur="1.8s" repeatCount="indefinite" />
                </path>
                <path d="M 36,-24 L 37.3,-28 L 38.6,-24 L 42.6,-22.7 L 38.6,-21.4 L 37.3,-17.5 L 36,-21.4 L 32,-22.7 Z">
                  <animate attributeName="opacity" values="0.95;0.2;0.95" dur="1.6s" repeatCount="indefinite" />
                </path>
                <path d="M 4,-2 L 5.0,-5.2 L 6.0,-2 L 9.2,-1.0 L 6.0,0.0 L 5.0,3.2 L 4.0,0.0 L 0.8,-1.0 Z">
                  <animate attributeName="opacity" values="0.15;1;0.15" dur="2.1s" begin="-0.7s" repeatCount="indefinite" />
                </path>
              </g>
            </g>
          </g>
        )}

        {/* 4. MANUTENÇÃO & REFORMA: Animated paint roller + wrench + blueprint */}
        {!hasLandingProp && modality === 'property-maintenance' && (
          <g>
            <rect x="-32" y="-22" width="52" height="44" rx="5" fill="#0F2942" stroke="#38BDF8" strokeWidth="1.4" />
            <path d="M -25,-13 L 12,-13 M -25,-3 L 12,-3 M -25,7 L 12,7 M -14,-16 L -14,14 M 0,-16 L 0,14" stroke="#38BDF8" strokeWidth="0.7" opacity="0.45" />
            <rect x="-22" y="-11" width="16" height="14" fill="none" stroke="#BAE6FD" strokeWidth="1.2" />
            <rect x="-3" y="-11" width="13" height="22" fill="none" stroke="#BAE6FD" strokeWidth="1.2" />
            <g>
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0,-4; 0,4; 0,-4"
                dur={isSpeaking ? '1.3s' : '2.6s'}
                repeatCount="indefinite"
              />
              <rect x="4" y="-24" width="28" height="12" rx="4" fill={`url(#${uid}-rollerBlue)`} stroke="#E0F2FE" strokeWidth="1.1" />
              <path d="M 32,-18 L 36,-18 L 36,-8 L 18,-4 L 18,8" stroke="#CBD5E1" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="14" y="6" width="8" height="18" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
            </g>
            <g transform="translate(-22 14) rotate(-32)">
              <rect x="-3" y="-12" width="6" height="22" rx="2.5" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
              <circle cx="0" cy="-13" r="6" fill="#CBD5E1" stroke="#475569" strokeWidth="0.9" />
              <rect x="-2.4" y="-19" width="4.8" height="6" fill="#0F2942" />
            </g>
          </g>
        )}

        {/* 5. TREINAMENTO TÉCNICO: Diagnostic Tablet / Checklist */}
        {!hasLandingProp && modality === 'tech-training' && (
          <g>
            <rect x="-28" y="-24" width="56" height="48" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.6" />
            <rect x="-23" y="-18" width="46" height="36" rx="3" fill="#1E293B" />
            <rect x="-20" y="-15" width="40" height="5" rx="1.5" fill="#0284C7" />
            {[-5, 3, 11].map((y, idx) => (
              <g key={idx}>
                <circle cx="-15" cy={y} r="2.6" fill={idx < 2 ? '#22C55E' : '#F59E0B'} />
                <rect x="-9" y={y - 1.5} width={idx === 1 ? 22 : 27} height="3" rx="1.5" fill="#94A3B8" />
              </g>
            ))}
            <circle cx="0" cy="21" r="1.6" fill="#38BDF8" />
          </g>
        )}

        {/* 6. REPÓRTER & REPÓRTER AMÉRICA: Studio Broadcast Handheld Press Microphone with Channel Flag */}
        {!hasLandingProp && (modality === 'reporter' || modality === 'reporter-america') && (
          <g transform="rotate(-14)">
            {/* Microphone grip handle */}
            <rect x="-5" y="4" width="10" height="30" rx="4" fill="#1E293B" stroke="#64748B" strokeWidth="1.2" />
            <rect x="-3.2" y="10" width="2.2" height="18" rx="1" fill="#475569" opacity="0.65" />
            {/* Broadcast square flag cube */}
            <rect
              x="-17"
              y="-12"
              width="34"
              height="20"
              rx="4"
              fill="#0F172A"
              stroke={modality === 'reporter-america' ? '#F59E0B' : '#38BDF8'}
              strokeWidth="1.6"
            />
            <rect
              x="-15"
              y="-10"
              width="30"
              height="5"
              rx="1.5"
              fill={modality === 'reporter-america' ? '#DC2626' : '#0284C7'}
            />
            <text
              x="0"
              y="4.5"
              textAnchor="middle"
              fontSize="7.4"
              fontWeight="800"
              letterSpacing="0.8"
              fill="#F8FAFC"
              style={{ fontFamily: 'Orbitron, system-ui, sans-serif' }}
            >
              {modality === 'reporter-america' ? 'USA' : 'NEWS'}
            </text>
            {/* Metallic windscreen capsule head */}
            <circle cx="0" cy="-24" r="12.5" fill="#334155" stroke="#CBD5E1" strokeWidth="1.4" />
            <path d="M -11,-24 L 11,-24 M -9,-29 L 9,-29 M -9,-19 L 9,-19" stroke="#94A3B8" strokeWidth="1.1" opacity="0.7" />
            <ellipse cx="-4" cy="-28" rx="3.8" ry="2.2" transform="rotate(-22 -4 -28)" fill="rgba(255,255,255,0.34)" />
            {/* Sound wave arc when speaking */}
            {isSpeaking && (
              <g stroke="#38BDF8" strokeWidth="1.4" fill="none" strokeLinecap="round">
                <path d="M 16,-30 A 10,10 0 0,1 16,-18">
                  <animate attributeName="opacity" values="0.2;0.95;0.2" dur="0.9s" repeatCount="indefinite" />
                </path>
                <path d="M 21,-33 A 14,14 0 0,1 21,-15">
                  <animate attributeName="opacity" values="0.85;0.15;0.85" dur="0.9s" repeatCount="indefinite" />
                </path>
              </g>
            )}
          </g>
        )}

        {/* 7. COMENTARISTA ESPORTIVO: Tactical Pitch Clipboard & Live Match Board */}
        {!hasLandingProp && modality === 'sports-commentator' && (
          <g>
            {/* Clipboard frame */}
            <rect x="-30" y="-24" width="60" height="48" rx="6" fill="#0F172A" stroke="#10B981" strokeWidth="1.6" />
            {/* Metallic clip at top */}
            <rect x="-11" y="-28" width="22" height="7" rx="2.5" fill="#94A3B8" stroke="#334155" strokeWidth="0.9" />
            {/* Pitch green surface */}
            <rect x="-25" y="-18" width="50" height="36" rx="3" fill="#065F46" stroke="#34D399" strokeWidth="0.9" />
            {/* Field markings */}
            <line x1="0" y1="-18" x2="0" y2="18" stroke="rgba(236,253,245,0.72)" strokeWidth="1" />
            <circle cx="0" cy="0" r="6.5" fill="none" stroke="rgba(236,253,245,0.72)" strokeWidth="1" />
            <rect x="-25" y="-9" width="8" height="18" fill="none" stroke="rgba(236,253,245,0.68)" strokeWidth="0.9" />
            <rect x="17" y="-9" width="8" height="18" fill="none" stroke="rgba(236,253,245,0.68)" strokeWidth="0.9" />
            {/* Tactical player tokens & play arrow */}
            <circle cx="-13" cy="-8" r="2.4" fill="#FACC15" />
            <circle cx="-11" cy="7" r="2.4" fill="#FACC15" />
            <circle cx="11" cy="-6" r="2.4" fill="#F87171" />
            <circle cx="13" cy="8" r="2.4" fill="#F87171" />
            <path d="M -9,-7 Q 0,-12 9,-6" fill="none" stroke="#FEF08A" strokeWidth="1.3" strokeDasharray="2.5 1.8" />
          </g>
        )}

        {/* Clean high-contrast caption label positioned cleanly below prop & real hand without obstructing fingers */}
        {!hasLandingProp && (
        <g transform={`translate(2 ${modality === 'food-pizza' ? 56 : modality === 'food-burger' ? 46 : isFoodProp ? 48 : 40}) scale(${isFoodProp ? '0.74' : '1'})`}>
          <rect x="-46" y="-9.5" width="92" height="17" rx="8.5" fill="rgba(15,23,42,0.92)" stroke={isFoodProp ? 'rgba(251,191,36,0.68)' : modality === 'sports-commentator' ? 'rgba(16,185,129,0.62)' : 'rgba(56,189,248,0.48)'} strokeWidth="1" />
          <text
            x="0"
            y="2.5"
            textAnchor="middle"
            fontSize="7.6"
            fontWeight="800"
            fill={isFoodProp ? '#FEF3C7' : modality === 'sports-commentator' ? '#D1FAE5' : '#E0F2FE'}
            style={{ fontFamily: 'system-ui, sans-serif' }}
          >
            {(businessName || (
              modality === 'food-pizza'
                ? 'Menu Pizzaria'
                : modality === 'food-burger'
                  ? 'Hamburgueria'
                  : modality === 'food-sweets'
                    ? 'Doces Gourmet'
                    : modality === 'property-maintenance'
                      ? 'Reforma & Manut.'
                      : modality === 'reporter-america'
                        ? 'América EUA'
                        : modality === 'reporter'
                          ? 'Jornal Ao Vivo'
                          : modality === 'sports-commentator'
                            ? 'Arena Esporte'
                            : 'Treinamento'
            )).slice(0, 16)}
          </text>
        </g>
        )}
        {hasLandingProp && landingPropLabel && (
          <g transform="translate(0 30)">
            <rect
              x="-38"
              y="-7.5"
              width="76"
              height="14"
              rx="3"
              fill="rgba(10, 9, 12, 0.86)"
              stroke="rgba(217, 183, 122, 0.45)"
              strokeWidth="0.75"
            />
            <text
              x="0"
              y="2.2"
              textAnchor="middle"
              fontSize="6.5"
              fontWeight="600"
              fill="#F6F2EA"
              style={{ fontFamily: 'system-ui, sans-serif' }}
            >
              {landingPropLabel.slice(0, 18)}
            </text>
          </g>
        )}
      </g>
    </g>
  );
};

export default React.memo(AvatarInteractiveProp);
