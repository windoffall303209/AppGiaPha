import { Text, TextProps, TextStyle } from 'react-native';

import { colors, typeScale } from '../theme/tokens';

export type TextVariant = keyof typeof typeScale;

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  style?: TextStyle | TextStyle[];
}

export function AppText({
  variant = 'body',
  color = colors.text,
  style,
  ...props
}: AppTextProps) {
  return <Text {...props} style={[typeScale[variant], { color }, style]} />;
}

