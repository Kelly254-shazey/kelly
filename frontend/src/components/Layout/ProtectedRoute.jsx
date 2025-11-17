import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner';
import LoadingSpinner from '../Common/LoadingSpinner';

/* --------------------------------------------------------------- */
/*                         Protected Route Wrapper                   */
/* --------------------------------------------------------------- */
const ProtectedRoute = ({ 
  children, 
  requireAdmin = false, 
  requireSeller = false,
  redirectTo = '/login'
}) => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Redirect logic
  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated) {
      toast.error('Authentication required', {
        description: 'Please log in to continue.',
      });
      navigate(redirectTo, { replace: true });
      return;
    }

    if (requireAdmin && !['admin', 'super_admin'].includes(user?.role)) {
      toast.error('Access denied', {
        description: 'You need administrator privileges.',
      });
      navigate('/403', { replace: true });
      return;
    }

    if (requireSeller && user?.role !== 'seller' && !user?.isAdmin?.()) {
      toast.error('Seller account required', {
        description: 'You need to be a verified seller.',
      });
      navigate('/marketplace/become-seller', { replace: true });
      return;
    }
  }, [isLoading, isAuthenticated, user, requireAdmin, requireSeller, navigate, redirectTo]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-charcoal">
        <LoadingSpinner size="large" message="Checking authentication..." />
      </div>
    );
  }

  // If not authenticated or unauthorized, render nothing (redirect handled above)
  if (!isAuthenticated || 
      (requireAdmin && !['admin', 'super_admin'].includes(user?.role)) ||
      (requireSeller && user?.role !== 'seller' && !user?.isAdmin?.())
  ) {
    return null;
  }

  // Authorized: render children
  return <>{children}</>;
};

export default ProtectedRoute;