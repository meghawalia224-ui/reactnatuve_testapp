import { s } from '../styles/commonStyles';
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppState,
  ActivityIndicator,
  View,
  Text,
  Button,
  Alert,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import {
  initializeDatabase,
  save,
  snapshot,
  queue,
  retry,
  nextDue,
  recordReceipt,
} from '../database/database';
import { createWorker, mockSend } from '../services/syncService';

const VisitContext = createContext(null);
export function useVisits() {
  return useContext(VisitContext);
}

export function VisitProvider({ children }) {
  const [state, setState] = useState(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let mounted = true;
    let active = AppState.currentState !== 'background';
    let online = false;
    let current = null;
    let saved = false;
    let wake, hide, unsubscribe;
    let version = 0;
    let running = false;
    let requested = false;

    async function update() {
      const read = ++version;
      try {
        const data = await snapshot();
        if (mounted && read === version) {
          setState({ ...data, current, online, saved, add, refresh });
        }
      } catch {
        if (mounted) setError(true);
      }
    }

    const enabled = () => mounted && active && online;
    const worker = createWorker(
      queue,
      row => mockSend(row, enabled, recordReceipt),
      enabled,
      id => {
        current = id;
        update();
      },
    );

    // A save or reconnect during a database read must trigger another pass.
    async function tick() {
      clearTimeout(wake);
      if (!enabled()) return;
      if (running) {
        requested = true;
        return;
      }
      running = true;
      try {
        do {
          requested = false;
          await worker();
          const due = await nextDue();
          if (enabled() && !requested && due !== undefined) {
            wake = setTimeout(tick, Math.max(0, due - Date.now()));
          }
        } while (requested && enabled());
      } catch (e) {
        console.warn('Sync paused', e);
        if (enabled()) wake = setTimeout(tick, 5000);
      } finally {
        running = false;
      }
    }

    async function refresh() {
      try {
        await retry();
        await update();
        tick();
      } catch {
        Alert.alert('Could not retry', 'Please try again.');
      }
    }

    async function add(entry) {
      await save(entry);
      saved = true;
      clearTimeout(hide);
      hide = setTimeout(() => {
        saved = false;
        update();
      }, 3000);
      await update();
      tick();
    }

    async function start() {
      await initializeDatabase();
      await update();
      if (!mounted) return;
      let initialized = false;
      unsubscribe = NetInfo.addEventListener(status => {
        const wasOnline = online;
        online =
          status.isConnected === true && status.isInternetReachable !== false;
        if (initialized && !wasOnline && online) refresh();
        else {
          update();
          tick();
        }
        if (status.isConnected !== null) initialized = true;
      });
    }
    start().catch(() => {
      if (mounted) setError(true);
    });
    let date = new Date().toDateString();
    const timer = setInterval(() => {
      const today = new Date().toDateString();
      if (active && date !== today && unsubscribe) {
        date = today;
        update();
      }
    }, 10000);
    const subscription = AppState.addEventListener('change', status => {
      active = status === 'active';
      if (active && unsubscribe) {
        update();
        tick();
      }
    });
    return () => {
      mounted = false;
      clearTimeout(wake);
      clearTimeout(hide);
      clearInterval(timer);
      subscription.remove();
      unsubscribe?.();
    };
  }, [attempt]);

  if (error)
    return (
      <View style={s.centered}>
        <Text>Could not load visits from this phone.</Text>
        <Button
          title="Retry"
          onPress={() => {
            setState(null);
            setError(false);
            setAttempt(attempt + 1);
          }}
        />
      </View>
    );
  if (!state) return <ActivityIndicator style={s.fill} />;
  return (
    <VisitContext.Provider value={state}>{children}</VisitContext.Provider>
  );
}
