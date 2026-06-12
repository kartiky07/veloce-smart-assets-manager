import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Database, LogOut, User, List, BarChart2, ShieldAlert, Bell, CheckCheck } from 'lucide-react';

export default function Navbar() {
  const { user, logout, activePage, setActivePage, notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useAuth();
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowNotifDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!user) return null;

  return (
    <nav className="glass sticky top-0 z-50 px-6 py-4 shadow-lg border-b border-slate-800">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Logo */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActivePage(user.role === 'ADMIN' ? 'admin-dashboard' : 'catalog')}>
          <div className="p-2 bg-purple-600 rounded-xl text-white shadow-md shadow-purple-500/20">
            <Database className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-extrabold text-xl bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent">
              Veloce
            </span>
            <span className="text-xs text-slate-400 block font-semibold tracking-wider">ASSET PLATFORM</span>
          </div>
        </div>

        {/* Navigation Options */}
        <div className="flex items-center space-x-1 sm:space-x-4">
          {user.role === 'CONSUMER' && (
            <>
              <button
                onClick={() => setActivePage('catalog')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  activePage === 'catalog'
                    ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-300 hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
                <span>Asset Catalog</span>
              </button>
              
              <button
                onClick={() => setActivePage('my-bookings')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  activePage === 'my-bookings'
                    ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-300 hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>My Bookings</span>
              </button>
            </>
          )}

          {user.role === 'ADMIN' && (
            <>
              <button
                onClick={() => setActivePage('admin-dashboard')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  activePage === 'admin-dashboard'
                    ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-300 hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                <span>Admin Console</span>
              </button>
              
              {/* Admins can also view the consumer catalog if they need to check stock */}
              <button
                onClick={() => setActivePage('catalog')}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  activePage === 'catalog'
                    ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                    : 'text-slate-300 hover:bg-slate-800/40 hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
                <span>Asset Catalog</span>
              </button>
            </>
          )}
        </div>

        {/* User profile & Logout */}
        <div className="flex items-center space-x-4 relative" ref={dropdownRef}>
          
          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifDropdown(!showNotifDropdown)}
              className={`p-2 rounded-xl border transition-all duration-200 relative ${
                showNotifDropdown
                  ? 'bg-purple-600/20 text-purple-400 border-purple-500/30'
                  : 'text-slate-300 hover:bg-slate-800/40 hover:text-white border-transparent'
              }`}
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-purple-600 text-[9px] font-extrabold text-white flex items-center justify-center rounded-full animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Popover */}
            {showNotifDropdown && (
              <div className="absolute right-0 mt-3 w-80 glass-card rounded-2xl border border-slate-800 p-4 shadow-2xl z-50 text-left">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
                  <h3 className="font-bold text-slate-200 text-sm">Notifications</h3>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => markAllNotificationsRead()}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-extrabold flex items-center space-x-1"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      <span>Mark all read</span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-slate-800/40 max-h-64 overflow-y-auto pr-1">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-8 font-semibold">
                      All caught up! No notifications.
                    </p>
                  ) : (
                    notifications.map((notif) => (
                      <div
                        key={notif._id}
                        onClick={() => {
                          if (!notif.read) markNotificationRead(notif._id);
                        }}
                        className={`py-3 px-2 flex items-start space-x-2.5 cursor-pointer rounded-lg transition-all ${
                          notif.read ? 'opacity-50 hover:bg-slate-800/20' : 'bg-purple-950/15 hover:bg-purple-950/25'
                        }`}
                      >
                        {/* Unread Dot */}
                        {!notif.read && (
                          <span className="w-1.5 h-1.5 rounded-full bg-purple-500 mt-1.5 flex-shrink-0"></span>
                        )}

                        <div className="flex-1 space-y-1">
                          <p className="text-xs text-slate-200 leading-normal font-medium">
                            {notif.message}
                          </p>
                          <div className="flex items-center justify-between text-[9px] text-slate-500 font-semibold uppercase tracking-wider">
                            <span className={
                              notif.type === 'APPROVAL' ? 'text-green-400' :
                              notif.type === 'REJECTION' ? 'text-red-400' :
                              notif.type === 'OVERDUE' ? 'text-pink-500 font-extrabold' :
                              notif.type === 'REQUEST' ? 'text-indigo-400 font-bold' :
                              'text-yellow-400'
                            }>
                              {notif.type}
                            </span>
                            <span>{new Date(notif.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="hidden md:flex flex-col text-right">
            <span className="text-sm font-bold text-slate-200">{user.name}</span>
            <span className="flex items-center justify-end text-xs font-semibold text-purple-400 uppercase tracking-wider space-x-1">
              {user.role === 'ADMIN' && <ShieldAlert className="w-3 h-3 text-purple-400" />}
              <span>{user.role}</span>
            </span>
          </div>

          <button
            onClick={logout}
            className="flex items-center space-x-1 px-3 py-2 rounded-lg text-sm font-semibold text-red-400 border border-red-500/20 hover:bg-red-500/10 hover:border-red-500/40 transition-all duration-200"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>

      </div>
    </nav>
  );
}
