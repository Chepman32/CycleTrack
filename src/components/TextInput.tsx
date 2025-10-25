import React, { useState } from 'react';
import {
  TextInput as RNTextInput,
  View,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TextInputProps as RNTextInputProps,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useTheme, spacing, borderRadius, typography } from '../theme';

interface TextInputProps extends Omit<RNTextInputProps, 'style'> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  containerStyle?: ViewStyle;
}

export const TextInput: React.FC<TextInputProps> = ({
  label,
  error,
  icon,
  containerStyle,
  onFocus,
  onBlur,
  ...props
}) => {
  const { colors } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useSharedValue(0);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    focusAnim.value = withTiming(1, { duration: 200 });
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    focusAnim.value = withTiming(0, { duration: 200 });
    onBlur?.(e);
  };

  const borderAnimatedStyle = useAnimatedStyle(() => ({
    borderColor: error
      ? colors.error
      : isFocused
      ? colors.primary
      : colors.border,
    borderWidth: withTiming(isFocused ? 2 : 1, { duration: 200 }),
  }));

  const inputContainerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  };

  const inputStyle: TextStyle = {
    flex: 1,
    fontSize: typography.sizes.md,
    color: colors.text,
    paddingVertical: spacing.sm,
  };

  const labelStyle: TextStyle = {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.medium,
    color: error ? colors.error : colors.text,
    marginBottom: spacing.xs,
  };

  const errorStyle: TextStyle = {
    fontSize: typography.sizes.xs,
    color: colors.error,
    marginTop: spacing.xs,
  };

  return (
    <View style={containerStyle}>
      {label && <Text style={labelStyle}>{label}</Text>}
      <Animated.View style={[inputContainerStyle, borderAnimatedStyle]}>
        {icon && <View style={{ marginRight: spacing.sm }}>{icon}</View>}
        <RNTextInput
          style={inputStyle}
          placeholderTextColor={colors.textTertiary}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...props}
        />
      </Animated.View>
      {error && <Text style={errorStyle}>{error}</Text>}
    </View>
  );
};
