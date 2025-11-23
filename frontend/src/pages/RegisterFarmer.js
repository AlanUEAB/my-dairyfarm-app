import React, { useState, useEffect } from 'react';
import api from '../api';
import { useNavigate } from 'react-router-dom';
import './register-farmer.css';

export default function RegisterFarmer() {
  const navigate = useNavigate();
  const [isExistingFarmer, setIsExistingFarmer] = useState(false);
  const [existingFarmerId, setExistingFarmerId] = useState('');
  const [shops, setShops] = useState([]);
  const [selectedShopId, setSelectedShopId] = useState('');
  const [form, setForm] = useState({
    farmerId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    shopId: '',
    // Payment preferences
    paymentMethod: 'cash', // cash | mpesa | bank
    mpesaNumber: '',
    bankAccountNumber: '',
  notifyBySms: false,
    collectionTimes: [],
    shopDetails: {
      name: '',
      location: '',
      managerName: ''
    }
  });
  
  const [availableSessions] = useState([
    { value: 'morning', label: 'Morning (5 AM - 9 AM)' },
    { value: 'afternoon', label: 'Afternoon (12 PM - 3 PM)' },
    { value: 'evening', label: 'Evening (5 PM - 7 PM)' }
  ]);

  // Fetch available shops when component mounts
  useEffect(() => {
    const fetchShops = async () => {
      try {
        const response = await api.get('/shops/dropdown/all');
        if (response.data.success) {
          setShops(response.data.data);
          if (response.data.data.length === 1) {
            // If only one shop, auto-select it
            setSelectedShopId(response.data.data[0]._id);
            setForm(prev => ({ ...prev, shopId: response.data.data[0]._id }));
          }
        }
      } catch (error) {
        console.error('Failed to fetch shops:', error);
        setError('Failed to load available shops');
      }
    };
    fetchShops();
  }, []);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchingFarmer, setSearchingFarmer] = useState(false);
  const [farmerFound, setFarmerFound] = useState(null);

  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newVal = type === 'checkbox' ? checked : value;
    if (name.startsWith('shop.')) {
      const shopField = name.split('.')[1];
      setForm({
        ...form,
        shopDetails: {
          ...form.shopDetails,
          [shopField]: newVal
        }
      });
    } else {
      setForm({ ...form, [name]: newVal });
    }
  };

  const searchFarmer = async () => {
    setSearchingFarmer(true);
    setError(null);
    try {
      const res = await api.get(`/farmers/search?farmerId=${existingFarmerId}`);
      setFarmerFound(res.data);
    } catch (err) {
      setError('Farmer not found. Please check the Farmer ID.');
      setFarmerFound(null);
    } finally {
      setSearchingFarmer(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    // Frontend validation for payment fields
    if (form.paymentMethod === 'mpesa') {
      // Kenya MPESA numbers allowed locally: 07XXXXXXXX or 01XXXXXXXX (local formats only)
      const mpesaRegex = /^0(?:7\d{8}|1\d{8})$/;
      if (!mpesaRegex.test((form.mpesaNumber || '').trim())) {
        setError('Invalid MPESA phone number. Use 07XXXXXXXX or 01XXXXXXXX');
        return;
      }
    }

    // Validate farmer's primary phone number (Kenya formats)
    const phoneRegex = /^0(?:7\d{8}|1\d{8})$/;
    if (!phoneRegex.test((form.phoneNumber || '').trim())) {
      setError('Please enter a valid Kenya phone number for the farmer (e.g. 07XXXXXXXX or 01XXXXXXXX)');
      return;
    }
    if (form.paymentMethod === 'bank') {
      if (!form.bankAccountNumber || !form.bankAccountNumber.trim()) {
        setError('Bank account number is required for bank payments');
        return;
      }
    }
    setLoading(true);
    try {
      if (isExistingFarmer) {
        // Add new shop to existing farmer
        await api.post(`/farmers/${farmerFound._id}/shops`, {
          name: form.shopDetails.name,
          location: form.shopDetails.location,
          managerName: form.shopDetails.managerName
        });
      } else {
        // Register new farmer with first shop
        const res = await api.post('/auth/register-farmer', {
          ...form,
          shop: form.shopDetails
        });
        if (res && res.data && res.data.success) {
          const msg = (res.data.data && res.data.data.message) ? res.data.data.message : 'Farmer registration successful and approved';
          alert(msg);
        } else {
          alert((res && res.data && res.data.message) ? res.data.message : 'Farmer registration submitted');
        }
      }
      navigate('/farmers');
    } catch (err) {
      setError(err.body?.message || err.message || 'Failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <h2>Register Farmer</h2>
      
      <div className="registration-type-selector">
        <button 
          className={!isExistingFarmer ? 'active' : ''} 
          onClick={() => setIsExistingFarmer(false)}
        >
          New Farmer Registration
        </button>
        <button 
          className={isExistingFarmer ? 'active' : ''} 
          onClick={() => setIsExistingFarmer(true)}
        >
          Add Shop to Existing Farmer
        </button>
      </div>

      <form className="form" onSubmit={submit}>
        {isExistingFarmer ? (
          // Existing Farmer Form
          <div className="existing-farmer-section">
            <div className="search-section">
              <label>Enter Farmer ID</label>
              <div className="search-row">
                <input 
                  value={existingFarmerId} 
                  onChange={(e) => setExistingFarmerId(e.target.value)} 
                  placeholder="Enter Farmer ID to search"
                />
                <button 
                  type="button" 
                  onClick={searchFarmer} 
                  disabled={searchingFarmer || !existingFarmerId}
                >
                  {searchingFarmer ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {farmerFound && (
              <div className="farmer-details">
                <h3>Farmer Found</h3>
                <p><strong>Name:</strong> {farmerFound.firstName} {farmerFound.middleName} {farmerFound.lastName}</p>
                <p><strong>Phone:</strong> {farmerFound.phoneNumber}</p>
              </div>
            )}
          </div>
        ) : (
          // New Farmer Form
          <div className="new-farmer-section">
            <label>Farmer ID</label>
            <input name="farmerId" value={form.farmerId} onChange={onChange} required />
            
            <label>First Name</label>
            <input name="firstName" value={form.firstName} onChange={onChange} required />
            
            <label>Middle Name</label>
            <input name="middleName" value={form.middleName} onChange={onChange} />
            
            <label>Last Name</label>
            <input name="lastName" value={form.lastName} onChange={onChange} required />
            
            <label>Phone Number</label>
            <input name="phoneNumber" value={form.phoneNumber} onChange={onChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />
            
            <label>Email (optional — used to email credentials)</label>
            <input name="email" type="email" value={form.email || ''} onChange={onChange} />
            {/* If no email provided, allow manager to request SMS credentials to farmer's phone */}
            {!form.email && (
              <label className="sms-option">
                <input type="checkbox" name="notifyBySms" checked={form.notifyBySms} onChange={onChange} /> Send credentials by SMS to farmer's phone
              </label>
            )}
            
            <p className="helper-text">Username and password will be generated by the admin after approval. You don't need to enter them here.</p>
            <div className="payment-method-section">
              <h3>Payment Method</h3>
              <div className="payment-options">
                <label>
                  <input type="radio" name="paymentMethod" value="cash" checked={form.paymentMethod === 'cash'} onChange={onChange} /> Cash
                </label>
                <label>
                  <input type="radio" name="paymentMethod" value="mpesa" checked={form.paymentMethod === 'mpesa'} onChange={onChange} /> MPESA
                </label>
                <label>
                  <input type="radio" name="paymentMethod" value="bank" checked={form.paymentMethod === 'bank'} onChange={onChange} /> Bank
                </label>
              </div>

              {form.paymentMethod === 'mpesa' && (
                <>
                  <label>MPESA Phone Number (where payments will be sent)</label>
                  <input name="mpesaNumber" value={form.mpesaNumber} onChange={onChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />
                </>
              )}

              {form.paymentMethod === 'bank' && (
                <>
                  <label>Bank Account Number</label>
                  <input name="bankAccountNumber" value={form.bankAccountNumber} onChange={onChange} placeholder="Bank account number" required />
                </>
              )}
            </div>
            
            <div className="collection-times-section">
              <h3>Collection Times</h3>
              <p className="helper-text">Select 1-2 preferred collection times</p>
              <div className="collection-times-grid">
                {availableSessions.map(session => (
                  <label key={session.value} className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={form.collectionTimes.includes(session.value)}
                      onChange={(e) => {
                        if (e.target.checked && form.collectionTimes.length < 2) {
                          setForm({
                            ...form,
                            collectionTimes: [...form.collectionTimes, session.value]
                          });
                        } else if (!e.target.checked) {
                          setForm({
                            ...form,
                            collectionTimes: form.collectionTimes.filter(t => t !== session.value)
                          });
                        }
                      }}
                    />
                    {session.label}
                  </label>
                ))}
              </div>
              {form.collectionTimes.length === 0 && (
                <p className="error-text">Please select at least one collection time</p>
              )}
            </div>
          </div>
        )}

        {/* Shop Details Section - Required for both new and existing farmers */}
        <div className="shop-details-section">
          <h3>Shop Details</h3>
          {/* Dropdown for existing shops */}
          {shops.length > 0 && (
            <>
              <label>Select Existing Shop (optional)</label>
              <select
                value={selectedShopId}
                onChange={e => {
                  const shopId = e.target.value;
                  setSelectedShopId(shopId);
                  if (shopId) {
                    const shop = shops.find(s => s._id === shopId);
                    if (shop) {
                      setForm(prev => ({
                        ...prev,
                        shopId: shop._id,
                        shopDetails: {
                          name: shop.name || '',
                          location: shop.location || '',
                          managerName: shop.managerName || ''
                        }
                      }));
                    }
                  } else {
                    setForm(prev => ({
                      ...prev,
                      shopId: '',
                      shopDetails: { name: '', location: '', managerName: '' }
                    }));
                  }
                }}
              >
                <option value="">-- New Shop --</option>
                {shops.map(shop => (
                  <option key={shop._id} value={shop._id}>{shop.name} ({shop.location})</option>
                ))}
              </select>
            </>
          )}
          <label>Shop Name</label>
          <input 
            name="shop.name" 
            value={form.shopDetails.name} 
            onChange={onChange} 
            required 
            placeholder="Enter shop name"
          />
          <label>Shop Location</label>
          <input 
            name="shop.location" 
            value={form.shopDetails.location} 
            onChange={onChange} 
            required 
            placeholder="Enter shop location"
          />
          <label>Manager Name</label>
          <input 
            name="shop.managerName" 
            value={form.shopDetails.managerName} 
            onChange={onChange} 
            required 
            placeholder="Enter manager's name"
          />
        </div>

        {error && <div className="error">{error}</div>}
        
        <button 
          className="primary-btn" 
          type="submit" 
          disabled={loading || (isExistingFarmer && !farmerFound)}
        >
          {loading ? 'Saving...' : (isExistingFarmer ? 'Add Shop' : 'Register Farmer')}
        </button>
      </form>
    </div>
  );
}
