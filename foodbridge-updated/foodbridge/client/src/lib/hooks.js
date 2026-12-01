import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from './api.js';
import { useToast } from '../components/Toast.jsx';

/** Current time, refreshed on an interval so countdowns stay live. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** POST/PATCH helper that shows errors as toasts and refreshes listed queries on success. */
export function useAction(path, { method = 'POST', invalidate = [], success, onSuccess } = {}) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: (body) => api(typeof path === 'function' ? path(body) : path, { method, body }),
    onSuccess: (data, vars) => {
      invalidate.forEach((key) => qc.invalidateQueries({ queryKey: key }));
      if (success) toast(typeof success === 'function' ? success(data) : success);
      onSuccess?.(data, vars);
    },
    onError: (err) => toast(err.message, 'error'),
  });
}

/** Browser geolocation as a promise. */
export const locate = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Your browser cannot share its location.'));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }),
      () => reject(new Error('Location permission was denied. Tap the map to set the place instead.')),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  });
