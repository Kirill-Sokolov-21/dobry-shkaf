import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useAuth as useSession } from '../../../entities/session/AuthProvider.tsx';
import { ME_QUERY_KEY } from '../../../entities/session/queryKeys.ts';
import type { AuthContextValue } from './authContext.ts';

/**
 * Сессия для страниц личного кабинета. Источник — настоящий вход на сервере
 * (entities/session): телефон и пароль или VK ID.
 */
export function useAuth(): AuthContextValue {
  const { user, isLoading, signOut } = useSession();
  const queryClient = useQueryClient();

  const authUser = useMemo(
    () =>
      user
        ? {
            id: String(user.id),
            firstName: user.first_name,
            lastName: user.last_name ?? '',
            email: user.email,
            avatar: user.avatar_url || null,
          }
        : null,
    [user],
  );

  // Профиль на сервере уже обновлён — просто перечитываем «me»
  const updateUser = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
  }, [queryClient]);

  const logout = useCallback(async () => {
    signOut();
  }, [signOut]);

  return { user: authUser, isLoading, error: null, updateUser, logout };
}
