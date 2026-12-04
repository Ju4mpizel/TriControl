import { createBrowserRouter, Navigate } from 'react-router';
import AppLayout from './AppLayout.jsx';
import UiKitPage from '../features/uikit/UiKitPage.jsx';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <Navigate to="/ui" replace /> },
      { path: 'ui', element: <UiKitPage /> },
      { path: '*', element: <Navigate to="/ui" replace /> },
    ],
  },
]);
