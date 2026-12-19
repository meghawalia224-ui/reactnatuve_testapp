import React from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import Icon from '@react-native-vector-icons/feather/static';
import { useVisits } from '../context/VisitContext';
import { s, teal, muted } from '../styles/commonStyles';
import { outcomes } from '../services/syncService';
export default function VisitCard({ row }) {
  const { current, online, refresh } = useVisits();
  const busy = current === row.id;
  const failed = !row.synced && !busy && !!row.error && online;
  const tone = row.synced
    ? teal
    : busy
    ? '#2E61AB'
    : failed
    ? '#A73521'
    : '#925501';
  const i = outcomes.indexOf(row.outcome);
  return (
    <View style={s.card}>
      <View style={s.between}>
        <Text style={[s.label, s.shopName]}>{row.shop}</Text>
        <Text style={s.small}>
          {new Date(row.created).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </Text>
      </View>
      <View style={s.row}>
        <Icon
          name={['check-circle', 'calendar', 'minus-circle', 'lock'][i]}
          size={16}
          color={muted}
        />
        <Text style={s.small}>{row.outcome}</Text>
      </View>
      {row.note ? <Text style={s.body}>{row.note}</Text> : null}
      <View style={[s.between, s.cardFooter]}>
        <View style={s.row}>
          {busy ? (
            <ActivityIndicator color={tone} size="small" />
          ) : (
            <Icon
              name={
                row.synced ? 'check-circle' : failed ? 'alert-circle' : 'clock'
              }
              size={15}
              color={tone}
            />
          )}
          <Text style={[s.small, { color: tone }]}>
            {row.synced
              ? 'Synced'
              : busy
              ? 'Syncing'
              : failed
              ? 'Failed · will retry'
              : 'Pending'}
          </Text>
        </View>
        {failed && (
          <Pressable accessibilityRole="button" hitSlop={10} onPress={refresh}>
            <Text style={[s.small, { color: teal }]}>Retry all</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
