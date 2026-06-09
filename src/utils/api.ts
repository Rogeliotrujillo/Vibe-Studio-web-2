/**
 * Dynamic resolution of API URLs.
 * Defaults to relative paths (needed for monolithic/container hosting),
 * but supports an external host if `VITE_API_URL` is configured in environments like Netlify.
 */
export const getApiUrl = (path: string): string => {
  const baseUrl = (import.meta as any).env?.VITE_API_URL || '';
  const cleanBase = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
};
