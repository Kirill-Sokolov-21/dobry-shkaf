import { useServerFavoriteIds } from '../../../shared/lib/useServerFavoriteIds.ts';
import { getFavorites, setFavorite } from '../api.ts';

async function fetchIds() {
  return (await getFavorites()).map((listing) => listing.id);
}

/** Избранные объявления текущего пользователя (хранятся на сервере) */
export function useListingFavorites() {
  const { ids, isIncluded, toggleId } = useServerFavoriteIds('favorite-listings', fetchIds, setFavorite);
  return { favoriteIds: ids, isFavorite: isIncluded, toggleFavorite: toggleId };
}
