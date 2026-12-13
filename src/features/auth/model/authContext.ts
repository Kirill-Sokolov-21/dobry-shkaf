/** Пользователь в том виде, как его ждут страницы личного кабинета (бывший мок VK-профиля) */
export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  avatar: string | null;
}

export type AuthUserUpdates = Partial<Pick<AuthUser, 'firstName' | 'lastName' | 'email'>>;

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
  updateUser: (updates: AuthUserUpdates) => void;
  logout: () => Promise<void>;
}
