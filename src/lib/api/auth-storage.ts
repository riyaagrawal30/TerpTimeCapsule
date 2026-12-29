// Where the login is saved on phones: expo-sqlite's localStorage. Owner: Theeksha.
// The web version uses auth-storage.web.ts instead (the browser's own storage).
import 'expo-sqlite/localStorage/install';

export const authStorage = globalThis.localStorage;
