/**
 * Профиль участника для раздела «Мои данные».
 * Данные хранятся на сервере: GET/PATCH /me, почта — PUT /me/email (с письмом-подтверждением).
 */
import { http } from '../../shared/api/http.ts';
import type { User } from '../session/types.ts';
import type { UpdateUserProfileDto, UserProfile, UserProfileSeed } from './types.ts';

function toProfile(user: User): UserProfile {
  return {
    id: String(user.id),
    vkId: user.vk_id ?? '',
    firstName: user.first_name,
    lastName: user.last_name ?? '',
    birthDate: user.birth_date ?? '',
    gender: user.gender ?? '',
    phone: user.phone ?? '',
    email: user.email ?? '',
    avatar: user.avatar_url || null,
    createdAt: '',
    updatedAt: '',
  };
}

/** Профиль текущего пользователя. seed не нужен — профиль создаётся при регистрации или входе через VK */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function getOrCreateUserProfile(_seed?: UserProfileSeed): Promise<UserProfile> {
  const response = await http.get<User>('/me');
  return toProfile(response.data);
}

export async function updateUserProfile(_id: string, data: UpdateUserProfileDto): Promise<UserProfile> {
  const response = await http.patch<User>('/me', {
    first_name: data.firstName.trim(),
    last_name: data.lastName.trim(),
    birth_date: data.birthDate || null,
    gender: data.gender,
    phone: data.phone.trim() || null,
  });
  let user = response.data;

  const email = data.email.trim().toLowerCase();
  if (email && email !== (user.email ?? '')) {
    await http.put('/me/email', { email });
    user = (await http.get<User>('/me')).data;
  }
  return toProfile(user);
}
