export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly retryAfter?: number) {
    super(message);
  }
}

export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(path, { method, credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(45000) });
  let data;
  try {
    data = await response.json();
  } catch {
    if (response.ok) throw new Error('Backend belum dapat dihubungi. Periksa layanan portfolio.');
  }
  if (!response.ok) {
    const header = response.headers.get('Retry-After') ?? '';
    const seconds = /^\d+$/.test(header) ? Number(header) : NaN;
    throw new ApiError(data?.error || 'Permintaan belum berhasil.', response.status, Number.isSafeInteger(seconds) ? seconds : undefined);
  }
  return data as T;
}
