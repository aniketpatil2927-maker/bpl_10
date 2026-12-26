import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getStoredAdminToken, getStoredAdminUser } from '../services/api';

export const ProtectedRoute: React.FC = () => {
  const token = getStoredAdminToken();
  const user = getStoredAdminUser();
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }
  if (user?.role === 'team_owner') {
    return <Navigate to="/team/auction" replace />;
  }
  return <Outlet />;
};
