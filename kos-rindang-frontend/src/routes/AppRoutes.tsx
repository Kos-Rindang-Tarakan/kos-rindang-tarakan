import {
  Navigate,
  createBrowserRouter,
  RouterProvider,
} from 'react-router-dom'
import { AdminLayout } from '../layouts/AdminLayout.tsx'
import { PublicLayout } from '../layouts/PublicLayout.tsx'
import { AdminAddonsPage } from '../pages/admin/AdminAddonsPage.tsx'
import { AdminAnalyticsPage } from '../pages/admin/AdminAnalyticsPage.tsx'
import { AdminBookingsPage } from '../pages/admin/AdminBookingsPage.tsx'
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage.tsx'
import { AdminReviewsPage } from '../pages/admin/AdminReviewsPage.tsx'
import { AdminRoomsPage } from '../pages/admin/AdminRoomsPage.tsx'
import { AdminTicketsPage } from '../pages/admin/AdminTicketsPage.tsx'
import { AdminWhatsappPage } from '../pages/admin/AdminWhatsappPage.tsx'
import { CalculatorPage } from '../pages/CalculatorPage.tsx'
import { HomePage } from '../pages/HomePage.tsx'
import { LoginPage } from '../pages/LoginPage.tsx'
import { NotFoundPage } from '../pages/NotFoundPage.tsx'
import { RecommendationPage } from '../pages/RecommendationPage.tsx'
import { RoomsPage } from '../pages/RoomsPage.tsx'
import { TrackBookingPage } from '../pages/TrackBookingPage.tsx'
import { ProtectedRoute } from './ProtectedRoute.tsx'

const router = createBrowserRouter([
  {
    path: '/',
    element: <PublicLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'kamar', element: <RoomsPage /> },
      { path: 'rekomendasi', element: <RecommendationPage /> },
      { path: 'kalkulator', element: <CalculatorPage /> },
      { path: 'lacak-booking', element: <TrackBookingPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: '/login',
    element: <LoginPage />,
  },
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['ADMIN']}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <AdminOverviewPage /> },
      { path: 'bookings', element: <AdminBookingsPage /> },
      { path: 'rooms', element: <AdminRoomsPage /> },
      { path: 'addons', element: <AdminAddonsPage /> },
      { path: 'tickets', element: <AdminTicketsPage /> },
      { path: 'reviews', element: <AdminReviewsPage /> },
      { path: 'analytics', element: <AdminAnalyticsPage /> },
      { path: 'whatsapp', element: <AdminWhatsappPage /> },
      { path: '*', element: <Navigate to="/admin" replace /> },
    ],
  },
])

export function AppRoutes() {
  return <RouterProvider router={router} />
}
