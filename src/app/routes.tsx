import { Navigate, type RouteObject } from 'react-router';
import { ForgotPasswordPage } from '../account/ForgotPasswordPage';
import { LoginPage } from '../account/LoginPage';
import { PersonalInfoPage } from '../account/PersonalInfoPage';
import { PreferencesPage } from '../account/PreferencesPage';
import { ProfilePage } from '../account/ProfilePage';
import { RegisterPage } from '../account/RegisterPage';
import { ResetPasswordPage } from '../account/ResetPasswordPage';
import { GuestOnly, RequireAuth, RequireSpace } from '../auth/guards';
import { CartPage } from '../cart/CartPage';
import { ProductPage } from '../catalogue/ProductPage';
import { RestaurantPage } from '../catalogue/RestaurantPage';
import { RestaurantsPage } from '../catalogue/RestaurantsPage';
import { CheckoutPage } from '../checkout/CheckoutPage';
import { CourierDeliveryPage } from '../courier/CourierDeliveryPage';
import { CourierHomePage } from '../courier/CourierHomePage';
import { CourierLayout } from '../courier/CourierLayout';
import { PaymentPage } from '../checkout/PaymentPage';
import { OrderPage } from '../orders/OrderPage';
import { OrdersPage } from '../orders/OrdersPage';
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
        element: <RequireSpace space="client" />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/restaurants', element: <RestaurantsPage /> },
              { path: '/restaurants/:slug', element: <RestaurantPage /> },
              {
                path: '/restaurants/:slug/plats/:productId',
                element: <ProductPage />,
              },
              { path: '/panier', element: <CartPage /> },
              { path: '/commande', element: <CheckoutPage /> },
              { path: '/commandes', element: <OrdersPage /> },
              { path: '/commandes/:orderId', element: <OrderPage /> },
              {
                path: '/commandes/:orderId/paiement',
                element: <PaymentPage />,
              },
              { path: '/profil', element: <ProfilePage /> },
              { path: '/profil/informations', element: <PersonalInfoPage /> },
              { path: '/profil/preferences', element: <PreferencesPage /> },
            ],
          },
        ],
      },
      {
        element: <RequireSpace space="courier" />,
        children: [
          {
            path: '/livreur',
            element: <CourierLayout />,
            children: [
              { index: true, element: <CourierHomePage /> },
              {
                path: 'livraisons/:deliveryId',
                element: <CourierDeliveryPage />,
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/restaurants" replace /> },
];
