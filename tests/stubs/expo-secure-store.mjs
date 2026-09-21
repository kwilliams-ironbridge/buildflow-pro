// An in-memory stand-in for the iOS keychain.
//
// The point of this stub is not speed. It is that a test can ask it what is
// still in there. The "Delete Everything" bug shipped because nothing could
// see that one key survived the wipe. Now something can.
const store = new Map();

export async function getItemAsync(key) {
  return store.has(key) ? store.get(key) : null;
}

export async function setItemAsync(key, value) {
  store.set(key, String(value));
}

export async function deleteItemAsync(key) {
  store.delete(key);
}

/** Every key currently held. The wipe test reads this. */
export function __keysForTests() {
  return [...store.keys()].sort();
}

export function __resetForTests() {
  store.clear();
}
