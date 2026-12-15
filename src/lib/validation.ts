export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;

export const MIN_PASSWORD_LENGTH = 8;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignInValues = {
  email: string;
  password: string;
};

type SignUpValues = SignInValues & {
  username: string;
};

type NewPasswordValues = {
  password: string;
  confirmation: string;
};

export function getEmailError(email: string): string | null {
  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  return null;
}

export function getSignInError({ email, password }: SignInValues): string | null {
  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  if (password.length === 0) {
    return 'Enter your password.';
  }

  return null;
}

export function getSignUpError({ email, password, username }: SignUpValues): string | null {
  if (!USERNAME_PATTERN.test(username)) {
    return 'Username: 3-20 lowercase letters, numbers or _';
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  return null;
}

export function getNewPasswordError({ password, confirmation }: NewPasswordValues): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (password !== confirmation) {
    return 'Passwords do not match.';
  }

  return null;
}
