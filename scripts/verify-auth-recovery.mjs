import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadTs } from './load-ts.mjs';

const auth = loadTs(new URL('../src/lib/auth-recovery.ts', import.meta.url));

// Normalização E.164 de celular brasileiro.
assert.equal(auth.normalizePhoneBR('(71) 99999-9999'), '+5571999999999');
assert.equal(auth.normalizePhoneBR('+55 71 99999-9999'), '+5571999999999');
assert.equal(auth.normalizePhoneBR('5571999999999'), '+5571999999999');
assert.equal(auth.normalizePhoneBR('71 3333-4444'), '+557133334444');
assert.equal(auth.normalizePhoneBR('99999-9999'), null);
assert.equal(auth.normalizePhoneBR('(71) 89999-9999'), null);
assert.equal(auth.normalizePhoneBR(''), null);
assert.equal(auth.isValidPhoneBR('(11) 98765-4321'), true);

// Detecção e-mail real vs celular legado.
assert.equal(auth.isValidEmail('voce@exemplo.com'), true);
assert.equal(auth.isValidEmail('71999999999@fluxopro.com'), false);
assert.equal(auth.isValidEmail('sem-arroba'), false);
assert.equal(auth.resolveLoginEmail(' Voce@Exemplo.com '), 'voce@exemplo.com');
assert.equal(auth.resolveLoginEmail('(71) 99999-9999'), '71999999999@fluxopro.com');
assert.equal(auth.isLegacyAuthEmail('71999999999@fluxopro.com'), true);
assert.equal(auth.isLegacyAuthEmail('voce@exemplo.com'), false);
assert.equal(auth.isLegacyAuthEmail(null), false);

// Mensagens genéricas não enumeram contas; SMS desligado é honesto.
assert.ok(auth.GENERIC_EMAIL_RECOVERY_MESSAGE.includes('Se houver uma conta'));
assert.ok(auth.GENERIC_SMS_RECOVERY_MESSAGE.includes('Se esse celular estiver vinculado'));
assert.equal(auth.isPhoneProviderDisabled('auth/operation-not-allowed'), true);
assert.equal(auth.isPhoneProviderDisabled('auth/billing-not-enabled'), true);
assert.equal(auth.isPhoneProviderDisabled('auth/invalid-verification-code'), false);
assert.ok(
  auth.authErrorMessage('auth/operation-not-allowed', 'recovery').includes('ainda não foi ativada'),
);
assert.ok(auth.authErrorMessage('auth/too-many-requests', 'recovery').includes('Aguarde'));
assert.ok(auth.authErrorMessage('auth/email-already-in-use', 'signup').includes('já está em uso'));

// Validação de nova senha.
assert.equal(auth.validateNewPassword('123456', '123456'), null);
assert.ok(auth.validateNewPassword('12345', '12345'));
assert.ok(auth.validateNewPassword('123456', '654321'));

// Mostrar/ocultar senha presente em todos os campos de senha do produto.
const passwordInput = readFileSync(
  new URL('../src/components/auth/PasswordInput.tsx', import.meta.url),
  'utf8',
);
assert.ok(passwordInput.includes('Eye') && passwordInput.includes('EyeOff'));
assert.ok(passwordInput.includes("aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}"));
assert.ok(passwordInput.includes('aria-pressed={visible}'));

for (const file of [
  '../src/app/login/page.tsx',
  '../src/app/signup/page.tsx',
  '../src/app/recuperar-senha/page.tsx',
  '../src/components/legal/PrivacyDataCard.tsx',
  '../src/components/settings/SecurityAccessCard.tsx',
]) {
  const source = readFileSync(new URL(file, import.meta.url), 'utf8');
  assert.ok(source.includes('PasswordInput'), `${file} deve usar PasswordInput`);
  assert.ok(!source.includes('type="password"'), `${file} não deve ter campo de senha sem olho`);
}

// Recuperação: e-mail genérico, SMS com OTP e nova senha, link no login.
const recovery = readFileSync(
  new URL('../src/app/recuperar-senha/page.tsx', import.meta.url),
  'utf8',
);
for (const needle of [
  'sendPasswordResetEmail',
  'signInWithPhoneNumber',
  'RecaptchaVerifier',
  'updatePassword',
  'GENERIC_EMAIL_RECOVERY_MESSAGE',
  'isNewUser',
]) {
  assert.ok(recovery.includes(needle), `recuperar-senha deve conter ${needle}`);
}
const login = readFileSync(new URL('../src/app/login/page.tsx', import.meta.url), 'utf8');
assert.ok(login.includes('/recuperar-senha') && login.includes('Esqueci minha senha'));
assert.ok(login.includes('resolveLoginEmail'));

const security = readFileSync(
  new URL('../src/components/settings/SecurityAccessCard.tsx', import.meta.url),
  'utf8',
);
for (const needle of ['verifyBeforeUpdateEmail', 'linkWithPhoneNumber', 'reauthenticateWithCredential']) {
  assert.ok(security.includes(needle), `SecurityAccessCard deve conter ${needle}`);
}

console.log('verify-auth-recovery: OK (E.164, legado vs e-mail, mensagens genéricas, olho na senha, recuperação e-mail/SMS)');
