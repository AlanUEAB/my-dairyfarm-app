import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

// ProtectedRoute understands either `requireAdmin` (legacy boolean)
// or `requireRole` (string or array of allowed roles).
// - If `requireRole` provided, user role must be one of those values.
// - If `requireAdmin` is true (legacy), we require role === 'manager'.
// - If neither provided, any authenticated user is allowed.
const ProtectedRoute = ({ children, requireAdmin, requireRole }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(null);
  const location = useLocation();

  console.log('ProtectedRoute:', {
    pathname: location.pathname,
    requireAdmin,
    requireRole,
    sessionToken: sessionStorage.getItem('token'),
    sessionUser: sessionStorage.getItem('user')
  });

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    const user = sessionStorage.getItem('user');

    try {
      const userData = user ? JSON.parse(user) : null;

      let hasRequiredRole = true;

      if (requireRole) {
        const allowed = Array.isArray(requireRole) ? requireRole : [requireRole];
        hasRequiredRole = Boolean(userData && allowed.includes(userData.role));
      } else if (requireAdmin) {
        // legacy: manager acts as the admin-equivalent role
        hasRequiredRole = userData?.role === 'manager';
      }

      setIsAuthenticated(Boolean(token && userData && userData.role && hasRequiredRole));
    } catch (err) {
      console.error('Error parsing user data in ProtectedRoute:', err);
      setIsAuthenticated(false);
      sessionStorage.clear();
    }
  }, [requireAdmin, requireRole]);

  if (isAuthenticated === null) return null;

  if (!isAuthenticated) {
    sessionStorage.clear();
    return (
      <Navigate to="/login" state={{ from: location.pathname }} replace />
    );
  }

  return children;
};

export default ProtectedRoute;