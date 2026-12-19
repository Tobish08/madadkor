export async function getFunctionErrorMessage(error: unknown, fallback = 'The request could not be completed.') {
  const detail = error as { message?: unknown; context?: unknown } | null;
  const response = detail?.context as { clone?: () => { json?: () => Promise<unknown> } } | undefined;
  if (response && typeof response.clone === 'function') {
    try {
      const payload = await response.clone().json?.();
      if (payload && typeof payload === 'object' && 'error' in payload) {
        const message = (payload as { error?: unknown }).error;
        if (typeof message === 'string' && message.trim()) return message;
      }
    } catch { /* Keep the SDK message when the response body isn't JSON. */ }
  }
  return typeof detail?.message === 'string' && detail.message ? detail.message : fallback;
}
