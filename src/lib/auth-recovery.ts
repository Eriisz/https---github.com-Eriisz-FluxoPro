/**
 * Identidade e recuperação de acesso do FluxoPro.
 *
 * Contas antigas foram criadas com e-mail fictício `${celular}@fluxopro.com`
 * (login celular + senha). Contas novas usam e-mail real no Firebase Auth e
 * guardam o celular no perfil. O login aceita os dois: identificador com "@"
 * é e-mail real; só dígitos é celular de conta antiga (compatibilidade).
 */

export const LEGACY_EMAIL_DOMAIN = 'fluxopro.com';
export const PRODUCTION_URL = 'https://https-githubcom-eriisz-fluxopro.vercel.app';

export const GENERIC_EMAIL_RECOVERY_MESSAGE =
  'Se houver uma conta com esse e-mail, enviamos um link para redefinir a senha. Confira também a caixa de spam.';
export const GENERIC_SMS_RECOVERY_MESSAGE =
  'Se esse celular estiver vinculado a uma conta, você receberá um código por SMS.';
export const SMS_NOT_ENABLED_MESSAGE =
  'A recuperação por SMS ainda não foi ativada neste projeto. Use a recuperação por e-mail ou fale com o suporte.';
export const TOO_MANY_REQUESTS_MESSAGE =
  'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isEmailIdentifier(value: string): boolean {
  return value.trim().includes('@');
}

export function isValidEmail(value: string): boolean {
  const email = value.trim().toLowerCase();
  if (email.endsWith(`@${LEGACY_EMAIL_DOMAIN}`)) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/** E-mail fictício das contas antigas (login por celular). */
export function legacyEmailForPhone(phone: string): string {
  return `${onlyDigits(phone)}@${LEGACY_EMAIL_DOMAIN}`;
}

export function isLegacyAuthEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(`@${LEGACY_EMAIL_DOMAIN}`);
}

/**
 * Resolve o identificador digitado no login para o e-mail do Firebase Auth.
 * Com "@": e-mail real. Sem "@": celular de conta antiga (e-mail fictício).
 */
export function resolveLoginEmail(identifier: string): string {
  const value = identifier.trim();
  if (isEmailIdentifier(value)) return normalizeEmail(value);
  return legacyEmailForPhone(value);
}

/**
 * Normaliza celular brasileiro para E.164 (+55DDDNUMERO).
 * Aceita com ou sem +55, com máscara. Retorna null se inválido.
 */
export function normalizePhoneBR(value: string): string | null {
  let digits = onlyDigits(value);
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    digits = digits.slice(2);
  }
  // DDD (2) + número (8 fixo ou 9 celular começando com 9)
  if (digits.length !== 10 && digits.length !== 11) return null;
  const ddd = digits.slice(0, 2);
  if (ddd.startsWith('0')) return null;
  const number = digits.slice(2);
  if (number.length === 9 && !number.startsWith('9')) return null;
  return `+55${digits}`;
}

export function isValidPhoneBR(value: string): boolean {
  return normalizePhoneBR(value) !== null;
}

export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < 6) return 'A senha deve ter pelo menos 6 caracteres.';
  if (password !== confirm) return 'As senhas não coincidem.';
  return null;
}

/** Erros do Firebase que indicam provedor SMS desligado/sem billing. */
export function isPhoneProviderDisabled(code: string | undefined): boolean {
  return (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/billing-not-enabled' ||
    code === 'auth/admin-restricted-operation'
  );
}

/** Mensagem amigável para erros de autenticação/recuperação, sem enumerar contas. */
export function authErrorMessage(code: string | undefined, context: 'login' | 'signup' | 'recovery' | 'link'): string {
  if (isPhoneProviderDisabled(code)) return SMS_NOT_ENABLED_MESSAGE;
  switch (code) {
    case 'auth/too-many-requests':
    case 'auth/quota-exceeded':
      return TOO_MANY_REQUESTS_MESSAGE;
    case 'auth/email-already-in-use':
      return context === 'signup'
        ? 'Este e-mail já está em uso. Tente fazer login ou recuperar a senha.'
        : 'Este e-mail já está vinculado a outra conta.';
    case 'auth/credential-already-in-use':
    case 'auth/account-exists-with-different-credential':
      return 'Este celular já está vinculado a outra conta.';
    case 'auth/invalid-email':
      return 'Informe um e-mail válido.';
    case 'auth/invalid-phone-number':
    case 'auth/missing-phone-number':
      return 'Informe um celular brasileiro válido com DDD.';
    case 'auth/invalid-verification-code':
      return 'Código inválido. Confira os 6 dígitos e tente de novo.';
    case 'auth/code-expired':
    case 'auth/session-expired':
      return 'O código expirou. Solicite um novo código.';
    case 'auth/weak-password':
      return 'A senha é muito fraca. Ela deve ter pelo menos 6 caracteres.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
      return context === 'login'
        ? 'E-mail/celular ou senha inválidos.'
        : 'Senha atual incorreta. Confira e tente de novo.';
    case 'auth/requires-recent-login':
      return 'Por segurança, saia da conta, entre novamente e repita a operação logo em seguida.';
    case 'auth/captcha-check-failed':
    case 'auth/invalid-app-credential':
    case 'auth/missing-app-credential':
      return 'A verificação de segurança falhou neste aparelho. Tente concluir pelo navegador, no site do FluxoPro.';
    case 'auth/network-request-failed':
      return 'Falha de conexão. Verifique sua internet e tente novamente.';
    default:
      return 'Não foi possível concluir agora. Tente novamente em instantes.';
  }
}
