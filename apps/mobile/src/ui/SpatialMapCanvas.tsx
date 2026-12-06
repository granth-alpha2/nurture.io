import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  PanResponder,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import type { Coordinate, WalkingRoute } from '../domain/navigation';

export interface SpatialMapCanvasProps {
  currentLocation?: Coordinate | null;
  destination?: { displayName: string; location: Coordinate } | null;
  route?: WalkingRoute | null;
  heading?: number | null;
  accuracy?: number | null;
  isNavigating?: boolean;
  onToggleCamera?: () => void;
  cameraActive?: boolean;
}

export const SpatialMapCanvas: React.FC<SpatialMapCanvasProps> = ({
  currentLocation,
  destination,
  route,
  heading = 35,
  accuracy = 8,
  isNavigating = false,
  onToggleCamera,
  cameraActive = false,
}) => {
  const [is3D, setIs3D] = useState(true);
  const [zoom, setZoom] = useState(1);
  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const routeDashAnim = useRef(new Animated.Value(0)).current;

  // Concentric radar wave loop
  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    pulseLoop.start();
    return () => pulseLoop.stop();
  }, [pulseAnim]);

  // Route path glowing flow loop
  useEffect(() => {
    const routeLoop = Animated.loop(
      Animated.timing(routeDashAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }),
    );
    routeLoop.start();
    return () => routeLoop.stop();
  }, [routeDashAnim]);

  // Pan gesture handler for map interaction
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_evt, gestureState) => {
        panX.setValue(gestureState.dx);
        panY.setValue(gestureState.dy);
      },
      onPanResponderRelease: () => {
        // Keep relative offset or allow free drag
      },
    }),
  ).current;

  const resetCenter = () => {
    Animated.parallel([
      Animated.spring(panX, { toValue: 0, useNativeDriver: true }),
      Animated.spring(panY, { toValue: 0, useNativeDriver: true }),
    ]).start();
  };

  const currentHeading = heading ?? 0;

  // Pulse wave scale and opacity
  const pulseScale1 = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.8],
  });
  const pulseOpacity1 = pulseAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.7, 0.3, 0],
  });

  const pulseScale2 = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2],
  });
  const pulseOpacity2 = pulseAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.25, 0],
  });

  return (
    <View style={styles.container}>
      {/* 3D Map Floor Plane */}
      <View
        style={[
          styles.stage,
          is3D
            ? (Platform.OS === 'web'
                ? ({
                    // @ts-ignore
                    perspective: 900,
                    transform: [{ perspective: 900 }, { rotateX: '46deg' }, { rotateZ: '-8deg' }, { scale: zoom }],
                  } as any)
                : {
                    transform: [{ rotateX: '45deg' }, { scale: zoom }],
                  })
            : {
                transform: [{ scale: zoom }],
              },
        ]}
      >
        <Animated.View
          style={[
            styles.mapSurface,
            {
              transform: [{ translateX: panX }, { translateY: panY }],
            },
          ]}
        >
          {/* Cyber Grid Texture */}
          <View style={styles.gridOverlay}>
            {Array.from({ length: 9 }).map((_, i) => (
              <View key={`h-${i}`} style={[styles.gridLineH, { top: i * 70 }]} />
            ))}
            {Array.from({ length: 9 }).map((_, i) => (
              <View key={`v-${i}`} style={[styles.gridLineV, { left: i * 70 }]} />
            ))}
          </View>

          {/* Primary Arterial Road 1 (Diagonal / Vertical) */}
          <View style={styles.roadAvenue}>
            <View style={styles.roadDashes}>
              {Array.from({ length: 12 }).map((_, i) => (
                <View key={`dash-${i}`} style={styles.roadDash} />
              ))}
            </View>
            <Text style={styles.roadLabel}>Sansad Marg</Text>
          </View>

          {/* Cross Street Road 2 (Horizontal) */}
          <View style={styles.roadCross}>
            <View style={styles.roadDashesH}>
              {Array.from({ length: 12 }).map((_, i) => (
                <View key={`dash-h-${i}`} style={styles.roadDashH} />
              ))}
            </View>
            <Text style={styles.crossRoadLabel}>Janpath Way</Text>
          </View>

          {/* 3D Extruded Building Wireframes */}
          <View style={[styles.buildingBlock, { top: 60, left: 50, width: 90, height: 110 }]}>
            <View style={styles.buildingRoof}>
              <Text style={styles.buildingLabel}>Plaza One</Text>
            </View>
          </View>

          <View style={[styles.buildingBlock, { top: 70, right: 60, width: 110, height: 95 }]}>
            <View style={styles.buildingRoof}>
              <Text style={styles.buildingLabel}>Atrium Tower</Text>
            </View>
          </View>

          <View style={[styles.buildingBlock, { bottom: 130, left: 60, width: 100, height: 120 }]}>
            <View style={styles.buildingRoof}>
              <Text style={styles.buildingLabel}>Heritage Wing</Text>
            </View>
          </View>

          <View style={[styles.buildingBlock, { bottom: 120, right: 50, width: 120, height: 100 }]}>
            <View style={styles.buildingRoof}>
              <Text style={styles.buildingLabel}>Metro Center</Text>
            </View>
          </View>

          {/* Glowing Pedestrian Navigation Corridor */}
          <View style={styles.pedestrianCorridor}>
            <LinearGradient
              colors={['rgba(10, 132, 255, 0.35)', 'rgba(0, 240, 255, 0.15)', 'rgba(48, 209, 88, 0.35)']}
              start={{ x: 0.5, y: 1 }}
              end={{ x: 0.5, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
            {/* Animated Chevron Flow */}
            <View style={styles.chevronContainer}>
              <Text style={styles.chevronArrow}>▲</Text>
              <Text style={styles.chevronArrow}>▲</Text>
              <Text style={styles.chevronArrow}>▲</Text>
              <Text style={styles.chevronArrow}>▲</Text>
            </View>
          </View>

          {/* Destination Landmark Beacon */}
          <View style={styles.destinationAnchor}>
            {/* Light Pillar */}
            <LinearGradient
              colors={['rgba(255, 69, 58, 0)', 'rgba(255, 69, 58, 0.45)', 'rgba(255, 69, 58, 0.8)']}
              style={styles.lightPillar}
            />
            {/* Beacon Disc */}
            <View style={styles.beaconDisc}>
              <View style={styles.beaconCenter} />
            </View>
            {/* Floating Landmark Card */}
            <View style={styles.landmarkCard}>
              <Text style={styles.landmarkCardEmoji}>🏛️</Text>
              <View>
                <Text style={styles.landmarkCardTitle} numberOfLines={1}>
                  {destination?.displayName ?? 'Jantar Mantar'}
                </Text>
                <Text style={styles.landmarkCardSub}>
                  {isNavigating ? 'Walkway Target • 450m' : 'Selected Landmark'}
                </Text>
              </View>
            </View>
          </View>

          {/* User Location Puck with Live Heading Radar Cone */}
          <View style={styles.userLocationAnchor}>
            {/* Radar Wave 1 */}
            <Animated.View
              style={[
                styles.radarWave,
                {
                  transform: [{ scale: pulseScale1 }],
                  opacity: pulseOpacity1,
                },
              ]}
            />
            {/* Radar Wave 2 */}
            <Animated.View
              style={[
                styles.radarWave,
                {
                  transform: [{ scale: pulseScale2 }],
                  opacity: pulseOpacity2,
                },
              ]}
            />

            {/* Heading Directional Flashlight / Beam */}
            <View
              style={[
                styles.headingConeContainer,
                { transform: [{ rotate: `${currentHeading}deg` }] },
              ]}
            >
              <LinearGradient
                colors={['rgba(10, 132, 255, 0.5)', 'rgba(10, 132, 255, 0.1)', 'transparent']}
                start={{ x: 0.5, y: 1 }}
                end={{ x: 0.5, y: 0 }}
                style={styles.headingBeam}
              />
            </View>

            {/* High-Precision GPS Puck */}
            <View style={styles.userPuckCore}>
              <View style={styles.userPuckInner} />
            </View>
          </View>
        </Animated.View>
      </View>

      {/* Floating HUD Controls Bar (Top Layer) */}
      <View style={styles.hudOverlay} pointerEvents="box-none">
        {/* Top Floating Badges */}
        <View style={styles.hudTopRow}>
          <BlurView intensity={35} tint="dark" style={styles.statusPill}>
            <View style={styles.activeDot} />
            <Text style={styles.statusText}>
              {isNavigating ? '3D GUIDANCE ACTIVE' : '3D SPATIAL CORRIDOR'}
            </Text>
            <View style={styles.simBadge}>
              <Text style={styles.simText}>SIMULATED</Text>
            </View>
          </BlurView>

          {/* Camera / Map Switcher */}
          {onToggleCamera && (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onToggleCamera}
              style={styles.modeToggleBtn}
              accessibilityLabel={cameraActive ? 'Switch to 3D Map' : 'Switch to AR Camera'}
            >
              <BlurView intensity={40} tint="dark" style={styles.modeToggleBlur}>
                <Text style={styles.modeToggleIcon}>{cameraActive ? '🗺️' : '📷'}</Text>
                <Text style={styles.modeToggleText}>{cameraActive ? 'Map' : 'Camera'}</Text>
              </BlurView>
            </TouchableOpacity>
          )}
        </View>

        {/* Floating Right Map Controls (3D, Zoom, Recenter) */}
        <View style={styles.hudRightColumn}>
          {/* 3D / 2D Tilt Toggle */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIs3D(!is3D)}
            style={styles.controlBtn}
            accessibilityLabel="Toggle 3D or 2D map perspective"
          >
            <BlurView intensity={45} tint="dark" style={styles.controlBtnBlur}>
              <Text style={styles.controlBtnText}>{is3D ? '2D' : '3D'}</Text>
            </BlurView>
          </TouchableOpacity>

          {/* Recenter Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={resetCenter}
            style={styles.controlBtn}
            accessibilityLabel="Recenter map on current location"
          >
            <BlurView intensity={45} tint="dark" style={styles.controlBtnBlur}>
              <Text style={styles.controlBtnIcon}>🎯</Text>
            </BlurView>
          </TouchableOpacity>

          {/* Zoom In */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setZoom((prev) => Math.min(prev + 0.2, 1.8))}
            style={styles.controlBtn}
            accessibilityLabel="Zoom in"
          >
            <BlurView intensity={45} tint="dark" style={styles.controlBtnBlur}>
              <Text style={styles.controlBtnMath}>+</Text>
            </BlurView>
          </TouchableOpacity>

          {/* Zoom Out */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setZoom((prev) => Math.max(prev - 0.2, 0.7))}
            style={styles.controlBtn}
            accessibilityLabel="Zoom out"
          >
            <BlurView intensity={45} tint="dark" style={styles.controlBtnBlur}>
              <Text style={styles.controlBtnMath}>−</Text>
            </BlurView>
          </TouchableOpacity>
        </View>

        {/* Bottom Accuracy / Compass HUD Footnote */}
        <View style={styles.hudBottomRow}>
          <BlurView intensity={30} tint="dark" style={styles.accuracyTag}>
            <Text style={styles.accuracyText}>
              GPS Precision: ±{Math.round(accuracy ?? 8)}m • Heading: {Math.round(currentHeading)}°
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
    backgroundColor: '#07090e',
    overflow: 'hidden',
    position: 'relative',
  },
  stage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapSurface: {
    width: 580,
    height: 640,
    backgroundColor: '#0c0e17',
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    position: 'relative',
    overflow: 'hidden',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFill,
  },
  gridLineH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
  },
  gridLineV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.035)',
  },
  roadAvenue: {
    position: 'absolute',
    left: '42%',
    top: -40,
    bottom: -40,
    width: 76,
    backgroundColor: 'rgba(25, 30, 48, 0.75)',
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadDashes: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  roadDash: {
    width: 2,
    height: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  roadLabel: {
    position: 'absolute',
    bottom: 40,
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  roadCross: {
    position: 'absolute',
    top: '46%',
    left: -40,
    right: -40,
    height: 64,
    backgroundColor: 'rgba(25, 30, 48, 0.75)',
    borderTopWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadDashesH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  roadDashH: {
    width: 16,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  crossRoadLabel: {
    position: 'absolute',
    left: 40,
    color: 'rgba(255, 255, 255, 0.3)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  buildingBlock: {
    position: 'absolute',
    backgroundColor: 'rgba(18, 22, 36, 0.95)',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 240, 255, 0.25)',
    shadowColor: '#00F0FF',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  buildingRoof: {
    flex: 1,
    backgroundColor: 'rgba(30, 38, 60, 0.6)',
    borderRadius: 10,
    margin: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buildingLabel: {
    color: 'rgba(255, 255, 255, 0.45)',
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  pedestrianCorridor: {
    position: 'absolute',
    left: '43.5%',
    top: 150,
    bottom: 180,
    width: 58,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#00F0FF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#00F0FF',
    shadowOpacity: 0.4,
    shadowRadius: 15,
  },
  chevronContainer: {
    alignItems: 'center',
    justifyContent: 'space-around',
    height: '100%',
  },
  chevronArrow: {
    color: '#00F0FF',
    fontSize: 14,
    opacity: 0.8,
  },
  destinationAnchor: {
    position: 'absolute',
    top: 130,
    left: '44%',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  lightPillar: {
    position: 'absolute',
    bottom: 20,
    width: 4,
    height: 90,
    borderRadius: 2,
  },
  beaconDisc: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 69, 58, 0.35)',
    borderWidth: 2,
    borderColor: '#FF453A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  beaconCenter: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF453A',
  },
  landmarkCard: {
    position: 'absolute',
    top: -55,
    minWidth: 170,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: 'rgba(22, 27, 44, 0.92)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 69, 58, 0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  landmarkCardEmoji: {
    fontSize: 20,
  },
  landmarkCardTitle: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  landmarkCardSub: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontWeight: '500',
  },
  userLocationAnchor: {
    position: 'absolute',
    bottom: 160,
    left: '45.5%',
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  radarWave: {
    position: 'absolute',
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(10, 132, 255, 0.4)',
    borderWidth: 1.5,
    borderColor: '#0A84FF',
  },
  headingConeContainer: {
    position: 'absolute',
    width: 120,
    height: 120,
    alignItems: 'center',
    justifyContent: 'flex-start',
    pointerEvents: 'none',
  },
  headingBeam: {
    width: 60,
    height: 60,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    transform: [{ scaleY: 1.4 }],
  },
  userPuckCore: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0A84FF',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0A84FF',
    shadowOpacity: 0.8,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  userPuckInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  hudOverlay: {
    ...StyleSheet.absoluteFill,
    padding: 16,
    justifyContent: 'space-between',
  },
  hudTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#30D158',
  },
  statusText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  simBadge: {
    backgroundColor: 'rgba(255, 159, 10, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 159, 10, 0.4)',
  },
  simText: {
    color: '#FF9F0A',
    fontSize: 9,
    fontWeight: '800',
  },
  modeToggleBtn: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  modeToggleBlur: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 20,
  },
  modeToggleIcon: {
    fontSize: 13,
  },
  modeToggleText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  hudRightColumn: {
    position: 'absolute',
    right: 16,
    top: 70,
    gap: 10,
  },
  controlBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  controlBtnBlur: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 21,
  },
  controlBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '800',
  },
  controlBtnIcon: {
    fontSize: 16,
  },
  controlBtnMath: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '700',
  },
  hudBottomRow: {
    alignItems: 'center',
  },
  accuracyTag: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    overflow: 'hidden',
  },
  accuracyText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
