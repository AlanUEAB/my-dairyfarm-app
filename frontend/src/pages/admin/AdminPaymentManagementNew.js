import React, { useState, useEffect } from 'react';
import api from '../../api';

function AdminPaymentManagement() {
  const [payments, setPayments] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedShop, setSelectedShop] = useState('');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: ''
  });

  useEffect(() => {
    fetchShops();
    fetchPayments();
  }, []);

  const fetchShops = async () => {
    try {
      const res = await api.get('/shops');
      setShops(res.data || []);
    } catch (error) {
      console.error('Error fetching shops:', error);
      alert(error.response?.data?.message || error.message || 'Failed to fetch shops');
    }
  };

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedShop) params.append('shopId', selectedShop);
      if (dateRange.startDate) params.append('startDate', dateRange.startDate);
      if (dateRange.endDate) params.append('endDate', dateRange.endDate);

      const res = await api.adminGetPaymentQueue({
        shopId: selectedShop,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate
      });
      
      setPayments(res.data || []);
    } catch (error) {
      console.error('Error fetching payment queue:', error);
      alert(error.response?.data?.message || error.message || 'Failed to fetch payments');
    } finally {
      setLoading(false);
    }
  };

  const handleProcessTransfer = async (payment) => {
    if (processing) return;
    
    const method = payment.paymentMethod || payment.method || 'mpesa';
    const reference = window.prompt('Enter transaction reference (e.g., MPESA confirmation code)');
    
    if (reference === null) {
      setProcessing(false);
      return;
    }

    setProcessing(true);
    try {
      await api.post(`/payments/${payment._id}/initiate`, {
        method,
        transactionReference: reference
      });

      alert('Payment processed successfully.');
      fetchPayments();
    } catch (err) {
      console.error('Error processing payment:', err);
      alert(err.response?.data?.message || err.message || 'Failed to process payment');
    } finally {
      setProcessing(false);
    }
  };

  const handleFilter = (e) => {
    e.preventDefault();
    fetchPayments();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  const formatCurrency = (amount) => {
    return `KSH ${Number(amount || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`;
  };

  return (
    <div className="p-4 max-w-7xl mx-auto">
      {/* Header Section */}
      <div className="bg-white p-6 rounded-lg shadow-sm mb-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Payment Processing Queue</h2>
          <p className="text-gray-600 mt-2">Process approved payments waiting for MPESA/Bank transfer</p>
        </div>

        {/* Filters */}
        <form onSubmit={handleFilter} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div>
              <label className="block mb-2 font-medium text-gray-700">Shop Filter</label>
              <select
                value={selectedShop}
                onChange={(e) => setSelectedShop(e.target.value)}
                className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Shops</option>
                {shops.map(shop => (
                  <option key={shop._id} value={shop._id}>
                    {shop.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">Start Date</label>
              <input
                type="date"
                value={dateRange.startDate}
                onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block mb-2 font-medium text-gray-700">End Date</label>
              <input
                type="date"
                value={dateRange.endDate}
                onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                className="w-full p-2 border rounded bg-white focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="flex justify-between items-center">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center px-6 py-2 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                  </svg>
                  Loading...
                </>
              ) : (
                'Update Queue'
              )}
            </button>

            {loading && (
              <span className="text-blue-600 text-sm">
                Refreshing payment queue...
              </span>
            )}
          </div>
        </form>
      </div>

      {/* Payment Cards Grid */}
      <div className="mt-8">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="flex flex-col items-center space-y-4">
              <svg className="animate-spin h-8 w-8 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              <span className="text-gray-600">Loading payments...</span>
            </div>
          </div>
        ) : payments.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <svg className="h-12 w-12 text-gray-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h3 className="text-lg font-medium text-gray-900">No Payments Found</h3>
              <p className="text-gray-500">There are no payments waiting for processing at this time.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {payments.map(payment => (
              <div key={payment._id} className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow duration-200">
                {/* Card Header */}
                <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">{payment.shopId?.name}</h3>
                      <p className="text-sm text-gray-500">{payment.shopId?.location}</p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {payment.paymentMethod.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-4">
                  {/* Farmer Details */}
                  <div>
                    <div className="flex items-center space-x-2 text-gray-600">
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      <span className="text-sm font-medium">Farmer Details</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-900">{payment.farmerId?.firstName} {payment.farmerId?.lastName}</p>
                    <p className="text-sm text-gray-500">{payment.farmerId?.phoneNumber}</p>
                  </div>

                  {/* Amount Details */}
                  <div>
                    <div className="flex items-center space-x-2 text-gray-600">
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="text-sm font-medium">Payment Amount</span>
                    </div>
                    <p className="mt-1 text-lg font-mono font-medium text-gray-900">{formatCurrency(payment.totalAmount)}</p>
                    {payment.totalLiters && (
                      <p className="text-sm text-gray-500">
                        {payment.totalLiters.toFixed(1)} liters @ {payment.ratePerLiter}/= per liter
                      </p>
                    )}
                  </div>

                  {/* Period Details */}
                  <div>
                    <div className="flex items-center space-x-2 text-gray-600">
                      <svg className="h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <span className="text-sm font-medium">Payment Period</span>
                    </div>
                    <p className="mt-1 text-sm text-gray-900">
                      {formatDate(payment.periodStart)} to {formatDate(payment.periodEnd)}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
                  <button
                    onClick={() => handleProcessTransfer(payment)}
                    disabled={processing}
                    className="w-full inline-flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    {processing ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                        </svg>
                        Processing...
                      </>
                    ) : (
                      <>
                        <svg className="h-4 w-4 mr-1.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Process Payment
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPaymentManagement;