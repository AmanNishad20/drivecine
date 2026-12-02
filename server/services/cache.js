import NodeCache from 'node-cache';

const cache = new NodeCache({
  stdTTL: 60,
  checkperiod: 120,
  useClones: false,
});

export function cacheGet(key) {
  return cache.get(key);
}

export function cacheSet(key, value, ttl) {
  cache.set(key, value, ttl);
}

export function cacheDel(key) {
  cache.del(key);
}

export function cacheStats() {
  return cache.getStats();
}

export function cacheKeys() {
  return cache.keys();
}
