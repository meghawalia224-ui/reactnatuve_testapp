import React from 'react';
import { Pressable, Text } from 'react-native';
import { s, ink, teal } from '../styles/commonStyles';
import Icon from '@react-native-vector-icons/feather/static';
export default function Button({ label, icon, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        s.row,
        {
          backgroundColor: pressed ? ink : teal,
          borderRadius: 17,
          minHeight: 58,
          justifyContent: 'center',
        },
      ]}
    >
      <Icon name={icon} size={21} color="white" />
      <Text style={s.buttonLabel}>{label}</Text>
    </Pressable>
  );
}
