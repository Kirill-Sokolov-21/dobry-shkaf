import type { ReactNode } from 'react';
import { Alert, Button } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Navigate } from 'react-router-dom';

import {
  cancelExchange,
  confirmExchange,
  getMyExchanges,
  type Exchange,
} from '../../entities/exchange/api.ts';
import { getMyEco, getMyPoints } from '../../entities/session/api.ts';
import { ME_QUERY_KEY } from '../../entities/session/queryKeys.ts';
import { getOrCreateUserProfile } from '../../entities/user/api.ts';
import { useAuth } from '../../features/auth/model/useAuth.ts';
import { getErrorMessage } from '../../shared/api/http.ts';
import { ProfileSidebar } from '../../widgets/ProfileSidebar/ProfileSidebar.tsx';

import '../../shared/styles/account-page-container.css';
import './ProfilePage.css';
import './ProfileActivityPages.css';

const levelNames = ['', 'Новичок', 'Эко-помощник', 'Эко-хранитель', 'Эко-герой'];

const reasonNames: Record<string, string> = {
  intake: 'Сдал вещи в пункт',
  issue: 'Выдача в пункте',
  exchange: 'Обмен',
  admin: 'Начислено администратором',
};

function formatNumber(value: number, digits = 1) {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: digits });
}

/** Каркас раздела личного кабинета: боковое меню и заголовок */
function ProfileShell({
  section,
  title,
  children,
}: {
  section: 'achievements' | 'exchanges';
  title: string;
  children: ReactNode;
}) {
  const { user, isLoading, logout } = useAuth();
  const profile = useQuery({
    queryKey: ['user-profile', user?.id],
    queryFn: () => getOrCreateUserProfile(),
    enabled: Boolean(user),
  });

  if (isLoading) {
    return <div className="profile-state">Восстанавливаем авторизацию...</div>;
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!profile.data) {
    return <div className="profile-state">Загружаем данные пользователя...</div>;
  }

  return (
    <section className="profile-page account-page-container">
      <ProfileSidebar profile={profile.data} activeSection={section} onLogout={logout} />
      <div className="profile-content">
        <h2 className="profile-content__title">{title}</h2>
        {children}
      </div>
    </section>
  );
}

// --- Достижения: эко-баллы и экотрекер ----------------------------------------

