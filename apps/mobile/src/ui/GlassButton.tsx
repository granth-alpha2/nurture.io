import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { theme } from './theme';

export interface GlassButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'ghost';
  accessibilityLabel?: string;
  icon?: string;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function GlassButton({
  label,
  onPress,
  disabled = false,
  variant = 'primary',
  accessibilityLabel = label,
  icon,
  small = false,
  style,
  textStyle,
}: GlassButtonProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: 0.965,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  const handlePressOut = () => {
    if (disabled) return;
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 30,
      bounciness: 6,
    }).start();
  };

  const minHeight = small ? 42 : 52;
  const paddingVertical = small ? 8 : 14;
  const paddingHorizontal = small ? 14 : 20;

  return (
    <Animated.View
      style={[
        styles.animatedContainer,
        { transform: [{ scale: scaleAnim }] },
        disabled && styles.disabledContainer,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.pressable,
          { minHeight, paddingVertical, paddingHorizontal },
          variant === 'primary' && styles.primaryBtn,
          variant === 'secondary' && styles.secondaryBtn,
          variant === 'success' && styles.successBtn,
          variant === 'danger' && styles.dangerBtn,
          variant === 'ghost' && styles.ghostBtn,
        ]}
      >
        {variant === 'primary' && (
          <LinearGradient
            colors={theme.gradients.accent}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {variant === 'success' && (
          <LinearGradient
            colors={theme.gradients.navGreen}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Top 3D glass highlight */}
        <View style={styles.topSpecular} />

        <View style={styles.contentRow}>
          {icon ? <Text style={styles.iconText}>{icon}</Text> : null}
          <Text
            style={[
              styles.labelText,
              small && styles.smallLabel,
              variant === 'secondary' && styles.secondaryLabel,
              variant === 'ghost' && styles.ghostLabel,
              textStyle,
            ]}
          >
            {label}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  animatedContainer: {
    borderRadius: theme.radius.md,
    overflow: 'hidden',
  },
  disabledContainer: {
    opacity: 0.40,
  },
  pressable: {
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  topSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  primaryBtn: {
    backgroundColor: theme.colors.accent,
    shadowColor: '#0A84FF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  secondaryBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  successBtn: {
    backgroundColor: theme.colors.navGreen,
    shadowColor: '#30D158',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 4,
  },
  dangerBtn: {
    backgroundColor: 'rgba(255, 69, 58, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 69, 58, 0.45)',
  },
  ghostBtn: {
    backgroundColor: 'transparent',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    zIndex: 2,
  },
  iconText: {
    fontSize: 16,
    color: '#FFFFFF',
  },
  labelText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  smallLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryLabel: {
    color: '#FFFFFF',
  },
  ghostLabel: {
    color: theme.colors.accent,
  },
});
