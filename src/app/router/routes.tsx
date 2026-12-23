import { Navigate, type RouteObject } from 'react-router';
import App from '@/app/app';
import { ErrorElement } from '@/app/router/error-element';

const paths = [
  'settings',
  'settings/:section',
  'settings/:section/:subsection',
  'discover',
  'discover/:category',
  'discover/item/:itemId',
  'discover/collection/:collectionId',
  'discover/collection/:collectionId/:itemId',
  'discover/:category/:itemId',
  'library',
  'library/:section',
];

const hidden = <div style={{ display: 'none' }} />;

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <App />,
    errorElement: <ErrorElement />,
    children: [
      { index: true, element: hidden },
      ...paths.map((path) => ({ path, element: hidden })),
      { path: 'marketplace', element: <Navigate to="/discover" replace /> },
      { path: 'marketplace/:category', element: <Navigate to="/discover/:category" replace /> },
      {
        path: 'marketplace/:category/:itemId',
        element: <Navigate to="/discover/:category/:itemId" replace />,
      },
    ],
  },
];
