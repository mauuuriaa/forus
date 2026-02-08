'use client';

import { Dispatch, SetStateAction } from 'react';

type AuthUser = { id: string; username: string } | null;

type HeaderProps = {
  authUser: AuthUser;
  authUsername: string;
  authPassword: string;
  authMode: 'login' | 'register';
  onAuth: () => void;
  onLogout: () => void;
  setAuthUsername: Dispatch<SetStateAction<string>>;
  setAuthPassword: Dispatch<SetStateAction<string>>;
  toggleAuthMode: () => void;
  brandLabel?: string;
};

export const Header = ({
  authUser,
  authUsername,
  authPassword,
  authMode,
  onAuth,
  onLogout,
  setAuthUsername,
  setAuthPassword,
  toggleAuthMode,
  brandLabel = 'AI-ассистент',
}: HeaderProps) => {
  // Скрываем header полностью, так как основной заголовок теперь в Sidebar
  return null;
};
