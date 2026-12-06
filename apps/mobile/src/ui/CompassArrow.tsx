import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { theme } from './theme';

export interface CompassArrowProps {
  arrow: string;
  paused?: boolean;
  size?: number;
  subtext?: string | undefined;
  variant?: 'nav' | 'neutral';
}

export function CompassArrow({
  arrow,
  paused = false,
  size = 140,
  subtext,
  variant = 'nav',
}: CompassArrowProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (paused) {
      pulseAnim.setValue(1);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulse.start();
    return () => pulse.stop();
  }, [paused, pulseAnim]);

  const arrowColor = paused
    ? theme.colors.textMuted
    : variant === 'nav'
      ? theme.colors.navGreen
      : theme.colors.accent;

  return (
    <View style={[styles.outerFrame, { width: size, height: size }]}>
      {/* Subtle Apple Compass Ambient Ring */}
      <Animated.View
        style={[
          styles.compassRing,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale: pulseAnim }],
            borderColor: paused
              ? 'rgba(255, 255, 255, 0.10)'
              : 'rgba(48, 209, 88, 0.25)',
          },
        ]}
      />

      {/* Spatial Frosted Disc */}
      <View
        style={[
          styles.innerDisc,
          {
            width: size * 0.82,
            height: size * 0.82,
            borderRadius: (size * 0.82) / 2,
          },
        ]}
      >
        <Text
          accessibilityLiveRegion="polite"
          accessibilityLabel={`Heading direction ${arrow}`}
          style={[
            styles.arrowGlyph,
            {
              fontSize: size * 0.46,
              color: arrowColor,
            },
          ]}
        >
          {arrow}
        </Text>
        {subtext ? <Text style={styles.subtext}>{subtext}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 4,
  },
  compassRing: {
    position: 'absolute',
    borderWidth: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  innerDisc: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(18, 24, 38, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.40,
    shadowRadius: 20,
    elevation: 8,
  },
  arrowGlyph: {
    fontWeight: '800',
    textAlign: 'center',
  },
  subtext: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.65)',
    marginTop: -4,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
});
