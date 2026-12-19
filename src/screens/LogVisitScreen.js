import React, { useRef, useState } from 'react';
import {
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  View,
  Text,
  TextInput,
  Alert,
} from 'react-native';
import Icon from '@react-native-vector-icons/feather/static';
import { useVisits } from '../context/VisitContext';
import { s, teal, muted, ink } from '../styles/commonStyles';
import Button from '../components/Button';
import { SafeAreaView } from 'react-native-safe-area-context';
import { outcomes } from '../services/syncService';
export default function LogVisitScreen({ navigation }) {
  const { add, online } = useVisits();
  const [shop, setShop] = useState('');
  const [outcome, select] = useState();
  const [note, setNote] = useState('');
  const [checked, check] = useState(false);
  const locked = useRef(false);
  function close() {
    if (navigation.isFocused()) navigation.goBack();
  }
  async function submit() {
    if (locked.current) return;
    check(true);
    if (!shop.trim() || !outcome) return;
    locked.current = true;
    try {
      await add({ shop: shop.trim(), outcome, note: note.trim() });
    } catch {
      locked.current = false;
      Alert.alert(
        'Could not save',
        'Check available phone storage and try again.',
      );
      return;
    }
    close();
  }
  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={s.fill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={[s.row, s.backLink]}
        >
          <Icon name="arrow-left" size={20} color={teal} />
          <Text style={[s.label, { color: teal }]}>Today</Text>
        </Pressable>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={s.form}
        >
          <Text style={[s.title, s.formTitle]}>Log visit</Text>
          <Text style={s.label}>Shop name</Text>
          <TextInput
            accessibilityLabel="Shop name"
            placeholder="e.g. Park Street Market"
            placeholderTextColor={muted}
            value={shop}
            onChangeText={setShop}
            autoCapitalize="words"
            style={s.field}
          />
          {checked && !shop.trim() && (
            <Text accessibilityRole="alert" style={s.errorText}>
              Enter a shop name.
            </Text>
          )}
          <Text style={[s.label, s.fieldLabel]}>Outcome</Text>
          {outcomes.map((item, i) => {
            const chosen = item === outcome;
            return (
              <Pressable
                key={item}
                accessibilityRole="radio"
                accessibilityState={{ checked: chosen }}
                onPress={() => select(item)}
                style={[s.field, s.row, chosen && s.selectedOutcome]}
              >
                <Icon
                  name={['check-circle', 'calendar', 'minus-circle', 'lock'][i]}
                  size={18}
                  color={chosen ? teal : muted}
                />
                <Text style={[s.outcomeLabel, { color: chosen ? teal : ink }]}>
                  {item}
                </Text>
                <Icon
                  name={chosen ? 'check-circle' : 'circle'}
                  color={chosen ? teal : '#94A49F'}
                  size={18}
                />
              </Pressable>
            );
          })}
          {checked && !outcome && (
            <Text accessibilityRole="alert" style={s.errorText}>
              Select an outcome.
            </Text>
          )}
          <Text style={[s.label, s.fieldLabel]}>
            Note <Text style={s.small}> (optional)</Text>
          </Text>
          <TextInput
            accessibilityLabel="Note"
            value={note}
            onChangeText={setNote}
            multiline
            placeholder="Anything to remember?"
            placeholderTextColor={muted}
            style={[s.field, s.noteField]}
          />
        </ScrollView>
        <View style={s.foot}>
          <Text style={[s.small, s.centerText]}>
            {online
              ? 'Saved on this phone before syncing'
              : 'Offline · Will sync when online'}
          </Text>
          <Button label="Save visit" icon="check" onPress={submit} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
