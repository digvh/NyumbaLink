export type LocationSource = 'gps' | 'saved' | 'manual' | 'pin' | 'city' | 'default';

export interface SmartPosition {
  lat: number;
  lng: number;
  accuracyMeters: number;
  isFinal: boolean;
}

/**
 * Two-step browser geolocation helper:
 * 1. Requests a fast rough position (Wi-Fi/cell, 4.5s timeout) so indoors devices don't fail immediately.
 * 2. In parallel, watches high-accuracy GPS for up to 8s and upgrades as soon as accuracy <= 100m (or keeps the best fix).
 */
export function acquireSmartPosition(callbacks: {
  onFix: (pos: SmartPosition) => void;
  onError?: (err: GeolocationPositionError | Error) => void;
}): () => void {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    callbacks.onError?.(new Error('Geolocation not supported'));
    return () => {};
  }

  let finished = false;
  let best: SmartPosition | null = null;
  let watchId: number | null = null;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;
  let lastError: GeolocationPositionError | null = null;
  let coarseDone = false;
  let highDone = false;

  const cleanup = () => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    if (settleTimer !== null) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
  };

  const considerFix = (coords: GeolocationCoordinates, fromHighAccuracy: boolean) => {
    if (finished) return;
    const accuracyMeters = Number.isFinite(coords.accuracy) ? Math.round(coords.accuracy) : 9999;
    const candidate: SmartPosition = {
      lat: coords.latitude,
      lng: coords.longitude,
      accuracyMeters,
      isFinal: fromHighAccuracy && accuracyMeters <= 120,
    };

    const isBetter = !best || candidate.accuracyMeters < best.accuracyMeters;
    if (isBetter) {
      best = candidate;
      callbacks.onFix(candidate);
    }

    if (candidate.isFinal) {
      finished = true;
      cleanup();
    }
  };

  const maybeFail = () => {
    if (finished || best) return;
    if (coarseDone && highDone && lastError) {
      finished = true;
      cleanup();
      callbacks.onError?.(lastError);
    }
  };

  // Step 1: Fast rough fix so slow indoor GPS still gets an initial position quickly
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      coarseDone = true;
      considerFix(pos.coords, false);
    },
    (err) => {
      coarseDone = true;
      lastError = err;
      if (err.code === err.PERMISSION_DENIED) {
        finished = true;
        cleanup();
        callbacks.onError?.(err);
        return;
      }
      maybeFail();
    },
    { enableHighAccuracy: false, timeout: 4500, maximumAge: 60000 }
  );

  // Step 2: High-accuracy GPS watch (refines rough fix within 8 seconds)
  watchId = navigator.geolocation.watchPosition(
    (pos) => {
      considerFix(pos.coords, true);
    },
    (err) => {
      highDone = true;
      lastError = err;
      if (err.code === err.PERMISSION_DENIED && !best) {
        finished = true;
        cleanup();
        callbacks.onError?.(err);
        return;
      }
      maybeFail();
    },
    { enableHighAccuracy: true, timeout: 14000, maximumAge: 0 }
  );

  // Settle after 8 seconds on the best reading we received
  settleTimer = setTimeout(() => {
    if (finished) return;
    finished = true;
    cleanup();
    if (best) {
      callbacks.onFix({ ...best, isFinal: true });
    } else if (lastError) {
      callbacks.onError?.(lastError);
    } else {
      callbacks.onError?.(new Error('Location request timed out'));
    }
  }, 8500);

  return () => {
    finished = true;
    cleanup();
  };
}
