import { useEffect, type ComponentType } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Splash } from './screens/Splash';
import { Welcome } from './screens/Welcome';
import { SignUp } from './screens/SignUp';
import { VerifyPhone } from './screens/VerifyPhone';
import { VerifyOtp } from './screens/VerifyOtp';
import { Login } from './screens/Login';
import { ForgotPassword } from './screens/ForgotPassword';
import { VerifyRecovery } from './screens/VerifyRecovery';
import { ResetPassword } from './screens/ResetPassword';
import { Home } from './screens/Home';
import { Sabi } from './screens/Sabi';
import { ProviderProfile } from './screens/ProviderProfile';
import { RequestService } from './screens/RequestService';
import { RequestDetails } from './screens/RequestDetails';
import { Payment } from './screens/Payment';
import { PaymentSuccess } from './screens/PaymentSuccess';
import { SearchResults } from './screens/SearchResults';
import { MyJobs } from './screens/MyJobs';
import { Notifications } from './screens/Notifications';
import { AdminOverview, AdminVerification, AdminDisputes, AdminRequests, AdminTransactions } from './screens/Admin';
import { JoinCategory, JoinId, JoinStatus } from './screens/ProviderSetup';
import { Toaster } from './lib/toast';

const ROUTES: Array<{ path: string; element: ComponentType }> = [
  { path: '/', element: Splash },
  { path: '/welcome', element: Welcome },
  { path: '/signup', element: SignUp },
  { path: '/verify-phone', element: VerifyPhone },
  { path: '/verify-otp', element: VerifyOtp },
  { path: '/login', element: Login },
  { path: '/forgot-password', element: ForgotPassword },
  { path: '/verify-recovery', element: VerifyRecovery },
  { path: '/reset-password', element: ResetPassword },
  { path: '/reset-password/:token', element: ResetPassword },
  { path: '/home', element: Home },
  { path: '/sabi', element: Sabi },
  { path: '/provider/:id', element: ProviderProfile },
  { path: '/provider/:id/request', element: RequestService },
  { path: '/requests/:id', element: RequestDetails },
  { path: '/requests/:id/pay', element: Payment },
  { path: '/requests/:id/paid', element: PaymentSuccess },
  { path: '/search', element: SearchResults },
  { path: '/jobs', element: MyJobs },
  { path: '/notifications', element: Notifications },
  { path: '/admin', element: AdminOverview },
  { path: '/admin/verification', element: AdminVerification },
  { path: '/admin/disputes', element: AdminDisputes },
  { path: '/admin/requests', element: AdminRequests },
  { path: '/admin/transactions', element: AdminTransactions },
  { path: '/join/category', element: JoinCategory },
  { path: '/join/id', element: JoinId },
  { path: '/join/status', element: JoinStatus },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {ROUTES.map(({ path, element: Screen }) => (
          <Route key={path} path={path} element={<Screen />} />
        ))}
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
