import React from 'react';
import { Alert, TextInput } from 'react-native';
import { act, create } from 'react-test-renderer';
import LogVisitScreen from '../src/screens/LogVisitScreen';
import { useVisits } from '../src/context/VisitContext';
import Button from '../src/components/Button';

jest.mock('../src/context/VisitContext', () => ({ useVisits: jest.fn() }));
jest.mock('@react-native-vector-icons/feather/static', () => 'Icon');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
}));

test('validates input, preserves a failed visit and waits for SQLite before returning', async () => {
  const add = jest.fn().mockRejectedValueOnce(new Error('disk full'));
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  useVisits.mockReturnValue({ online: false, add });
  const navigation = { isFocused: () => true, goBack: jest.fn() };
  let screen;
  await act(async () => {
    screen = create(<LogVisitScreen navigation={navigation} />);
  });
  const submit = () => screen.root.findByType(Button).props.onPress();
  await act(submit);
  expect(add).not.toHaveBeenCalled();
  const shop = () => screen.root.findAllByType(TextInput)[0];
  act(() => {
    shop().props.onChangeText('  Market  ');
    screen.root
      .findAllByProps({ accessibilityRole: 'radio' })[0]
      .props.onPress();
  });
  await act(submit);
  expect(alert).toHaveBeenCalled();
  expect(shop().props.value).toBe('  Market  ');
  expect(add).toHaveBeenCalledWith({
    shop: 'Market',
    outcome: 'Order placed',
    note: '',
  });
  let finish;
  add.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  await act(async () => {
    const saving = submit();
    await submit();
    expect(navigation.goBack).not.toHaveBeenCalled();
    finish();
    await saving;
  });
  expect(add).toHaveBeenCalledTimes(2);
  expect(navigation.goBack).toHaveBeenCalledTimes(1);
  alert.mockRestore();
  act(() => screen.unmount());
});
