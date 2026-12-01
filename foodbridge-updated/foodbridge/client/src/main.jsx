import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import { LangProvider } from './lib/i18n.jsx';
import { AuthProvider } from './lib/auth.jsx';
import { ToastProvider } from './components/Toast.jsx';
import Layout from './components/Layout.jsx';
import Protected from './components/Protected.jsx';
import { Spinner } from './components/ui.jsx';
import Home from './pages/Home.jsx';
import { Login, Register } from './pages/Auth.jsx';
import NotFound from './pages/NotFound.jsx';

// Map and chart pages load on demand to keep the first page fast on mobile data.
const Browse = lazy(() => import('./pages/Browse.jsx'));
const DonationDetail = lazy(() => import('./pages/DonationDetail.jsx'));
const NewDonation = lazy(() => import('./pages/NewDonation.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Events = lazy(() => import('./pages/Events.jsx'));
const Hotspots = lazy(() => import('./pages/Hotspots.jsx'));
const Impact = lazy(() => import('./pages/Impact.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const IdCard = lazy(() => import('./pages/IdCard.jsx'));
const Verify = lazy(() => import('./pages/Verify.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: true, staleTime: 15_000 } },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<div className="wrap"><Spinner /></div>}>
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="login" element={<Login />} />
                    <Route path="register" element={<Register />} />
                    <Route path="browse" element={<Browse />} />
                    <Route path="donations/:id" element={<DonationDetail />} />
                    <Route path="impact" element={<Impact />} />
                    <Route path="hotspots" element={<Hotspots />} />
                    <Route path="verify/:id" element={<Verify />} />
                    <Route path="donations/new" element={<Protected roles={['donor', 'operator', 'admin']}><NewDonation /></Protected>} />
                    <Route path="dashboard" element={<Protected><Dashboard /></Protected>} />
                    <Route path="events" element={<Protected><Events /></Protected>} />
                    <Route path="profile" element={<Protected><Profile /></Protected>} />
                    <Route path="id-card" element={<Protected roles={['volunteer', 'partner']}><IdCard /></Protected>} />
                    <Route path="admin" element={<Protected roles={['admin']}><Admin /></Protected>} />
                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </LangProvider>
    </QueryClientProvider>
  </StrictMode>,
);
