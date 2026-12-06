import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { CameraView, type PermissionResponse } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import {
  bearingDegrees,
  relativeBearingDegrees,
  type Coordinate,
  type WalkingRoute,
} from '../domain/navigation';

export interface ARCameraViewProps {
  currentLocation?: Coordinate | null;
  destination?: { displayName: string; location: Coordinate } | null;
  route?: WalkingRoute | null;
  instruction?: string;
  heading?: number | null;
  accuracy?: number | null;
  remainingMeters?: number | null;
  cameraPermission?: PermissionResponse | null;
  onRequestPermission?: () => void;
  onToggleViewMode?: () => void;
  viewMode?: 'camera' | 'map';
}

export const ARCameraView: React.FC<ARCameraViewProps> = ({
  currentLocation,
  destination,
  route,
  instruction = 'Continue straight along the pedestrian corridor',
  heading = 0,
  accuracy = 8,
  remainingMeters = 320,
  cameraPermission,
  onRequestPermission,
  onToggleViewMode,
  viewMode = 'camera',
}) => {
  const arrowBobAnim = useRef(new Animated.Value(0)).current;
  const chevronPulseAnim = useRef(new Animated.Value(0)).current;
  const beaconPulseAnim = useRef(new Animated.Value(0)).current;

  // Floating AR Arrow 3D bobbing loop
  useEffect(() => {
    const bobLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(arrowBobAnim, {
          toValue: -14,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(arrowBobAnim, {
          toValue: 0,
          duration: 1100,
          useNativeDriver: true,
        }),
      ]),
    );
    bobLoop.start();
    return () => bobLoop.stop();
  }, [arrowBobAnim]);

  // Pathway chevron flow animation
  useEffect(() => {
    const chevronLoop = Animated.loop(
      Animated.timing(chevronPulseAnim, {
        toValue: 1,
        duration: 1600,
        useNativeDriver: true,
      }),
    );
    chevronLoop.start();
    return () => chevronLoop.stop();
  }, [chevronPulseAnim]);

  // Landmark Beacon pulse
  useEffect(() => {
    const beaconLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(beaconPulseAnim, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
        }),
        Animated.timing(beaconPulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    beaconLoop.start();
    return () => beaconLoop.stop();
  }, [beaconPulseAnim]);

  // Calculate relative angle to target
  const currHeading = heading ?? 0;
  const targetBearing = currentLocation && destination
    ? bearingDegrees(currentLocation, destination.location)
    : 0;
  const relativeAngle = relativeBearingDegrees(targetBearing, currHeading);

  // Determine directional guidance icon and description
  let turnIcon = '⬆️';
  let turnDirectionText = 'Walk straight ahead';
  if (relativeAngle > 45 && relativeAngle <= 135) {
    turnIcon = '➡️';
    turnDirectionText = 'Turn Right';
  } else if (relativeAngle > 135 && relativeAngle <= 225) {
    turnIcon = '⬇️';
    turnDirectionText = 'Turn Around (U-Turn)';
  } else if (relativeAngle > 225 && relativeAngle <= 315) {
    turnIcon = '⬅️';
    turnDirectionText = 'Turn Left';
  } else if (relativeAngle > 20 && relativeAngle <= 45) {
    turnIcon = '↗️';
    turnDirectionText = 'Bear Slight Right';
  } else if (relativeAngle > 315 && relativeAngle < 340) {
    turnIcon = '↖️';
    turnDirectionText = 'Bear Slight Left';
  }

  // Horizon offset for floating landmark pin based on relative bearing (-120px to +120px)
  const normalizedRel = ((relativeAngle + 180) % 360) - 180;
  const horizonOffset = Math.max(-130, Math.min(130, normalizedRel * 1.8));

  // Chevron wave interpolation
  const chevronTranslate = chevronPulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, -18],
  });
  const chevronOpacity = chevronPulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.4, 0.95, 0.4],
  });

  const beaconScale = beaconPulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.4],
  });
  const beaconOpacity = beaconPulseAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.8, 0.3, 0],
  });

  const hasRealCamera = cameraPermission?.granted && Platform.OS !== 'web';

  return (
    <View style={styles.container}>
      {/* Background: Live Camera Viewfinder or High-Contrast Realistic Camera Street Sim */}
      {hasRealCamera ? (
        <CameraView style={StyleSheet.absoluteFill} facing="back" />
      ) : (
        <View style={StyleSheet.absoluteFill}>
          {/* Simulated Real-world camera view backdrop with depth perspective */}
          <LinearGradient
            colors={['#0e1628', '#141d33', '#0a0d18']}
            style={StyleSheet.absoluteFill}
          />
          {/* Street Horizon Grid */}
          <View style={styles.simHorizonLine} />
          {/* Street Walkway Perspective Plane */}
          <View style={styles.simStreetFloor}>
            <LinearGradient
              colors={['transparent', 'rgba(25, 34, 56, 0.85)', 'rgba(15, 20, 36, 0.98)']}
              style={StyleSheet.absoluteFill}
            />
          </View>
        </View>
      )}

      {/* Camera Vignette / Scrim */}
      <LinearGradient
        colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.65)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* AR HUD OVERLAY: WHERE TO GO */}
      <View style={styles.hudContainer} pointerEvents="box-none">

        {/* TOP: Floating Camera Mode & Safety Badges */}
        <View style={styles.topHudBar}>
          <BlurView intensity={45} tint="dark" style={styles.liveBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveBadgeText}>
              {hasRealCamera ? 'AR CAMERA LIVE' : 'AR CAMERA VIEW'}
            </Text>
            <View style={styles.simTag}>
              <Text style={styles.simTagText}>SIMULATED</Text>
            </View>
          </BlurView>

          {/* Toggle to 3D Map */}
          {onToggleViewMode && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onToggleViewMode}
              style={styles.toggleBtn}
              accessibilityLabel="Switch to 3D Vector Map"
            >
              <BlurView intensity={50} tint="dark" style={styles.toggleBtnBlur}>
                <Text style={styles.toggleBtnIcon}>🗺️</Text>
                <Text style={styles.toggleBtnText}>3D Map</Text>
              </BlurView>
            </TouchableOpacity>
          )}
        </View>

        {/* IN-CAMERA TURN BANNER: The primary instruction right on top of camera view */}
        <View style={styles.inCameraTurnBannerWrapper}>
          <BlurView intensity={65} tint="dark" style={styles.inCameraTurnBanner}>
            <View style={styles.turnIconSquare}>
              <Text style={styles.turnIconText}>{turnIcon}</Text>
            </View>
            <View style={styles.turnTextColumn}>
              <Text style={styles.turnDistanceTag}>
                {remainingMeters ? `IN ${remainingMeters} METERS` : 'NEXT MANEUVER'}
              </Text>
              <Text style={styles.turnInstructionText} numberOfLines={2}>
                {instruction}
              </Text>
            </View>
          </BlurView>
        </View>

        {/* HORIZON RETICLE & FLOATING LANDMARK BEACON */}
        <View style={styles.horizonStage} pointerEvents="none">
          {/* Subtle Level Crosshairs */}
          <View style={styles.crosshairLeft} />
          <View style={styles.crosshairRight} />

          {/* Floating Landmark Target Tag pinned to relative bearing */}
          <Animated.View
            style={[
              styles.floatingBeaconWrapper,
              {
                transform: [{ translateX: horizonOffset }],
              },
            ]}
          >
            {/* Beacon Pulse Ring */}
            <Animated.View
              style={[
                styles.beaconRadarRing,
                {
                  transform: [{ scale: beaconScale }],
                  opacity: beaconOpacity,
                },
              ]}
            />
            {/* Target Reticle Pin */}
            <View style={styles.beaconPinCore}>
              <Text style={styles.beaconPinEmoji}>🏛️</Text>
            </View>

            {/* In-Camera Floating Label Card */}
            <BlurView intensity={55} tint="dark" style={styles.beaconCard}>
              <Text style={styles.beaconTitle} numberOfLines={1}>
                {destination?.displayName ?? 'Jantar Mantar'}
              </Text>
              <Text style={styles.beaconDist}>
                {remainingMeters ? `${remainingMeters}m ahead` : 'Target Landmark'}
              </Text>
            </BlurView>
          </Animated.View>
        </View>

        {/* CENTER VIEWPORT: HERO AR 3D DIRECTION ARROW */}
        <View style={styles.heroArrowStage} pointerEvents="none">
          <Animated.View
            style={[
              styles.ar3DArrowWrapper,
              {
                transform: [
                  { translateY: arrowBobAnim },
                  { rotate: `${relativeAngle}deg` },
                ],
              },
            ]}
          >
            {/* Luminous Direction Chevron */}
            <LinearGradient
              colors={['#00F0FF', '#0A84FF', '#30D158']}
              style={styles.arArrowStem}
            >
              <Text style={styles.arArrowHead}>▲</Text>
            </LinearGradient>
          </Animated.View>

          {/* AR Directional Badge Floating under the Arrow */}
          <BlurView intensity={60} tint="dark" style={styles.arDirectionCallout}>
            <Text style={styles.arDirectionCalloutText}>
              {turnIcon} {turnDirectionText}
            </Text>
          </BlurView>
        </View>

        {/* GROUND CORRIDOR: PERSPECTIVE PEDESTRIAN PATHWAY */}
        <View style={styles.groundPathwayStage} pointerEvents="none">
          <View style={styles.perspectivePathway}>
            <LinearGradient
              colors={['transparent', 'rgba(0, 240, 255, 0.25)', 'rgba(48, 209, 88, 0.4)']}
              style={StyleSheet.absoluteFill}
            />
            {/* Animated Chevrons marching forward */}
            <Animated.View
              style={[
                styles.chevronStream,
                {
                  transform: [{ translateY: chevronTranslate }],
                  opacity: chevronOpacity,
                },
              ]}
            >
              <Text style={styles.pathwayChevron}>▲</Text>
              <Text style={styles.pathwayChevron}>▲</Text>
              <Text style={styles.pathwayChevron}>▲</Text>
            </Animated.View>
          </View>
        </View>

        {/* BOTTOM HUD: ADVISORY WARNING FOOTNOTE */}
        <View style={styles.bottomAdvisoryBar}>
          <BlurView intensity={40} tint="dark" style={styles.advisoryCard}>
            <Text style={styles.advisoryIcon}>⚠️</Text>
            <Text style={styles.advisoryText} numberOfLines={1}>
              SIMULATED: Stay aware of traffic; never look at the screen while crossing.
            </Text>
          </BlurView>
        </View>

      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#05070e',
    overflow: 'hidden',
    position: 'relative',
  },
  simHorizonLine: {
    position: 'absolute',
    top: '46%',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(0, 240, 255, 0.25)',
  },
  simStreetFloor: {
    position: 'absolute',
    top: '46%',
    bottom: 0,
    left: 0,
    right: 0,
  },
  hudContainer: {
    ...StyleSheet.absoluteFill,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  topHudBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 30,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.35)',
    overflow: 'hidden',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00F0FF',
    shadowColor: '#00F0FF',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  liveBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  simTag: {
    backgroundColor: 'rgba(255, 159, 10, 0.25)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  simTagText: {
    color: '#FF9F0A',
    fontSize: 9,
    fontWeight: '800',
  },
  toggleBtn: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  toggleBtnBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  toggleBtnIcon: {
    fontSize: 13,
  },
  toggleBtnText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  inCameraTurnBannerWrapper: {
    marginTop: 8,
    zIndex: 25,
  },
  inCameraTurnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 20,
    backgroundColor: 'rgba(12, 28, 20, 0.88)',
    borderWidth: 1.5,
    borderColor: 'rgba(48, 209, 88, 0.45)',
    gap: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 14,
  },
  turnIconSquare: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#30D158',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#30D158',
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  turnIconText: {
    fontSize: 22,
    color: '#000',
    fontWeight: '900',
  },
  turnTextColumn: {
    flex: 1,
  },
  turnDistanceTag: {
    color: '#30D158',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 2,
  },
  turnInstructionText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 17,
  },
  horizonStage: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  crosshairLeft: {
    position: 'absolute',
    left: 20,
    width: 32,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  crosshairRight: {
    position: 'absolute',
    right: 20,
    width: 32,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  floatingBeaconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  beaconRadarRing: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#00F0FF',
    backgroundColor: 'rgba(0, 240, 255, 0.3)',
  },
  beaconPinCore: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#0A84FF',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A84FF',
    shadowOpacity: 0.8,
    shadowRadius: 8,
  },
  beaconPinEmoji: {
    fontSize: 14,
  },
  beaconCard: {
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 240, 255, 0.4)',
    alignItems: 'center',
    overflow: 'hidden',
  },
  beaconTitle: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  beaconDist: {
    color: '#00F0FF',
    fontSize: 9,
    fontWeight: '600',
  },
  heroArrowStage: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 130,
  },
  ar3DArrowWrapper: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00F0FF',
    shadowOpacity: 0.8,
    shadowRadius: 16,
  },
  arArrowStem: {
    width: 44,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  arArrowHead: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
  },
  arDirectionCallout: {
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.5)',
    overflow: 'hidden',
  },
  arDirectionCalloutText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  groundPathwayStage: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  perspectivePathway: {
    width: 140,
    height: 90,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    borderWidth: 2,
    borderColor: '#00F0FF',
    borderBottomWidth: 0,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00F0FF',
    shadowOpacity: 0.6,
    shadowRadius: 14,
  },
  chevronStream: {
    alignItems: 'center',
    gap: 8,
  },
  pathwayChevron: {
    color: '#00F0FF',
    fontSize: 16,
    fontWeight: '900',
  },
  bottomAdvisoryBar: {
    zIndex: 20,
    marginBottom: 4,
  },
  advisoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
  },
  advisoryIcon: {
    fontSize: 12,
  },
  advisoryText: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 9.5,
    fontWeight: '500',
    flex: 1,
  },
});
