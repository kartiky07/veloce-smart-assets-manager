import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Calendar, History, Trash2, ShieldQuestion, HelpCircle, CheckCircle, Clock } from 'lucide-react';

export default function MyBookings() {
  const { apiCall } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiCall('/bookings');
      setBookings(data);
    } catch (err) {
      console.error(err);
      setError('Could not retrieve booking history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking request?')) return;
    
    try {
      await apiCall(`/bookings/${bookingId}/cancel`, {
        method: 'PUT'
      });
      fetchBookings(); // reload
    } catch (err) {
      alert(err.message || 'Failed to cancel booking.');
    }
  };

  const getStatusBadge = (status) => {
    const base = "text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border ";
    switch (status) {
      case 'PENDING':
        return <span className={base + "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"}>Pending</span>;
      case 'APPROVED':
        return <span className={base + "bg-indigo-500/10 text-indigo-400 border-indigo-500/20"}>Approved</span>;
      case 'ISSUED':
        return <span className={base + "bg-purple-500/10 text-purple-400 border-purple-500/20 animate-pulse"}>Issued</span>;
      case 'RETURNED':
        return <span className={base + "bg-green-500/10 text-green-400 border-green-500/20"}>Returned</span>;
      case 'REJECTED':
        return <span className={base + "bg-red-500/10 text-red-400 border-red-500/20"}>Cancelled</span>;
      default:
        return <span className={base + "bg-slate-500/10 text-slate-400 border-slate-500/20"}>{status}</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-10">
      
      {/* Title */}
      <div className="mb-10 text-left">
        <h1 className="text-4xl font-extrabold text-slate-100 mb-2">My Bookings</h1>
        <p className="text-slate-400">Track and manage your asset checkouts and reservation history.</p>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
          <p>{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="w-10 h-10 border-4 border-purple-600/30 border-t-purple-600 rounded-full animate-spin"></div>
          <p className="text-slate-400 text-sm">Loading booking logs...</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/20 border border-slate-800 rounded-2xl">
          <History className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-300">No bookings found</h3>
          <p className="text-slate-500 text-sm mt-1">You haven't requested any resources yet.</p>
        </div>
      ) : (
        <div className="glass border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-900/40 text-xs font-bold text-slate-400 uppercase tracking-widest">
                  <th className="py-4 px-6">Asset Details</th>
                  <th className="py-4 px-6">Date Range</th>
                  <th className="py-4 px-6">Quantity</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/40 text-sm text-slate-300">
                {bookings.map((booking) => {
                  const asset = booking.asset_id || { name: 'Deleted Asset', category: 'N/A' };
                  const sDate = new Date(booking.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                  const eDate = new Date(booking.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                  
                  return (
                    <tr key={booking._id} className="hover:bg-slate-900/20 transition-all">
                      
                      {/* Asset */}
                      <td className="py-4 px-6">
                        <div>
                          <p className="font-semibold text-slate-200">{asset.name}</p>
                          <span className="text-[10px] font-bold text-purple-400 uppercase tracking-wider block mt-0.5">
                            {asset.category}
                          </span>
                        </div>
                      </td>

                      {/* Date Range */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-2 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                          <span>{sDate} — {eDate}</span>
                        </div>
                      </td>

                      {/* Quantity */}
                      <td className="py-4 px-6">
                        <span className="font-semibold text-slate-200 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800/80">
                          {booking.quantity} units
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6">
                        {getStatusBadge(booking.status)}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        {(booking.status === 'PENDING' || booking.status === 'APPROVED') && (
                          <button
                            onClick={() => handleCancelBooking(booking._id)}
                            className="p-2 text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded-lg transition-all"
                            title="Cancel Booking"
                          >
                            <Trash2 className="w-4 h-4" />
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

    </div>
  );
}
