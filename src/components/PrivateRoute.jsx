import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import EmailConfirmationGate from './EmailConfirmationGate';
import LoadingView from './LoadingView';

export default function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingView />;
  return isAuthenticated ? <EmailConfirmationGate>{children}</EmailConfirmationGate> : <Navigate to="/login" replace />;
}
