import { createBrowserRouter, Navigate } from 'react-router';
import AppLayout from './AppLayout.jsx';
import RequireSession from './RequireSession.jsx';
import LoginPage from '../features/auth/LoginPage.jsx';
import MyEventsPage from '../features/events/MyEventsPage.jsx';
import StagePage from '../features/events/StagePage.jsx';
import RacePickerPage from '../features/events/RacePickerPage.jsx';
import SwimShellPage from '../features/swim/SwimShellPage.jsx';
import AdminPlaceholderPage from '../features/admin/AdminPlaceholderPage.jsx';
import UiKitPage from '../features/uikit/UiKitPage.jsx';

export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <LoginPage /> },
      { path: 'ui', element: <UiKitPage /> },
      {
        element: <RequireSession />,
        children: [
          { path: 'eventos', element: <MyEventsPage /> },
          { path: 'eventos/:eventId', element: <StagePage /> },
          { path: 'eventos/:eventId/natacion', element: <RacePickerPage /> },
          { path: 'natacion/:raceId/:tab', element: <SwimShellPage /> },
          { path: 'natacion/:raceId', element: <Navigate to="carril" replace /> },
          { path: 'admin/:eventId', element: <AdminPlaceholderPage /> },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);
