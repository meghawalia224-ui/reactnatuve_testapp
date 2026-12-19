import React from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import VisitCard from '../components/VisitCard';
import Icon from '@react-native-vector-icons/feather/static';
import { useVisits } from '../context/VisitContext';
import { s, teal, ink } from '../styles/commonStyles';
import Button from '../components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
export default function TodayScreen({ navigation }) {
  const { rows, online, pending, refresh, saved } = useVisits();
  return (
    <SafeAreaView style={s.page}>
      <View style={[s.between, s.header]}>
        <View style={s.row}>
          <View style={s.logo}>
            <Icon name="map-pin" size={19} color="white" />
          </View>
          <Text style={[s.label, s.brand]}>FieldLog</Text>
        </View>
        <View
          style={[
            s.row,
            [s.connection, { backgroundColor: online ? '#DDEEE4' : '#F8EACE' }],
          ]}
        >
          <Icon name={online ? 'wifi' : 'wifi-off'} size={14} color={ink} />
          <Text style={[s.small, { color: ink }]}>
            {online ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>
      <FlatList
        data={rows}
        keyExtractor={v => v.id}
        refreshing={false}
        onRefresh={refresh}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        renderItem={({ item }) => <VisitCard row={item} />}
        ListHeaderComponent={
          <View style={s.listHeader}>
            <Text style={s.small}>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
            <View style={s.between}>
              <Text style={s.title}>Today’s visits</Text>
              <Text style={[s.label, s.visitCount]}>{rows.length}</Text>
            </View>
            <View style={[s.row, s.syncBar]}>
              <Icon
                name={pending ? 'upload-cloud' : 'shield'}
                size={17}
                color={teal}
              />
              <Text style={[s.small, s.fill]}>
                {pending
                  ? pending +
                    ' pending' +
                    (online ? ' across all days' : ' · Will sync when online')
                  : online
                  ? 'All visits synced'
                  : 'Visits will be saved on this phone'}
              </Text>
              {online && pending > 0 && (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={10}
                  onPress={refresh}
                >
                  <Text style={[s.small, { color: teal }]}>Sync now</Text>
                </Pressable>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={s.emptyState}>
            <View style={s.emptyIcon}>
              <Icon name="shopping-bag" color={teal} size={42} />
            </View>
            <Text style={[s.label, s.emptyTitle]}>No visits yet today</Text>
            <Text style={[s.body, s.emptyHelp]}>
              Log your first shop visit here. You can save it even without
              signal.
            </Text>
          </View>
        }
      />
      <View style={s.foot}>
        {saved && (
          <Text accessibilityLiveRegion="polite" style={[s.small, s.saved]}>
            Visit saved on this phone
          </Text>
        )}
        <Button
          label="Log visit"
          icon="plus"
          onPress={() => navigation.navigate('LogVisit')}
        />
      </View>
    </SafeAreaView>
  );
}
