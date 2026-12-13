import { useServerFavoriteIds } from '../../../shared/lib/useServerFavoriteIds.ts';
import { getFavoritePointIds, setPointFavorite } from '../api.ts';

/** Избранные пункты приёма текущего пользователя (хранятся на сервере) */
export function usePointFavorites() {
  const { ids, isIncluded, toggleId } = useServerFavoriteIds(
    'favorite-points',
    getFavoritePointIds,
    setPointFavorite,
  );
  return { favoritePointIds: ids, isFavorite: isIncluded, toggleFavorite: toggleId };
}
