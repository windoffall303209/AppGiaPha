import { Image, StyleSheet, View } from 'react-native';

import { colors, fonts } from '../theme/tokens';
import { AppText } from './AppText';

interface AvatarProps {
  initials: string;
  size?: number;
  inverse?: boolean;
  imageUrl?: string;
}

export function Avatar({
  initials,
  size = 52,
  inverse = false,
  imageUrl,
}: AvatarProps) {
  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: inverse ? colors.brand : colors.goldSoft,
          borderRadius: size / 2,
          height: size,
          width: size,
        },
      ]}
    >
      {imageUrl ? (
        <Image
          accessibilityLabel={`Ảnh đại diện ${initials}`}
          source={{ uri: imageUrl }}
          style={{ height: size, width: size }}
        />
      ) : (
        <AppText
          color={inverse ? colors.inverse : colors.brand}
          style={{ fontFamily: fonts.bold, fontSize: Math.max(13, size * 0.28) }}
        >
          {initials}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
