import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useAuth } from '../../entities/session/AuthProvider.tsx';

/**
 * Избранное, которое хранится на сервере (раньше — в localStorage браузера).
 * Сердечко переключается сразу, запрос уходит в фоне; при ошибке состояние откатывается.
 */
export function useServerFavoriteIds(
  queryKey: string,
  fetchIds: () => Promise<string[]>,
  setFavorite: (id: string, favorite: boolean) => Promise<unknown>,
) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const key = [queryKey, user?.id ?? 'guest'];

  const query = useQuery({ queryKey: key, queryFn: fetchIds, enabled: Boolean(user) });
  const ids = user ? (query.data ?? []) : [];

  const mutation = useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) => setFavorite(id, favorite),
    onMutate: async ({ id, favorite }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<string[]>(key);
      queryClient.setQueryData<string[]>(key, (current = []) =>
        favorite ? [id, ...current.filter((item) => item !== id)] : current.filter((item) => item !== id),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: [queryKey] }),
  });

  const toggleId = (id: string) => {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }
    mutation.mutate({ id, favorite: !ids.includes(id) });
  };

  return { ids, isIncluded: (id: string) => ids.includes(id), toggleId, isLoading: query.isLoading };
}
