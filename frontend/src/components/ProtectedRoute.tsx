import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { getStoredAdminToken } from '../services/api';

export const ProtectedRoute: React.FC = () => {
  const token = getStoredAdminToken();
  if (!token) {
    return <Navigate to="/admin/login" replace />;
  }
  return <Outlet />;
};
