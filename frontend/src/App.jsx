import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import { Container, Loader } from './components/ui/index.js';
import { useAuth } from './context/AuthContext.jsx';

const HomePage = lazy(() => import('./pages/HomePage.jsx'));
const TourPage = lazy(() => import('./pages/TourPage.jsx'));
const SearchPage = lazy(() => import('./pages/SearchPage.jsx'));
const PropertyPage = lazy(() => import('./pages/PropertyPage.jsx'));
const ProjectsPage = lazy(() => import('./pages/ProjectsPage.jsx'));
const ProjectPage = lazy(() => import('./pages/ProjectPage.jsx'));
const DevelopersPage = lazy(() => import('./pages/DevelopersPage.jsx'));
const DeveloperPage = lazy(() => import('./pages/DeveloperPage.jsx'));
const SellPage = lazy(() => import('./pages/SellPage.jsx'));
const AccountPage = lazy(() => import('./pages/AccountPage.jsx'));
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage.jsx'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const ServicesPage = lazy(() => import('./pages/ServicesPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export default function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isPasswordRecovery } = useAuth();
  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (isPasswordRecovery && pathname !== '/reset-password') {
      navigate('/reset-password', { replace: true });
    }
  }, [isPasswordRecovery, navigate, pathname]);

  return (
    <div className="min-h-screen bg-surface text-charcoal">
      {!isAdminRoute && <Navbar />}
      <main>
        <Suspense fallback={<Container className="flex justify-center py-20"><Loader label="Loading EstateHub…" /></Container>}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/demo" element={<TourPage />} />
            <Route path="/buy" element={<SearchPage />} />
            <Route path="/rent" element={<SearchPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/property/:id" element={<PropertyPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:id" element={<ProjectPage />} />
            <Route path="/developers" element={<DevelopersPage />} />
            <Route path="/developers/:id" element={<DeveloperPage />} />
            <Route path="/sell" element={<SellPage />} />
            <Route path="/sell/:id" element={<SellPage />} />
            <Route path="/login" element={<AccountPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin/dashboard/*" element={<RequireAuth roles={['admin']}><AdminDashboardPage /></RequireAuth>} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/dashboard/buyer" element={<RequireAuth roles={['buyer']}><DashboardPage /></RequireAuth>} />
            <Route path="/dashboard/seller" element={<RequireAuth roles={['seller']}><DashboardPage /></RequireAuth>} />
            <Route path="/dashboard/agent" element={<RequireAuth roles={['agent']}><DashboardPage /></RequireAuth>} />
            <Route path="/dashboard" element={<RequireAuth roles={['buyer', 'seller', 'agent']}><DashboardPage /></RequireAuth>} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </main>
      {!isAdminRoute && <Footer />}
    </div>
  );
}
