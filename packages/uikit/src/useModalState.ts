import { useCallback, useState } from 'react';

export function useBooleanModalState(initial = false) {
  const [isOpen, setIsOpen] = useState(initial);

  const open = useCallback(() => {
    setIsOpen(true);
  }, []);

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setIsOpen((current) => !current);
  }, []);

  return {
    isOpen,
    open,
    close,
    toggle,
    setIsOpen,
  };
}

export function useNullableModalState<T>(initial: T | null = null) {
  const [value, setValue] = useState<T | null>(initial);

  const clear = useCallback(() => {
    setValue(null);
  }, []);

  return {
    value,
    setValue,
    clear,
    isOpen: value !== null,
  };
}
