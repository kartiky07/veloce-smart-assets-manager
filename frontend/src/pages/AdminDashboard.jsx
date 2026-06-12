import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { LayoutDashboard, Package, CheckSquare, History, Plus, Edit2, Trash2, Calendar, User, Eye, AlertTriangle, QrCode, Scan } from 'lucide-react';

export default function AdminDashboard() {
  const { apiCall } = useAuth();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'inventory', 'requests', 'logs', 'qr-scan'
  
  // States
  const [metrics, setMetrics] = useState({ activeBookings: 0, availableInventory: 0, totalCapacity: 0, overdueCheckouts: 0 });
  const [charts, setCharts] = useState({ bookingsByCategory: [], utilizationRates: [] });
  const [assets, setAssets] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Asset Form State
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState('Audio');
  const [assetDescription, setAssetDescription] = useState('');
  const [assetImageUrl, setAssetImageUrl] = useState('');
  const [assetQuantity, setAssetQuantity] = useState(1);
  const [editingAsset, setEditingAsset] = useState(null); // Asset object when editing

  // Feedback Messages
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // QR Code States
  const [qrAsset, setQrAsset] = useState(null);
  const [scannedId, setScannedId] = useState('');
  const [scannedAsset, setScannedAsset] = useState(null);
  const [scannedAssetBookings, setScannedAssetBookings] = useState([]);
  const [scanLoading, setScanLoading] = useState(false);
  const [scanError, setScanError] = useState('');

  // Handle QR Scan / Lookup
  const handleScan = async (assetId) => {
    if (!assetId || !assetId.trim()) return;
    const trimmedId = assetId.trim();
    setScannedId(trimmedId);
    setScanLoading(true);
    setScanError('');
    try {
      const assetData = await apiCall(`/assets/${trimmedId}`);
      setScannedAsset(assetData);
      
      const bookingsData = await apiCall(`/bookings?asset_id=${trimmedId}`);
      setScannedAssetBookings(bookingsData);
    } catch (err) {
      console.error('QR scan fetch failed:', err);
      setScanError(err.message || 'Failed to fetch asset. Invalid QR Code or Asset ID.');
      setScannedAsset(null);
      setScannedAssetBookings([]);
    } finally {
      setScanLoading(false);
    }
  };

  const handleScanStatusUpdate = async (bookingId, status) => {
    setActionError('');
    setActionSuccess('');
    try {
      await apiCall(`/bookings/${bookingId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      setActionSuccess(`Booking updated to ${status} successfully.`);
      
      // Refresh global states
      await fetchBookings();
      await fetchAssets();
      await fetchDashboardData();
      await fetchLogs();

      // Refresh current scan panel
      if (scannedId) {
        await handleScan(scannedId);
      }
    } catch (err) {
      setActionError(err.message || `Failed to update booking to ${status}.`);
    }
  };

  // Fetch Dashboard Analytics & Models
  const fetchDashboardData = async () => {
    try {
      const data = await apiCall('/analytics/dashboard');
      setMetrics(data.metrics);
      setCharts(data.charts);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  const fetchAssets = async () => {
    try {
      const data = await apiCall('/assets');
      setAssets(data);
    } catch (err) {
      console.error('Failed to fetch assets:', err);
    }
  };

  const fetchBookings = async () => {
    try {
      const data = await apiCall('/bookings');
      setBookings(data);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
    }
  };

  const fetchLogs = async () => {
    try {
      const data = await apiCall('/analytics/logs');
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    }
  };

  const loadAll = async () => {
    setLoading(true);
    await Promise.all([
      fetchDashboardData(),
      fetchAssets(),
      fetchBookings(),
      fetchLogs()
    ]);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Actions - Asset Management
  const handleCreateOrUpdateAsset = async (e) => {
    e.preventDefault();
    setActionError('');
    setActionSuccess('');

    try {
      if (editingAsset) {
        // Update
        await apiCall(`/assets/${editingAsset._id}`, {
          method: 'PUT',
          body: JSON.stringify({
            name: assetName,
            category: assetCategory,
            description: assetDescription,
            imageUrl: assetImageUrl,
            totalQuantity: assetQuantity
          })
        });
        setActionSuccess('Asset updated successfully.');
      } else {
        // Create
        await apiCall('/assets', {
          method: 'POST',
          body: JSON.stringify({
            name: assetName,
            category: assetCategory,
            description: assetDescription,
            imageUrl: assetImageUrl,
            totalQuantity: assetQuantity
          })
        });
        setActionSuccess('Asset created successfully.');
      }

      // Reset
      setAssetName('');
      setAssetCategory('Audio');
      setAssetDescription('');
      setAssetImageUrl('');
      setAssetQuantity(1);
      setEditingAsset(null);

      // Refresh
      await fetchAssets();
      await fetchDashboardData();
    } catch (err) {
      setActionError(err.message || 'Failed to save asset.');
    }
  };

  const startEditAsset = (asset) => {
    setEditingAsset(asset);
    setAssetName(asset.name);
    setAssetCategory(asset.category);
    setAssetDescription(asset.description || '');
    setAssetImageUrl(asset.imageUrl || '');
    setAssetQuantity(asset.totalQuantity);
    setActiveTab('inventory'); // Ensure we are on inventory view
  };

  const cancelEdit = () => {
    setEditingAsset(null);
    setAssetName('');
    setAssetCategory('Audio');
    setAssetDescription('');
    setAssetImageUrl('');
    setAssetQuantity(1);
  };

  const handleDeleteAsset = async (assetId) => {
    if (!window.confirm('Are you sure you want to delete this asset?')) return;
    setActionError('');
    setActionSuccess('');

    try {
      await apiCall(`/assets/${assetId}`, {
        method: 'DELETE'
      });
      setActionSuccess('Asset deleted.');
      await fetchAssets();
      await fetchDashboardData();
    } catch (err) {
      setActionError(err.message || 'Failed to delete asset. Ensure there are no active bookings.');
    }
  };

  // Actions - Bookings Approval
  const handleUpdateBookingStatus = async (bookingId, status) => {
    setActionError('');
    setActionSuccess('');

    try {
      await apiCall(`/bookings/${bookingId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      setActionSuccess(`Booking updated to ${status}.`);
      await fetchBookings();
      await fetchAssets();
      await fetchDashboardData();
      await fetchLogs();
    } catch (err) {
      setActionError(err.message || `Failed to update booking to ${status}.`);
    }
  };

  // Chart Custom Styling Colors
  const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#64748b'];

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      
      {/* Header */}
      <div className="mb-10 text-left">
        <h1 className="text-4xl font-extrabold text-slate-100 mb-2">Admin Console</h1>
        <p className="text-slate-400">Oversee requests, manage inventory levels, and check utilization metrics.</p>
      </div>

      {/* Action alerts */}
      {actionError && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <p>{actionError}</p>
        </div>
      )}

      {actionSuccess && (
        <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-sm flex items-center space-x-2">
          <CheckSquare className="w-5 h-5 flex-shrink-0" />
          <p>{actionSuccess}</p>
        </div>
      )}

      {/* Tabs list */}
      <div className="flex border-b border-slate-800 mb-8 space-x-2 overflow-x-auto pb-1">
        <button
          onClick={() => { setActiveTab('overview'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'overview'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Dashboard Overview</span>
        </button>

        <button
          onClick={() => { setActiveTab('inventory'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'inventory'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Inventory Manager</span>
        </button>

        <button
          onClick={() => { setActiveTab('requests'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'requests'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          <span>Approval Queue ({bookings.filter(b => b.status === 'PENDING').length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('bookings'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'bookings'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>Active Bookings ({bookings.filter(b => b.status === 'APPROVED' || b.status === 'ISSUED').length})</span>
        </button>

        <button
          onClick={() => { setActiveTab('qr-scan'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'qr-scan'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Scan className="w-4 h-4" />
          <span>QR Scan Center</span>
        </button>

        <button
          onClick={() => { setActiveTab('logs'); setActionError(''); setActionSuccess(''); }}
          className={`flex items-center space-x-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === 'logs'
              ? 'border-purple-500 text-purple-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Audit Logs</span>
        </button>
      </div>

      {/* Main Contents */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-10 h-10 border-4 border-purple-600/30 border-t-purple-600 rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm">Aggregating database models...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8 text-left">
              
              {/* Metrics Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                
                <div
                  onClick={() => { setActiveTab('bookings'); setActionError(''); setActionSuccess(''); }}
                  className="glass-card rounded-2xl p-6 border border-slate-800 cursor-pointer hover:border-purple-500/50 hover:bg-slate-900/10 transition-all text-left"
                >
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Active Reservations</span>
                  <span className="text-4xl font-extrabold text-slate-100 block mt-2">{metrics.activeBookings}</span>
                  <span className="text-[10px] text-purple-400 mt-1 block font-semibold">Approved or Issued currently</span>
                </div>

                <div
                  onClick={() => { setActiveTab('inventory'); setActionError(''); setActionSuccess(''); }}
                  className="glass-card rounded-2xl p-6 border border-slate-800 cursor-pointer hover:border-purple-500/50 hover:bg-slate-900/10 transition-all text-left"
                >
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Immediate Warehouse Stock</span>
                  <span className="text-4xl font-extrabold text-slate-100 block mt-2">{metrics.availableInventory}</span>
                  <span className="text-[10px] text-purple-400 mt-1 block font-semibold">Out of {metrics.totalCapacity} total units</span>
                </div>

                <div
                  onClick={() => { setActiveTab('bookings'); setActionError(''); setActionSuccess(''); }}
                  className="glass-card rounded-2xl p-6 border border-slate-800 cursor-pointer hover:border-pink-500/50 hover:bg-slate-900/10 transition-all text-left"
                >
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Overdue Returns</span>
                  <span className="text-4xl font-extrabold text-pink-500 block mt-2">{metrics.overdueReturns || 0}</span>
                  <span className="text-[10px] text-pink-400/80 mt-1 block font-semibold">Issued items past end date</span>
                </div>

                <div
                  onClick={() => { setActiveTab('requests'); setActionError(''); setActionSuccess(''); }}
                  className="glass-card rounded-2xl p-6 border border-slate-800 cursor-pointer hover:border-yellow-500/50 hover:bg-slate-900/10 transition-all text-left"
                >
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">Action Required</span>
                  <span className="text-4xl font-extrabold text-yellow-500 block mt-2">
                    {bookings.filter(b => b.status === 'PENDING').length}
                  </span>
                  <span className="text-[10px] text-yellow-400/85 mt-1 block font-semibold">Pending request review</span>
                </div>

              </div>

              {/* Visualizations Section */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Bar Chart - Frequently Utilized Assets */}
                <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col lg:col-span-2">
                  <h3 className="text-lg font-bold text-slate-200 mb-4">Most Frequently Utilized Assets</h3>
                  <p className="text-xs text-slate-500 mb-6">Top assets based on total reservation counts.</p>
                  <div className="h-80 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={charts.mostUtilizedAssets || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="name" stroke="#94a3b8" tickFormatter={(t) => t ? t.split(' ')[0] : ''} />
                        <YAxis allowDecimals={false} stroke="#94a3b8" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                          labelStyle={{ fontWeight: 'bold', color: '#f8fafc' }}
                        />
                        <Legend />
                        <Bar name="Reservation Count" dataKey="bookingsCount" fill="#a855f7" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Pie Chart - Overall Inventory Utilization */}
                <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col">
                  <h3 className="text-lg font-bold text-slate-200 mb-4">Inventory Utilization</h3>
                  <p className="text-xs text-slate-500 mb-6">Proportion of utilized vs available physical stock.</p>
                  <div className="h-80 w-full text-xs relative flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Allocated/Booked', value: Math.max(0, metrics.totalCapacity - metrics.availableInventory) },
                            { name: 'Available Stock', value: metrics.availableInventory }
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          <Cell fill="#ec4899" />
                          <Cell fill="#10b981" />
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                          labelStyle={{ fontWeight: 'bold', color: '#f8fafc' }}
                        />
                        <Legend verticalAlign="bottom" height={36} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-2xl font-extrabold text-slate-100">
                        {metrics.totalCapacity > 0 ? Math.round(((metrics.totalCapacity - metrics.availableInventory) / metrics.totalCapacity) * 100) : 0}%
                      </span>
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Utilized</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Row 2: Line Graph - Booking Trends & Assets Utilization Rates List */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* Line Graph - Booking Trends */}
                <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col lg:col-span-2">
                  <h3 className="text-lg font-bold text-slate-200 mb-4">Booking Velocity (Last 7 Days)</h3>
                  <p className="text-xs text-slate-500 mb-6">Daily counts of new booking requests.</p>
                  <div className="h-80 w-full text-xs">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={charts.bookingTrends || []}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                        <XAxis dataKey="date" stroke="#94a3b8" />
                        <YAxis allowDecimals={false} stroke="#94a3b8" />
                        <Tooltip
                          contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                          labelStyle={{ fontWeight: 'bold', color: '#f8fafc' }}
                        />
                        <Legend />
                        <Line type="monotone" name="New Reservations" dataKey="bookings" stroke="#3b82f6" strokeWidth={3} activeDot={{ r: 8 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* List/Bar of top assets utilization rates */}
                <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-200 mb-2">Asset Utilization Rates</h3>
                    <p className="text-xs text-slate-500 mb-6">Currently reserved capacity per item.</p>
                    
                    <div className="space-y-4">
                      {(charts.assetUtilizationRates || []).slice(0, 4).map((item, idx) => (
                        <div key={idx} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-slate-300 truncate max-w-[170px]" title={item.name}>{item.name}</span>
                            <span className="text-purple-400 font-bold">{item.utilizationRate}%</span>
                          </div>
                          <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800/80">
                            <div
                              className="bg-purple-600 h-full rounded-full"
                              style={{ width: `${item.utilizationRate}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-[10px] text-slate-500 border-t border-slate-800/60 pt-4 font-semibold tracking-wide uppercase">
                    Calculated in Real Time based on active checkouts
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* TAB 2: INVENTORY MANAGER */}
          {activeTab === 'inventory' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left">
              
              {/* Asset CRUD Form */}
              <div className="glass p-6 rounded-2xl border border-slate-800 h-fit">
                <h3 className="text-lg font-bold text-slate-200 mb-5">
                  {editingAsset ? 'Modify Asset' : 'Add New Asset'}
                </h3>
                
                <form onSubmit={handleCreateOrUpdateAsset} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase block">Asset Name</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sony FX3 Cinema Camera"
                      value={assetName}
                      onChange={(e) => setAssetName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase block">Category</label>
                    <select
                      value={assetCategory}
                      onChange={(e) => setAssetCategory(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    >
                      <option value="Audio">Audio</option>
                      <option value="Camera">Camera</option>
                      <option value="Props">Props</option>
                      <option value="Costumes">Costumes</option>
                      <option value="Lighting">Lighting</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase block">Asset Image URL</label>
                    <input
                      type="text"
                      placeholder="https://images.unsplash.com/photo-..."
                      value={assetImageUrl}
                      onChange={(e) => setAssetImageUrl(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase block">Total Capacity (Units)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 5"
                      value={assetQuantity}
                      onChange={(e) => setAssetQuantity(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-300 uppercase block">Description</label>
                    <textarea
                      placeholder="Brief details about the resource..."
                      rows="4"
                      value={assetDescription}
                      onChange={(e) => setAssetDescription(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                    />
                  </div>

                  <div className="flex space-x-3 pt-3">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-md"
                    >
                      {editingAsset ? 'Save Updates' : 'Register Asset'}
                    </button>
                    {editingAsset && (
                      <button
                        type="button"
                        onClick={cancelEdit}
                        className="py-2.5 px-4 border border-slate-800 text-slate-400 rounded-xl text-xs font-semibold hover:bg-slate-900"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                </form>
              </div>

              {/* Assets List Table */}
              <div className="lg:col-span-2 glass border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800/80 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-widest">
                        <th className="py-4 px-6">Asset Name</th>
                        <th className="py-4 px-6">Category</th>
                        <th className="py-4 px-6">Warehouse Count (Avail / Total)</th>
                        <th className="py-4 px-6">Status</th>
                        <th className="py-4 px-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-sm text-slate-300">
                      {assets.map(asset => (
                        <tr key={asset._id} className="hover:bg-slate-900/10">
                          <td className="py-4 px-6 font-semibold text-slate-200 flex items-center space-x-3">
                            <img
                              src={asset.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=100&auto=format&fit=crop'}
                              alt={asset.name}
                              className="w-8 h-8 object-cover rounded-lg border border-slate-800 bg-slate-900 flex-shrink-0"
                            />
                            <span className="truncate max-w-[150px]" title={asset.name}>{asset.name}</span>
                          </td>
                          <td className="py-4 px-6">
                            <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider bg-purple-950/20 border border-purple-900/30 px-2.5 py-1 rounded-full">
                              {asset.category}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className="font-semibold text-slate-200">
                              {asset.availableQuantity} / {asset.totalQuantity}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                              asset.status === 'Active' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                            }`}>
                              {asset.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right space-x-2">
                            <button
                              onClick={() => setQrAsset(asset)}
                              className="p-2 text-purple-400 hover:bg-purple-500/10 rounded-lg border border-transparent hover:border-purple-500/20"
                              title="Generate QR Label"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => startEditAsset(asset)}
                              className="p-2 text-indigo-400 hover:bg-indigo-500/10 rounded-lg border border-transparent hover:border-indigo-500/20"
                              title="Edit Asset"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteAsset(asset._id)}
                              className="p-2 text-red-400 hover:bg-red-500/10 rounded-lg border border-transparent hover:border-red-500/20"
                              title="Delete Asset"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: APPROVAL QUEUE */}
          {activeTab === 'requests' && (
            <div className="glass border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-left">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <th className="py-4 px-6">User</th>
                      <th className="py-4 px-6">Asset Request</th>
                      <th className="py-4 px-6">Date Range</th>
                      <th className="py-4 px-6">Qty</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Approval Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-sm text-slate-300">
                    {bookings.map(booking => {
                      const userDetails = booking.user_id || { name: 'Deleted User', email: 'N/A' };
                      const assetDetails = booking.asset_id || { name: 'Deleted Asset', category: 'N/A' };
                      const sDate = new Date(booking.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                      const eDate = new Date(booking.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

                      return (
                        <tr key={booking._id} className="hover:bg-slate-900/10">
                          
                          {/* User */}
                          <td className="py-4 px-6">
                            <div>
                              <p className="font-semibold text-slate-200">{userDetails.name}</p>
                              <span className="text-xs text-slate-500">{userDetails.email}</span>
                            </div>
                          </td>

                          {/* Asset */}
                          <td className="py-4 px-6">
                            <div>
                              <p className="font-semibold text-slate-200">{assetDetails.name}</p>
                              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                                {assetDetails.category}
                              </span>
                            </div>
                          </td>

                          {/* Dates */}
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-2 text-xs">
                              <Calendar className="w-3.5 h-3.5 text-slate-500" />
                              <span>{sDate} — {eDate}</span>
                            </div>
                          </td>

                          {/* Quantity */}
                          <td className="py-4 px-6">
                            <span className="font-semibold text-slate-200 bg-slate-900 px-2 py-1 rounded border border-slate-800">
                              {booking.quantity}
                            </span>
                          </td>

                          {/* Status */}
                          <td className="py-4 px-6">
                            <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${
                              booking.status === 'PENDING' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                              booking.status === 'APPROVED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                              booking.status === 'ISSUED' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20 animate-pulse' :
                              booking.status === 'RETURNED' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                              'bg-red-500/10 text-red-400 border-red-500/20'
                            }`}>
                              {booking.status}
                            </span>
                          </td>

                          {/* Controls */}
                          <td className="py-4 px-6 text-right space-x-2">
                            {booking.status === 'PENDING' && (
                              <>
                                <button
                                  onClick={() => handleUpdateBookingStatus(booking._id, 'APPROVED')}
                                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleUpdateBookingStatus(booking._id, 'REJECTED')}
                                  className="px-3 py-1.5 bg-red-950/30 border border-red-900/40 text-red-400 hover:bg-red-900/30 rounded-lg text-xs font-bold transition-all"
                                >
                                  Reject
                                </button>
                              </>
                            )}

                            {booking.status === 'APPROVED' && (
                              <button
                                onClick={() => handleUpdateBookingStatus(booking._id, 'ISSUED')}
                                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                              >
                                Mark Issued
                              </button>
                            )}

                            {booking.status === 'ISSUED' && (
                              <button
                                onClick={() => handleUpdateBookingStatus(booking._id, 'RETURNED')}
                                className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                              >
                                Mark Returned
                              </button>
                            )}
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: AUDIT LOGS */}
          {activeTab === 'logs' && (
            <div className="glass border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-left">
              <div className="p-6 border-b border-slate-800/80 bg-slate-900/20">
                <h3 className="text-lg font-bold text-slate-200">System Transaction Logs</h3>
                <p className="text-xs text-slate-500">Chronological history of database alterations and reservation checks.</p>
              </div>
              <div className="divide-y divide-slate-800/40 max-h-[500px] overflow-y-auto">
                {logs.length === 0 ? (
                  <div className="text-center py-10 text-slate-500 text-sm">No transaction events recorded.</div>
                ) : (
                  logs.map(log => {
                    const u = log.userId || { name: 'System' };
                    return (
                      <div key={log._id} className="p-4 hover:bg-slate-900/10 transition-all flex items-start justify-between text-xs sm:text-sm">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-300">{log.details}</p>
                          <span className="text-[10px] font-extrabold uppercase tracking-widest text-purple-400">
                            {log.action}
                          </span>
                        </div>
                        <div className="text-right flex flex-col justify-between h-full space-y-1 text-slate-500">
                          <span className="font-semibold text-slate-400">{u.name}</span>
                          <span className="text-[10px]">{new Date(log.timestamp).toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* TAB: ACTIVE BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="glass border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-left">
              <div className="p-6 border-b border-slate-800/80 bg-slate-900/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-200">Active Bookings Monitor</h3>
                  <p className="text-xs text-slate-500">Track approved reservations, checked-out assets, return deadlines, and overdue checkouts.</p>
                </div>
                <div className="flex gap-2">
                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider bg-purple-950/20 border border-purple-900/30 px-3 py-1.5 rounded-xl">
                    Active: {bookings.filter(b => b.status === 'APPROVED' || b.status === 'ISSUED').length}
                  </span>
                  <span className="text-[10px] font-bold text-pink-400 uppercase tracking-wider bg-pink-950/20 border border-pink-900/30 px-3 py-1.5 rounded-xl">
                    Overdue: {bookings.filter(b => b.status === 'ISSUED' && new Date(b.endDate) < new Date()).length}
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800/80 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-widest">
                      <th className="py-4 px-6">User (Reserved By)</th>
                      <th className="py-4 px-6">Asset Details</th>
                      <th className="py-4 px-6">Qty</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6">Return Deadline</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/40 text-sm text-slate-300">
                    {bookings.filter(b => b.status === 'APPROVED' || b.status === 'ISSUED').length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center py-10 text-slate-500 text-sm">
                          No active bookings at the moment.
                        </td>
                      </tr>
                    ) : (
                      bookings
                        .filter(b => b.status === 'APPROVED' || b.status === 'ISSUED')
                        .map(booking => {
                          const userDetails = booking.user_id || { name: 'Deleted User', email: 'N/A' };
                          const assetDetails = booking.asset_id || { name: 'Deleted Asset', category: 'N/A', imageUrl: '' };
                          const isOverdue = booking.status === 'ISSUED' && new Date(booking.endDate) < new Date();
                          const returnDateStr = new Date(booking.endDate).toLocaleString('en-US', { 
                            month: 'short', 
                            day: 'numeric', 
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          });

                          return (
                            <tr key={booking._id} className={`hover:bg-slate-900/10 ${isOverdue ? 'bg-pink-950/5' : ''}`}>
                              {/* User */}
                              <td className="py-4 px-6">
                                <div>
                                  <p className="font-semibold text-slate-200">{userDetails.name}</p>
                                  <span className="text-xs text-slate-500">{userDetails.email}</span>
                                </div>
                              </td>

                              {/* Asset */}
                              <td className="py-4 px-6 flex items-center space-x-3">
                                <img
                                  src={assetDetails.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=100&auto=format&fit=crop'}
                                  alt={assetDetails.name}
                                  className="w-8 h-8 object-cover rounded-lg border border-slate-800 bg-slate-900 flex-shrink-0"
                                />
                                <div>
                                  <p className="font-semibold text-slate-200">{assetDetails.name}</p>
                                  <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider">
                                    {assetDetails.category}
                                  </span>
                                </div>
                              </td>

                              {/* Quantity */}
                              <td className="py-4 px-6">
                                <span className="font-semibold text-slate-200 bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                                  {booking.quantity}
                                </span>
                              </td>

                              {/* Status */}
                              <td className="py-4 px-6">
                                <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${
                                  booking.status === 'APPROVED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                  booking.status === 'ISSUED' ? (isOverdue ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-purple-500/10 text-purple-400 border-purple-500/20') :
                                  'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                }`}>
                                  {booking.status}
                                </span>
                              </td>

                              {/* Return Deadline */}
                              <td className="py-4 px-6">
                                <div className="space-y-1">
                                  <p className={`font-semibold text-xs ${isOverdue ? 'text-pink-500' : 'text-slate-300'}`}>
                                    {returnDateStr}
                                  </p>
                                  {isOverdue ? (
                                    <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider block animate-pulse">
                                      ⚠️ Overdue Return
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                                      Active Checkout
                                    </span>
                                  )}
                                </div>
                              </td>

                              {/* Action controls */}
                              <td className="py-4 px-6 text-right">
                                {booking.status === 'APPROVED' && (
                                  <button
                                    onClick={() => handleUpdateBookingStatus(booking._id, 'ISSUED')}
                                    className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                                  >
                                    Handout Item
                                  </button>
                                )}
                                {booking.status === 'ISSUED' && (
                                  <button
                                    onClick={() => handleUpdateBookingStatus(booking._id, 'RETURNED')}
                                    className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                                  >
                                    Mark Returned
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: QR SCAN CENTER */}
          {activeTab === 'qr-scan' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 text-left animate-fade-in">
              
              {/* Left Column: Asset Directory (Simulate Scan) */}
              <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col h-[600px]">
                <h3 className="text-lg font-bold text-slate-200 mb-2">Simulate QR Scan</h3>
                <p className="text-xs text-slate-500 mb-4">Click any inventory asset to mock scanning it instantly with a hardware reader.</p>
                
                <div className="overflow-y-auto flex-1 space-y-2 pr-1 custom-scrollbar">
                  {assets.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-10">No assets in inventory.</p>
                  ) : (
                    assets.map(asset => {
                      const isSelected = scannedAsset && scannedAsset._id === asset._id;
                      return (
                        <button
                          key={asset._id}
                          onClick={() => handleScan(asset._id)}
                          className={`w-full text-left p-3 rounded-xl border transition-all flex items-center space-x-3 ${
                            isSelected
                              ? 'bg-purple-950/20 border-purple-500 text-slate-100 shadow-md shadow-purple-500/5'
                              : 'bg-slate-900/40 border-slate-800/80 text-slate-300 hover:bg-slate-900/60 hover:border-slate-700'
                          }`}
                        >
                          <img
                            src={asset.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=100&auto=format&fit=crop'}
                            alt={asset.name}
                            className="w-10 h-10 object-cover rounded-lg border border-slate-850 flex-shrink-0 bg-slate-950"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-xs truncate text-slate-200">{asset.name}</p>
                            <div className="flex items-center space-x-2 mt-0.5">
                              <span className="text-[9px] font-bold text-purple-400 uppercase tracking-wide">
                                {asset.category}
                              </span>
                              <span className="text-[9px] text-slate-500">•</span>
                              <span className="text-[9px] text-slate-400 font-semibold">
                                Stock: {asset.availableQuantity}/{asset.totalQuantity}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Columns: QR Scanner & Operations Desk */}
              <div className="lg:col-span-2 flex flex-col space-y-6">
                
                {/* Scanner Input Console */}
                <div className="glass p-6 rounded-2xl border border-slate-800">
                  <h3 className="text-lg font-bold text-slate-200 mb-2">Operations Desk</h3>
                  <p className="text-xs text-slate-500 mb-5">Enter an asset's unique ID directly or paste it below to emulate scanning.</p>
                  
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleScan(scannedId);
                    }}
                    className="flex space-x-3"
                  >
                    <div className="relative flex-1">
                      <Scan className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Scan code or paste Asset Database ID here (e.g. 64b8f...)"
                        value={scannedId}
                        onChange={(e) => setScannedId(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-805 rounded-xl py-3 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={scanLoading}
                      className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-purple-800 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center space-x-2"
                    >
                      {scanLoading ? (
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                      ) : (
                        <span>Lookup Asset</span>
                      )}
                    </button>
                  </form>

                  {scanError && (
                    <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center space-x-2 animate-fade-in">
                      <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                      <p>{scanError}</p>
                    </div>
                  )}
                </div>

                {/* Instant Info & Booking List Area */}
                {scanLoading ? (
                  <div className="glass p-12 rounded-2xl border border-slate-800 flex flex-col items-center justify-center space-y-3">
                    <div className="w-8 h-8 border-3 border-purple-600/30 border-t-purple-600 rounded-full animate-spin"></div>
                    <p className="text-xs text-slate-400">Loading asset ledger records...</p>
                  </div>
                ) : scannedAsset ? (
                  <div className="space-y-6 animate-fade-in">
                    
                    {/* Instant Asset Card */}
                    <div className="glass p-6 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-6 relative overflow-hidden">
                      <img
                        src={scannedAsset.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=100&auto=format&fit=crop'}
                        alt={scannedAsset.name}
                        className="w-24 h-24 object-cover rounded-xl border border-slate-800 bg-slate-950 flex-shrink-0"
                      />
                      
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center space-x-2.5">
                          <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest bg-purple-950/20 border border-purple-900/30 px-2.5 py-0.5 rounded-full">
                            {scannedAsset.category}
                          </span>
                          <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                            scannedAsset.status === 'Active' ? 'bg-green-500/10 text-green-400' : 'bg-yellow-500/10 text-yellow-400'
                          }`}>
                            {scannedAsset.status}
                          </span>
                        </div>
                        <h4 className="text-xl font-extrabold text-slate-100">{scannedAsset.name}</h4>
                        <p className="text-xs text-slate-400 line-clamp-2">{scannedAsset.description || 'No description provided.'}</p>
                        
                        <div className="flex items-center space-x-4 pt-1">
                          <div className="text-xs">
                            <span className="text-slate-500 font-medium">Warehouse stock: </span>
                            <span className="text-slate-200 font-bold">{scannedAsset.availableQuantity}</span>
                            <span className="text-slate-500"> / {scannedAsset.totalQuantity} units</span>
                          </div>
                          <button
                            onClick={() => setQrAsset(scannedAsset)}
                            className="text-xs text-purple-400 hover:text-purple-300 font-bold flex items-center space-x-1 transition-all"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>View QR Label</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Quick Issue / Return Bookings Ledger */}
                    <div className="glass border border-slate-800 rounded-2xl overflow-hidden">
                      <div className="p-4 border-b border-slate-800/80 bg-slate-900/20">
                        <h4 className="text-sm font-bold text-slate-200">Active Bookings & Operations Ledger</h4>
                        <p className="text-[11px] text-slate-500">Perform direct checkouts for approved requests or check-ins for active handovers.</p>
                      </div>

                      <div className="divide-y divide-slate-800/40">
                        {scannedAssetBookings.filter(b => ['APPROVED', 'ISSUED'].includes(b.status)).length === 0 ? (
                          <div className="p-8 text-center text-xs text-slate-500">
                            No active checkouts or approved reservations for this asset currently.
                          </div>
                        ) : (
                          scannedAssetBookings
                            .filter(b => ['APPROVED', 'ISSUED'].includes(b.status))
                            .map(booking => {
                              const uDetails = booking.user_id || { name: 'Consumer', email: 'N/A' };
                              const sDate = new Date(booking.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                              const eDate = new Date(booking.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                              const isOverdue = booking.status === 'ISSUED' && new Date(booking.endDate) < new Date();

                              return (
                                <div key={booking._id} className="p-4 hover:bg-slate-900/10 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  
                                  {/* User & Request Details */}
                                  <div className="space-y-1.5 font-sans">
                                    <div className="flex items-center space-x-2">
                                      <span className="font-bold text-xs text-slate-200">{uDetails.name}</span>
                                      <span className="text-[10px] text-slate-500">({uDetails.email})</span>
                                    </div>
                                    <div className="flex items-center space-x-3 text-xs text-slate-400">
                                      <span className="bg-slate-900/80 border border-slate-850 px-2 py-0.5 rounded font-semibold text-slate-300">
                                        Qty: {booking.quantity}
                                      </span>
                                      <span className="flex items-center space-x-1">
                                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                        <span>{sDate} - {eDate}</span>
                                      </span>
                                    </div>
                                    <div className="pt-0.5">
                                      <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                                        booking.status === 'APPROVED' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' :
                                        isOverdue ? 'bg-red-500/15 text-red-400 border-red-500/30' :
                                        'bg-purple-500/10 text-purple-400 border-purple-500/20'
                                      }`}>
                                        {booking.status} {isOverdue && '• OVERDUE'}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Single Click Operations */}
                                  <div className="flex-shrink-0 flex items-center">
                                    {booking.status === 'APPROVED' && (
                                      <button
                                        onClick={() => handleScanStatusUpdate(booking._id, 'ISSUED')}
                                        className="w-full sm:w-auto px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center space-x-2"
                                      >
                                        <span>Issue Asset (Checkout)</span>
                                      </button>
                                    )}
                                    {booking.status === 'ISSUED' && (
                                      <button
                                        onClick={() => handleScanStatusUpdate(booking._id, 'RETURNED')}
                                        className="w-full sm:w-auto px-4 py-2 bg-green-600 hover:bg-green-500 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center space-x-2"
                                      >
                                        <span>Return Asset (Check-in)</span>
                                      </button>
                                    )}
                                  </div>

                                </div>
                              );
                            })
                        )}
                      </div>
                    </div>

                  </div>
                ) : (
                  <div className="glass p-12 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="w-16 h-16 bg-slate-900/50 rounded-full border border-slate-800 flex items-center justify-center text-slate-500">
                      <Scan className="w-8 h-8" />
                    </div>
                    <div className="max-w-sm space-y-1">
                      <h4 className="font-bold text-slate-200 text-sm">No Scanned Asset Data</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        To load an asset's ledger, use the sidebar directory to select/simulate scan, or enter/scan an Asset ID in the operations field.
                      </p>
                    </div>
                  </div>
                )}

              </div>

            </div>
          )}
        </>
      )}

      {/* QR Code Generator Modal */}
      {qrAsset && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 text-center space-y-6 relative overflow-hidden shadow-2xl">
            {/* Background Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="flex justify-between items-center border-b border-slate-805 pb-3">
              <h3 className="text-base font-bold text-slate-200 flex items-center space-x-2">
                <QrCode className="w-5 h-5 text-purple-400" />
                <span>Asset QR Label</span>
              </h3>
              <button
                onClick={() => setQrAsset(null)}
                className="text-slate-400 hover:text-slate-200 text-sm font-semibold transition-all"
              >
                Close
              </button>
            </div>

            <div className="bg-white p-4 rounded-2xl inline-block shadow-inner">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrAsset._id)}`}
                alt={`${qrAsset.name} QR Code`}
                className="w-60 h-60 object-contain mx-auto animate-fade-in"
              />
            </div>

            <div className="space-y-2">
              <h4 className="text-lg font-extrabold text-slate-100">{qrAsset.name}</h4>
              <p className="text-xs font-bold text-purple-400 uppercase tracking-widest">{qrAsset.category}</p>
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-400 font-mono select-all break-all flex justify-between items-center space-x-2 mt-3">
                <span className="truncate">{qrAsset._id}</span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-sans uppercase pointer-events-none">Database ID</span>
              </div>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => window.open(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(qrAsset._id)}`, '_blank')}
                className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center justify-center space-x-2"
              >
                <Eye className="w-4 h-4" />
                <span>Open Printable Label</span>
              </button>
              <button
                onClick={() => setQrAsset(null)}
                className="py-3 px-6 border border-slate-800 text-slate-400 hover:text-slate-200 rounded-xl text-xs font-semibold hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
