import { useCallback, useEffect, useState } from 'react';
import { getApiError } from '../services/api';

export function useAsync(fn, deps = [], options = { immediate: true }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(options.immediate));
  const [error, setError] = useState('');

  const execute = useCallback(async (...args) => {
    setLoading(true);
    setError('');
    try {
      const result = await fn(...args);
      setData(result);
      return result;
    } catch (err) {
      const message = getApiError(err);
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, deps);

  useEffect(() => {
    if (options.immediate) execute();
  }, [execute, options.immediate]);

  return { data, setData, loading, error, setError, execute };
}
