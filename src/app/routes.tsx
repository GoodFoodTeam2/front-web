import { Navigate, type RouteObject } from 'react-router';
import { ForgotPasswordPage } from '../account/ForgotPasswordPage';
import { LoginPage } from '../account/LoginPage';
import { PersonalInfoPage } from '../account/PersonalInfoPage';
import { PreferencesPage } from '../account/PreferencesPage';
import { ProfilePage } from '../account/ProfilePage';
import { RegisterPage } from '../account/RegisterPage';
import { ResetPasswordPage } from '../account/ResetPasswordPage';
import { GuestOnly, RequireAuth } from '../auth/guards';
import { AppLayout } from './AppLayout';

export const routes: RouteObject[] = [
  {
    element: <GuestOnly />,
    children: [
      { path: '/connexion', element: <LoginPage /> },
      { path: '/inscription', element: <RegisterPage /> },
      { path: '/mot-de-passe-oublie', element: <ForgotPasswordPage /> },
    ],
  },
  { path: '/reinitialiser-mot-de-passe', element: <ResetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/profil', element: <ProfilePage /> },
          { path: '/profil/informations', element: <PersonalInfoPage /> },
          { path: '/profil/preferences', element: <PreferencesPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/profil" replace /> },
];
