import React from 'react';
import {
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from './theme';

export interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  intensity?: number;
  tint?: 'light' | 'dark' | 'default';
  elevated?: boolean;
  glow?: boolean;
  accentBorder?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityRole?: 'button' | 'radio' | 'none';
  accessibilityState?: { checked?: boolean; disabled?: boolean };
  borderColor?: string;
}

export function GlassCard({
  children,
  style,
  contentStyle,
  intensity = 45,
  tint = 'dark',
  elevated = false,
  glow = false,
  accentBorder = false,
  onPress,
  accessibilityLabel,
  accessibilityRole,
  accessibilityState,
  borderColor,
}: GlassCardProps) {
  const border =
    borderColor ||
    (accentBorder || glow ? theme.colors.accent : theme.colors.glassBorder);

  const shadowStyle = elevated
    ? theme.shadow.glassElevated
    : glow
      ? theme.shadow.accentGlow
      : theme.shadow.glass;

  const card = (
    <View
      style={[
        styles.cardContainer,
        shadowStyle,
        {
          borderColor: border,
          borderWidth: accentBorder || glow ? 1.5 : 1,
          borderRadius: elevated ? theme.radius.xl : theme.radius.lg,
        },
        style,
      ]}
    >
      {/* Native frosted glass blur on iOS / Android */}
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={intensity}
          tint={tint}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: elevated ? 'rgba(18, 22, 36, 0.88)' : 'rgba(14, 18, 30, 0.78)' },
          ]}
        />
      )}

      {/* Spatial Glass Subtle Linear Gradient */}
      <LinearGradient
        colors={elevated ? theme.gradients.glassElevated : theme.gradients.glass}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Specular Rim */}
      <View style={styles.specularRim} />

      <View style={[styles.innerContent, contentStyle]}>{children}</View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityLabel={accessibilityLabel}
        accessibilityRole={accessibilityRole ?? 'button'}
        accessibilityState={accessibilityState}
        style={({ pressed }) => [
          styles.pressableWrapper,
          pressed && styles.pressed,
        ]}
      >
        {card}
      </Pressable>
    );
  }

  return card;
}

const styles = StyleSheet.create({
  pressableWrapper: {
    width: '100%',
  },
  cardContainer: {
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: 'rgba(14, 18, 32, 0.65)',
  },
  specularRim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  innerContent: {
    padding: theme.spacing.lg,
    zIndex: 1,
  },
  pressed: {
    opacity: 0.90,
    transform: [{ scale: 0.985 }],
  },
});
