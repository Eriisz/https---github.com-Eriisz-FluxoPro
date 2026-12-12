import assert from 'node:assert/strict';
import { loadTs } from './load-ts.mjs';

// Ambiente web/SSR simulado: sem window.Capacitor, tudo degrada sem erro.
delete globalThis.window;
const native = loadTs(new URL('../src/lib/native.ts', import.meta.url));

assert.equal(native.isNative(), false);
assert.equal(native.nativePlatform(), 'web');
await native.initNativeShell();
await native.hapticTap();
assert.equal(await native.isOnline(), true);
assert.equal(await native.scheduleDueReminders([
  { id: 1, title: 'Conta', body: 'Vence amanhã', at: new Date(Date.now() + 86400000).toISOString() },
]), 0);
assert.equal(await native.registerPush(), null);
assert.equal(await native.biometricAvailable(), false);
assert.equal(await native.verifyBiometric(), false);
assert.equal(await native.captureReceiptPhoto(), null);
assert.equal(await native.shareText('FluxoPro', 'teste'), false);
const cleanup = await native.listenNativeNavigation({ onDeepLink: () => undefined });
cleanup();

// Ambiente nativo mockado: detecção reconhece Android sem carregar plugins.
globalThis.window = {
  Capacitor: {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
  },
};
assert.equal(native.isNative(), true);
assert.equal(native.nativePlatform(), 'android');
delete globalThis.window;
assert.equal(native.isNative(), false);

console.log('Native bridge simulations passed: web/SSR degrada sem erro, Android detectado.');
