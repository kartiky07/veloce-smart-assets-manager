import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Catalog from './pages/Catalog';
import MyBookings from './pages/MyBookings';
import AdminDashboard from './pages/AdminDashboard';

function AppContent() {
  const { user, loading, activePage } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-purple-600/30 border-t-purple-600 rounded-full animate-spin"></div>
        <p className="text-slate-400 text-sm font-semibold tracking-wider uppercase animate-pulse">
          Restoring Session...
        </p>
      </div>
    );
  }

  // Auth Guard
  if (!user && activePage !== 'login') {
    return <Login />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {user && <Navbar />}
      
      <main className="flex-grow">
        {activePage === 'login' && <Login />}
        {activePage === 'catalog' && <Catalog />}
        {activePage === 'my-bookings' && <MyBookings />}
        {activePage === 'admin-dashboard' && <AdminDashboard />}
      </main>

      {/* Footer */}
      {user && (
        <footer className="py-6 border-t border-slate-900 bg-slate-950/80 text-center text-xs text-slate-500 font-semibold tracking-wide">
          <p>© 2026 Veloce Asset Allocation Platform. All rights reserved.</p>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
