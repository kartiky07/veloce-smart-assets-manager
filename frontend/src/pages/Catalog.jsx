import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, SlidersHorizontal, Calendar, Info, CheckCircle2, AlertCircle } from 'lucide-react';

export default function Catalog() {
  const { apiCall, user } = useAuth();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [categories] = useState(['Audio', 'Camera', 'Props', 'Costumes', 'Lighting', 'Other']);
  const [error, setError] = useState('');

  // Booking Modal State
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [bookingError, setBookingError] = useState('');

  const fetchAssets = async () => {
    setLoading(true);
    setError('');
    try {
      const query = [];
      if (search) query.push(`search=${encodeURIComponent(search)}`);
      if (category) query.push(`category=${encodeURIComponent(category)}`);
      
      const queryString = query.length > 0 ? `?${query.join('&')}` : '';
      const data = await apiCall(`/assets${queryString}`);
      setAssets(data);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve asset catalog. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssets();
  }, [category]); // Re-fetch on category select immediately. Search will trigger on button submit/enter.

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchAssets();
  };

  const openBookingModal = (asset) => {
    setSelectedAsset(asset);
    setStartDate('');
    setEndDate('');
    setQuantity(1);
    setBookingError('');
    setBookingSuccess('');
  };

  const closeBookingModal = () => {
    setSelectedAsset(null);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');
    setBookingSuccess('');
    setBookingLoading(true);

    try {
      const data = await apiCall('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          asset_id: selectedAsset._id,
          quantity,
          startDate,
          endDate
        })
      });
      setBookingSuccess('Booking request submitted successfully! Pending approval.');
      setTimeout(() => {
        closeBookingModal();
        fetchAssets(); // Refresh available inventory levels on catalog
      }, 2000);
    } catch (err) {
      console.error(err);
      setBookingError(err.message || 'Overlap collision! Selected dates exceed asset availability.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 relative">
      
      {/* Title */}
      <div className="mb-10 text-left">
        <h1 className="text-4xl font-extrabold text-slate-100 mb-2">Asset Catalog</h1>
        <p className="text-slate-400">Discover and book equipment for your creative endeavors.</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center space-x-2">
          <AlertCircle className="w-5 h-5" />
          <p>{error}</p>
        </div>
      )}

      {/* Filters & Search */}
      <div className="glass p-5 rounded-2xl mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-slate-800">
        
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by asset name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-800 rounded-xl py-2.5 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/80 transition-all"
            />
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
          </div>
        </form>

        {/* Category filters */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0">
          <SlidersHorizontal className="w-4 h-4 text-slate-400 flex-shrink-0" />
          <button
            onClick={() => setCategory('')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
              category === ''
                ? 'bg-purple-600/20 border-purple-500/30 text-purple-400 font-extrabold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            All
          </button>
          
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                category === cat
                  ? 'bg-purple-600/20 border-purple-500/30 text-purple-400 font-extrabold'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-10 h-10 border-4 border-purple-600/30 border-t-purple-600 rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm">Fetching catalog resources...</p>
        </div>
      ) : assets.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/20 border border-slate-800 rounded-2xl">
          <Info className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-300">No assets found</h3>
          <p className="text-slate-500 text-sm mt-1">Try adjusting your filters or search keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {assets.map((asset) => {
            const availabilityPct = Math.round((asset.availableQuantity / asset.totalQuantity) * 100);
            
            return (
              <div key={asset._id} className="glass-card rounded-2xl overflow-hidden flex flex-col justify-between text-left">
                
                {/* Asset Image */}
                <div className="h-44 w-full overflow-hidden relative border-b border-slate-900 bg-slate-900 flex items-center justify-center">
                  <img
                    src={asset.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=500&auto=format&fit=crop'}
                    alt={asset.name}
                    className="w-full h-full object-cover opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-500"
                  />
                  
                  {/* Category Badge */}
                  <span className="absolute top-3 left-3 text-[10px] font-extrabold uppercase tracking-widest bg-slate-950/80 backdrop-blur border border-slate-800 text-slate-300 px-2.5 py-1 rounded-full">
                    {asset.category}
                  </span>
                  
                  {/* Status Badge */}
                  <span className={`absolute top-3 right-3 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full backdrop-blur ${
                    asset.status === 'Active'
                      ? 'bg-green-500/80 text-green-200 border border-green-500/30'
                      : 'bg-yellow-500/80 text-yellow-200 border border-yellow-500/30'
                  }`}>
                    {asset.status}
                  </span>
                </div>

                <div className="p-6 flex flex-col justify-between flex-grow">
                  <div>
                    {/* Asset Title */}
                    <h3 className="text-xl font-bold text-slate-200 mb-2 truncate" title={asset.name}>
                      {asset.name}
                    </h3>

                    {/* Description */}
                    <p className="text-sm text-slate-400 mb-5 line-clamp-2 min-h-[40px]">
                      {asset.description || 'No description provided for this asset.'}
                    </p>

                    {/* Stock Bar */}
                    <div className="mb-6 space-y-1.5">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-400">Warehouse Stock:</span>
                        <span className="text-slate-200">
                          {asset.availableQuantity} / {asset.totalQuantity}
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            availabilityPct > 50
                              ? 'bg-purple-600'
                              : availabilityPct > 20
                              ? 'bg-pink-500'
                              : 'bg-red-500'
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, availabilityPct))}%` }}
                        ></div>
                      </div>
                    </div>

                  </div>

                  {/* Booking Trigger */}
                  <div>
                    <button
                      onClick={() => openBookingModal(asset)}
                      disabled={asset.status !== 'Active' || asset.totalQuantity === 0}
                      className={`w-full py-3 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 ${
                        asset.status === 'Active' && asset.totalQuantity > 0
                          ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-500/10'
                          : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      <span>{asset.status === 'Active' ? 'Book Asset' : 'Unavailable'}</span>
                    </button>
                  </div>
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {selectedAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-lg glass-card rounded-2xl border border-slate-800 p-8 relative max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="mb-6 text-left flex items-start gap-4">
              <img
                src={selectedAsset.imageUrl || 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?q=80&w=500&auto=format&fit=crop'}
                alt={selectedAsset.name}
                className="w-16 h-16 object-cover rounded-xl border border-slate-800 bg-slate-900 flex-shrink-0"
              />
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest bg-slate-900 border border-slate-800 text-slate-400 px-2.5 py-1 rounded-full mb-1.5 inline-block">
                  {selectedAsset.category}
                </span>
                <h2 className="text-xl font-bold text-slate-100 leading-tight">{selectedAsset.name}</h2>
                <p className="text-slate-400 text-xs mt-1">Submit a reservation request for this asset.</p>
              </div>
            </div>

            {/* Notification messages */}
            {bookingError && (
              <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center space-x-2 text-left">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
                <p>{bookingError}</p>
              </div>
            )}

            {bookingSuccess && (
              <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-xs flex items-center space-x-2 text-left">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-green-400" />
                <p>{bookingSuccess}</p>
              </div>
            )}

            {/* Modal Form */}
            <form onSubmit={handleBookingSubmit} className="space-y-5 text-left">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Start Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>

                {/* End Date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    min={startDate || new Date().toISOString().split('T')[0]}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                  />
                </div>
              </div>

              {/* Quantity */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Requested Quantity</label>
                  <span className="text-xs text-slate-500 font-semibold">Max Cap: {selectedAsset.totalQuantity}</span>
                </div>
                <input
                  type="number"
                  required
                  min="1"
                  max={selectedAsset.totalQuantity}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.min(selectedAsset.totalQuantity, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-4 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
              </div>

              {/* Info Guardrail note */}
              <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-start space-x-2">
                <Info className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
                <p>
                  Our smart scheduling engine checks for overlapping reservations dynamically. If your requested quantity exceeds available slots during these dates, the system will reject the request immediately.
                </p>
              </div>

              {/* Form Controls */}
              <div className="flex items-center justify-end space-x-4 pt-4">
                <button
                  type="button"
                  onClick={closeBookingModal}
                  disabled={bookingLoading}
                  className="px-5 py-2.5 border border-slate-800 rounded-xl text-slate-400 text-sm font-semibold hover:text-slate-200 transition-all hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading || bookingSuccess}
                  className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl text-sm font-bold shadow-md hover:from-purple-500 hover:to-indigo-500 transition-all disabled:opacity-50"
                >
                  {bookingLoading ? 'Submitting...' : 'Request Booking'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
