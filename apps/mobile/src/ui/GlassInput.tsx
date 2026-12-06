import React, { useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { theme } from './theme';

export interface GlassInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onSubmitEditing?: () => void;
  accessibilityLabel?: string;
  returnKeyType?: 'done' | 'go' | 'next' | 'search' | 'send';
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  placeholderTextColor?: string;
  onMicPress?: () => void;
  isListening?: boolean;
}

export function GlassInput({
  value,
  onChangeText,
  placeholder,
  onSubmitEditing,
  accessibilityLabel,
  returnKeyType = 'search',
  style,
  inputStyle,
  placeholderTextColor,
  onMicPress,
  isListening = false,
}: GlassInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const glowAnim = useRef(new Animated.Value(0)).current;

  const handleFocus = () => {
    setIsFocused(true);
    Animated.timing(glowAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const handleBlur = () => {
    setIsFocused(false);
    Animated.timing(glowAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  };

  const borderColor = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [theme.colors.glassBorder, theme.colors.accent],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          borderColor,
        },
        style,
      ]}
    >
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={50}
          tint="dark"
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: 'rgba(25, 30, 48, 0.85)' },
          ]}
        />
      )}

      <View style={styles.contentRow}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          accessibilityLabel={accessibilityLabel ?? placeholder}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={placeholderTextColor ?? 'rgba(255, 255, 255, 0.40)'}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          style={[styles.input, inputStyle]}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => onChangeText('')}
            hitSlop={8}
            style={styles.clearBtn}
            accessibilityLabel="Clear text"
          >
            <Text style={styles.clearIcon}>✕</Text>
          </Pressable>
        )}
        {onMicPress && (
          <Pressable
            onPress={onMicPress}
            hitSlop={8}
            style={[styles.micBtn, isListening && styles.micActive]}
            accessibilityLabel="Voice search"
          >
            <Text style={styles.micIcon}>{isListening ? '🔴' : '🎙️'}</Text>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: theme.radius.md,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    minHeight: 52,
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    minHeight: 52,
    zIndex: 2,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
    opacity: 0.7,
  },
  input: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
    minHeight: 52,
  },
  clearBtn: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  clearIcon: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '700',
  },
  micBtn: {
    padding: 4,
    borderRadius: 8,
  },
  micActive: {
    backgroundColor: 'rgba(255, 69, 58, 0.25)',
  },
  micIcon: {
    fontSize: 17,
  },
});
