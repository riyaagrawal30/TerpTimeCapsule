import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { getRecap } from '@/lib/api';
import type { Recap } from '@/lib/types';
import { getSampleRecap } from './preview-data';

export function useRecap(userId: string, preview = false) {
  const [record, setRecord] = useState<{ userId: string; preview: boolean; value: Recap } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const sample = __DEV__ && preview;
  const load = useCallback(async () => {
    const id = ++request.current;
    setError(null);
    try {
      const value = sample ? getSampleRecap(userId !== 'me') : await getRecap(userId);
      if (request.current === id) setRecord({ userId, preview: sample, value });
    } catch (reason) {
      if (request.current === id) setError(reason instanceof Error ? reason.message : 'Could not load this recap.');
    }
  }, [userId, sample]);

  useFocusEffect(useCallback(() => {
    void load();
    return () => { request.current += 1; };
  }, [load]));

  const setRecap = (value: Recap) => setRecord({ userId, preview: sample, value });
  return { recap: record?.userId === userId && record.preview === sample ? record.value : null,
    setRecap, error, retry: () => { void load(); } };
}
