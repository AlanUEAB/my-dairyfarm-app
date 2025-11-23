import ManagerForgotPassword from './pages/ManagerForgotPassword';
import ForgotPasswordInfo from './pages/ForgotPasswordInfo';
import React, { useEffect } from 'react';
import { 
  createBrowserRouter, 
  RouterProvider, 
  Navigate, 
  Outlet,
  UNSAFE_DataRouterContext
} from 'react-router-dom';
import AddFarmerToShop from './pages/AddFarmerToShop';
import Login from './pages/login';
import Dashboard from './pages/dashboard';
import MilkRecords from './pages/MilkRecords';
import RecordMilk from './pages/RecordMilk';
import RegisterFarmer from './pages/RegisterFarmer';
import Farmers from './pages/Farmers';
import Payments from './pages/Payments';
import PaymentProcessing from './pages/PaymentProcessing';
import Reports from './pages/Reports';
import ShopkeeperReports from './pages/ShopkeeperReports';
import FarmerMilkRecords from './pages/FarmerMilkRecords';
import ShopkeeperMilkRecords from './pages/ShopkeeperMilkRecords';
import PaymentConfirmations from './pages/PaymentConfirmations';
import RegisterManager from './pages/RegisterManager';
import ManagerSetup from './pages/ManagerSetup';
import ManagerLogin from './pages/ManagerLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import AdminReports from './pages/admin/AdminReports';
import AdminShopManagement from './pages/admin/AdminShopManagement';
import ManagerRegistration from './pages/admin/ManagerRegistration';
import AdminPaymentManagement from './pages/admin/AdminPaymentManagement';
import PaymentsQueue from './pages/admin/PaymentsQueue';
import PaymentDetail from './pages/admin/PaymentDetail';
import BulkPayments from './pages/admin/BulkPayments';
import PaymentHistory from './pages/admin/PaymentHistory';
import FarmerRegistrations from './pages/admin/FarmerRegistrations';
import ManagerSuggestions from './pages/admin/ManagerSuggestions';
import MySuggestions from './pages/MySuggestions';
import UnifiedRegistration from './pages/admin/UnifiedRegistration';
import './styles.css';
import Header from './components/header';
import ProtectedRoute from './components/ProtectedRoute';
import AuthContext from './context/AuthContext';

// Check and clear invalid session data
const validateSession = () => {
  try {
    const token = sessionStorage.getItem('token');
    const user = JSON.parse(sessionStorage.getItem('user') || 'null');
    
    if (!token || !user || !user.role) {
      sessionStorage.clear();
      return false;
    }
    return true;
  } catch (err) {
    sessionStorage.clear();
    return false;
  }
};

function RootLayout() {
  useEffect(() => {
    validateSession();
  }, []);

  return (
    <>
      <Header />
      <main>
        <Outlet />
      </main>
    </>
  );
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
        { path: 'forgot-password', element: <ForgotPasswordInfo /> },
        { path: 'manager-forgot-password', element: <ManagerForgotPassword /> },
        { path: '/admin/add-farmer-to-shop', element: <AddFarmerToShop /> },
      { index: true, element: <Navigate to="/login" replace /> },
      { path: 'login', element: <Login /> },
      { path: 'register-manager', element: <RegisterManager /> },
      { path: 'setup-manager', element: <ManagerSetup /> },
      { path: 'manager-login', element: <ManagerLogin /> },
      { path: 'dashboard', element: <ProtectedRoute><Dashboard /></ProtectedRoute> },
      { path: 'milk', element: <ProtectedRoute><MilkRecords /></ProtectedRoute> },
      { path: 'milk/record', element: <ProtectedRoute><RecordMilk /></ProtectedRoute> },
      { path: 'farmers', element: <ProtectedRoute><Farmers /></ProtectedRoute> },
      { path: 'farmers/register', element: <ProtectedRoute><RegisterFarmer /></ProtectedRoute> },
      { path: 'payments', element: <ProtectedRoute><Payments /></ProtectedRoute> },
      { path: 'payments/confirm', element: <ProtectedRoute><PaymentConfirmations /></ProtectedRoute> },
      { path: 'shopkeeper/reports', element: <ProtectedRoute><ShopkeeperReports /></ProtectedRoute> },
      { path: 'reports', element: <ProtectedRoute><Reports /></ProtectedRoute> },
      { path: 'milk/records', element: <ProtectedRoute><FarmerMilkRecords /></ProtectedRoute> },
  { path: 'milk/recorded', element: <ProtectedRoute><ShopkeeperMilkRecords /></ProtectedRoute> },
  { path: 'my-suggestions', element: <ProtectedRoute><MySuggestions /></ProtectedRoute> },
      { path: 'admin', element: <ProtectedRoute requireAdmin><AdminDashboard /></ProtectedRoute> },
      { path: 'admin/users', element: <ProtectedRoute requireAdmin><UserManagement /></ProtectedRoute> },
  { path: 'admin/registrations', element: <ProtectedRoute requireAdmin><FarmerRegistrations /></ProtectedRoute> },
      { path: 'admin/reports', element: <ProtectedRoute requireAdmin><AdminReports /></ProtectedRoute> },
      { path: 'admin/shops', element: <ProtectedRoute requireAdmin><AdminShopManagement /></ProtectedRoute> },
      { path: 'admin/unified-registration', element: <ProtectedRoute requireAdmin><UnifiedRegistration /></ProtectedRoute> },
      { path: 'admin/register-manager', element: <ProtectedRoute requireAdmin><ManagerRegistration /></ProtectedRoute> },
      { path: 'admin/payments', element: <ProtectedRoute requireAdmin><PaymentsQueue /></ProtectedRoute> },
      { path: 'admin/payments/process', element: <ProtectedRoute requireAdmin><PaymentProcessing /></ProtectedRoute> },
      { path: 'admin/payments/process/:id', element: <ProtectedRoute requireAdmin><PaymentDetail /></ProtectedRoute> },
      { path: 'admin/payments/bulk', element: <ProtectedRoute requireAdmin><BulkPayments /></ProtectedRoute> },
      { path: 'admin/payments/history', element: <ProtectedRoute requireAdmin><PaymentHistory /></ProtectedRoute> }
  ,{ path: 'admin/suggestions', element: <ProtectedRoute><ManagerSuggestions /></ProtectedRoute> }
    ]
  }
], {
  future: {
    v7_startTransition: true
  }
});

function App() {
  const [authState, setAuthState] = React.useState(() => {
    const token = sessionStorage.getItem('token');
    const user = JSON.parse(sessionStorage.getItem('user') || 'null');
    return { token, user, isAuthenticated: !!(token && user && user.role) };
  });

  const login = (token, user) => {
    sessionStorage.setItem('token', token);
    sessionStorage.setItem('user', JSON.stringify(user));
    setAuthState({ token, user, isAuthenticated: true });
  };

  const logout = () => {
    sessionStorage.clear();
    setAuthState({ token: null, user: null, isAuthenticated: false });
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout }}>
      <RouterProvider router={router} />
    </AuthContext.Provider>
  );
}

export default App;