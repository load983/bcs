const ROLE_LOGIN_PATHS = [
  [/^\/teacher(?:\/|$)/, '/teacher/login'],
  [/^\/admin(?:\/|$)/, '/admin/login'],
  [/^\/(?:exam\/live|exam\/result|exams(?:\/|$)|notifications|student\/guide)/, '/student/auth'],
];

export const getSessionExpiredRedirect = (pathname, search = '') => {
  const match = ROLE_LOGIN_PATHS.find(([route]) => route.test(pathname || ''));
  if (!match) return null;

  const loginPath = match[1];
  const returnTo = `${pathname || '/'}${search || ''}`;
  return `${loginPath}?sessionExpired=1&next=${encodeURIComponent(returnTo)}`;
};

export const getSafeTeacherReturnPath = (candidate) => {
  if (typeof candidate !== 'string' || !candidate.startsWith('/teacher/')) return '/teacher/dashboard';
  if (candidate.startsWith('/teacher/login') || candidate.startsWith('/teacher/register')) return '/teacher/dashboard';
  return candidate;
};
