/**
 * Formats a numeric value as Indian Rupees (₹), matching ABES Cloud rate card.
 */
export function formatINR(amount, { decimals = 0 } = {}) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(numeric);
}

/**
 * Formats a number with Indian thousands separators.
 */
export function formatNumber(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0';
  return new Intl.NumberFormat('en-IN').format(numeric);
}

/**
 * Formats a percentage value cleanly (e.g. 64.5%).
 */
export function formatPercent(value, decimals = 1) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0%';
  return `${numeric.toFixed(decimals)}%`;
}

/**
 * Formats an ISO timestamp into a concise readable date.
 */
export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Extracts a clean user-facing error message from an Axios error response.
 */
export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (data?.error?.details && Array.isArray(data.error.details) && data.error.details.length > 0) {
    return data.error.details.join(' ');
  }
  if (data?.error?.message) {
    return data.error.message;
  }
  if (error?.message === 'Network Error') {
    return 'Cannot reach the CloudWise backend API. Ensure the server is running.';
  }
  return error?.message || fallback;
}
