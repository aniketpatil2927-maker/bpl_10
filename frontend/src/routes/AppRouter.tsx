import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../components/ProtectedRoute';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { DashboardPage } from '../pages/admin/DashboardPage';
import { DocumentsPage } from '../pages/admin/DocumentsPage';
import { RegistrationDetailPage } from '../pages/admin/RegistrationDetailPage';
import { RegistrationsPage } from '../pages/admin/RegistrationsPage';
import { ReportsPage } from '../pages/admin/ReportsPage';
import { SettingsPage } from '../pages/admin/SettingsPage';
import { TeamsPage } from '../pages/admin/TeamsPage';
import { AuctionDashboardPage } from '../pages/auction/AuctionDashboardPage';
import { AuctionPoolPage } from '../pages/auction/AuctionPoolPage';
import { AuctionReportsPage } from '../pages/auction/AuctionReportsPage';
import { AuctionSetupPage } from '../pages/auction/AuctionSetupPage';
import { BidHistoryPage } from '../pages/auction/BidHistoryPage';
import { IconPlayerSelectionPage } from '../pages/auction/IconPlayerSelectionPage';
import { LiveAuctionPage } from '../pages/auction/LiveAuctionPage';
import { PublicLiveAuctionPage } from '../pages/auction/PublicLiveAuctionPage';
import { SoldPlayersPage } from '../pages/auction/SoldPlayersPage';
import { TeamOwnerAuctionPage } from '../pages/auction/TeamOwnerAuctionPage';
import { TeamOwnerLoginPage } from '../pages/auction/TeamOwnerLoginPage';
import { TeamSquadsPage } from '../pages/auction/TeamSquadsPage';
import { UnsoldPlayersPage } from '../pages/auction/UnsoldPlayersPage';
import { RegisterPage } from '../pages/public/RegisterPage';

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Experience */}
        <Route path="/" element={<Navigate to="/register" replace />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/auction/live" element={<PublicLiveAuctionPage />} />

        {/* Team Owner Auction Experience */}
        <Route path="/team/login" element={<TeamOwnerLoginPage />} />
        <Route path="/team/auction" element={<TeamOwnerAuctionPage />} />

        {/* Admin Auth */}
        <Route path="/admin/login" element={<AdminLoginPage />} />

        {/* Protected Admin Experience */}
        <Route path="/admin" element={<ProtectedRoute />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="registrations" element={<RegistrationsPage />} />
            <Route path="registrations/:id" element={<RegistrationDetailPage />} />
            <Route path="teams" element={<TeamsPage />} />
            <Route path="documents" element={<DocumentsPage />} />
            <Route path="documents/:id" element={<DocumentsPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="settings" element={<SettingsPage />} />

            {/* Admin Auction Routes */}
            <Route path="auction" element={<AuctionDashboardPage />} />
            <Route path="auction/setup" element={<AuctionSetupPage />} />
            <Route path="auction/icon-players" element={<IconPlayerSelectionPage />} />
            <Route path="auction/icon-live" element={<LiveAuctionPage mode="icon" />} />
            <Route path="auction/pool" element={<AuctionPoolPage />} />
            <Route path="auction/live" element={<Navigate to="/admin/auction/icon-live" replace />} />
            <Route path="auction/sold" element={<SoldPlayersPage />} />
            <Route path="auction/unsold" element={<UnsoldPlayersPage />} />
            <Route path="auction/bid-history" element={<BidHistoryPage />} />
            <Route path="auction/team-squads" element={<TeamSquadsPage />} />
            <Route path="auction/reports" element={<AuctionReportsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/register" replace />} />
      </Routes>
    </BrowserRouter>
  );
};