export function ProfileAchievementsPage() {
  const points = useQuery({ queryKey: ['my-points'], queryFn: getMyPoints });
  const eco = useQuery({ queryKey: ['my-eco'], queryFn: getMyEco });
  const level = eco.data?.level ?? 1;

  return (
    <ProfileShell section="achievements" title="Достижения">
      <div className="activity-stats">
        <div className="activity-stat activity-stat--accent">
          <span className="activity-stat__value">{points.data?.balance ?? '—'}</span>
          <span className="activity-stat__label">эко-баллов</span>
        </div>
        <div className="activity-stat">
          <span className="activity-stat__value">{levelNames[level]}</span>
          <span className="activity-stat__label">уровень {level} из 4</span>
        </div>
        <div className="activity-stat">
          <span className="activity-stat__value">{formatNumber(eco.data?.textile_kg ?? 0)} кг</span>
          <span className="activity-stat__label">вещей получили вторую жизнь</span>
        </div>
        <div className="activity-stat">
          <span className="activity-stat__value">{formatNumber(eco.data?.co2_kg ?? 0)} кг</span>
          <span className="activity-stat__label">меньше выбросов CO₂</span>
        </div>
        <div className="activity-stat">
          <span className="activity-stat__value">{formatNumber(eco.data?.water_l ?? 0, 0)} л</span>
          <span className="activity-stat__label">сэкономлено воды</span>
        </div>
      </div>

      <div className="activity-block">
        <h2>История баллов</h2>
        {points.isError && <Alert severity="error">{getErrorMessage(points.error)}</Alert>}
        {points.data && points.data.history.length === 0 && (
          <p className="activity-empty">
            Баллы начисляются за сдачу вещей в <Link to="/points">пункт приёма</Link> и за вещи, отданные за баллы.
          </p>
        )}
        {points.data && points.data.history.length > 0 && (
          <ul className="activity-list">
            {points.data.history.map((operation, index) => (
              <li key={`${operation.created_at}-${index}`} className="activity-points">
                <span>
                  {reasonNames[operation.reason] ?? operation.reason}
                  <span className="activity-exchange__meta">
                    {' '}
                    · {new Date(operation.created_at).toLocaleDateString('ru-RU')}
                  </span>
                </span>
                <span className={operation.amount > 0 ? 'activity-points__plus' : 'activity-points__minus'}>
                  {operation.amount > 0 ? '+' : ''}
                  {operation.amount}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProfileShell>
  );
}

// --- История обмена ------------------------------------------------------------

function ExchangeRow({ exchange, userId }: { exchange: Exchange; userId: number }) {
  const queryClient = useQueryClient();
  const iAmGiver = exchange.giver_id === userId;
  const partner = iAmGiver ? exchange.receiver_name : exchange.giver_name;
  const iConfirmed = iAmGiver ? exchange.confirmed_by_giver : exchange.confirmed_by_receiver;
  const partnerConfirmed = iAmGiver ? exchange.confirmed_by_receiver : exchange.confirmed_by_giver;

  const refresh = () =>
    Promise.all(
      [['my-exchanges'], ['my-listings'], ['my-points'], ['my-eco'], ['listings'], ME_QUERY_KEY].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );

  const confirmMutation = useMutation({ mutationFn: () => confirmExchange(exchange.id), onSuccess: refresh });
  const cancelMutation = useMutation({ mutationFn: () => cancelExchange(exchange.id), onSuccess: refresh });
  const error = confirmMutation.error ?? cancelMutation.error;
  const busy = confirmMutation.isPending || cancelMutation.isPending;

  let statusText = 'Ждём подтверждения от обоих';
  if (exchange.status === 'completed') statusText = 'Обмен завершён';
  else if (exchange.status === 'cancelled') statusText = 'Обмен отменён';
  else if (iConfirmed) statusText = `Вы подтвердили, ждём: ${partner}`;
  else if (partnerConfirmed) statusText = `${partner} уже подтвердил(а) — осталось вам`;

  return (
    <li className={`activity-exchange activity-exchange--${exchange.status}`}>
      <div className="activity-exchange__main">
        <Link to={`/listings/${exchange.listing_id}`} className="activity-exchange__title">
          {exchange.listing_title}
        </Link>
        <span className="activity-exchange__meta">
          {iAmGiver ? `Вы отдаёте → ${partner}` : `Вы получаете от ${partner}`}
          {exchange.price_points ? ` · ${exchange.price_points} баллов` : ''}
        </span>
        <span className="activity-exchange__status">{statusText}</span>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{getErrorMessage(error)}</Alert>}
      </div>

      {exchange.status === 'in_progress' && (
        <div className="activity-exchange__actions">
          {!iConfirmed && (
            <Button variant="contained" size="small" disabled={busy} onClick={() => confirmMutation.mutate()}>
              {iAmGiver ? 'Я передал вещь' : 'Я получил вещь'}
            </Button>
          )}
          <Button size="small" color="inherit" disabled={busy} onClick={() => cancelMutation.mutate()}>
            Отменить
          </Button>
        </div>
      )}
    </li>
  );
}

export function ProfileExchangesPage() {
  const { user } = useAuth();
  const exchanges = useQuery({ queryKey: ['my-exchanges'], queryFn: getMyExchanges });
  const open = (exchanges.data ?? []).filter((item) => item.status === 'in_progress');
  const past = (exchanges.data ?? []).filter((item) => item.status !== 'in_progress');
  const userId = Number(user?.id);

  return (
    <ProfileShell section="exchanges" title="История обмена">
      <div className="activity-block">
        <p className="activity-empty">
          Обмен завершается, когда передачу подтвердили обе стороны. Тогда же переходят эко-баллы.
        </p>
        {exchanges.isPending && <p>Загружаем...</p>}
        {exchanges.isError && <Alert severity="error">{getErrorMessage(exchanges.error)}</Alert>}
        {exchanges.data && exchanges.data.length === 0 && (
          <p className="activity-empty">
            Пока нет обменов. Найдите вещь в <Link to="/listings">каталоге</Link> и нажмите «Хочу забрать».
          </p>
        )}
        {open.length > 0 && (
          <>
            <h2>Идут сейчас</h2>
            <ul className="activity-list">
              {open.map((exchange) => (
                <ExchangeRow key={exchange.id} exchange={exchange} userId={userId} />
              ))}
            </ul>
          </>
        )}
        {past.length > 0 && (
          <>
            <h2 className="activity-block__spaced">Завершённые и отменённые</h2>
            <ul className="activity-list">
              {past.map((exchange) => (
                <ExchangeRow key={exchange.id} exchange={exchange} userId={userId} />
              ))}
            </ul>
          </>
        )}
      </div>
    </ProfileShell>
  );
}
