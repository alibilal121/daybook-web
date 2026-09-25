import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import LoadingView from './LoadingView';

export default function PrivateRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <LoadingView />;
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}
