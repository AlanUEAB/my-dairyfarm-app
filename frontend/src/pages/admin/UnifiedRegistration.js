import React, { useState, useEffect } from 'react';
import api from '../../api';
import { useNavigate } from 'react-router-dom';
import '../register-farmer.css'; // reuse existing styles

export default function UnifiedRegistration() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('farmer'); // 'farmer', 'shopkeeper', 'shop', 'add-farmer-shop'
  const [shops, setShops] = useState([]);
  const [farmers, setFarmers] = useState([]);
  
  // Fetch shops for dropdowns - get all shops for admin registration
  const fetchShops = async () => {
    try {
      const response = await api.get('/shops/dropdown/all');
      if (response.data.success && Array.isArray(response.data.data)) {
        setShops(response.data.data);
      } else if (response.data.success) {
        // Fallback if response structure differs
        setShops(response.data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch shops:', error);
      // Fallback: try regular shops endpoint
      try {
        const fallbackResponse = await api.get('/shops');
        if (fallbackResponse.data.success) {
          setShops(fallbackResponse.data.data);
        }
      } catch (fallbackError) {
        console.error('Fallback shops fetch also failed:', fallbackError);
      }
    }
  };

  useEffect(() => {
    fetchShops();
  }, []);

  // Fetch farmers for dropdowns
  useEffect(() => {
    const fetchFarmers = async () => {
      try {
        const response = await api.get('/farmers');
        if (Array.isArray(response.data)) {
          setFarmers(response.data);
        } else if (response.data.data && Array.isArray(response.data.data)) {
          setFarmers(response.data.data);
        }
      } catch (error) {
        console.error('Failed to fetch farmers:', error);
      }
    };
    fetchFarmers();
  }, []);

  return (
    <div className="page">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: '#2c3e50', margin: 0 }}>User & Shop Registration</h1>
      </div>
      
      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        gap: '1rem', 
        marginBottom: '2rem', 
        borderBottom: '2px solid #e9ecef', 
        paddingBottom: '0.5rem' 
      }}>
        <button
          onClick={() => setActiveTab('farmer')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'farmer' ? '#0066cc' : '#f0f0f0',
            color: activeTab === 'farmer' ? '#fff' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          👨‍🌾 Register Farmer
        </button>
        <button
          onClick={() => setActiveTab('shopkeeper')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'shopkeeper' ? '#0066cc' : '#f0f0f0',
            color: activeTab === 'shopkeeper' ? '#fff' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          🏪 Register Shopkeeper
        </button>
        <button
          onClick={() => setActiveTab('shop')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'shop' ? '#0066cc' : '#f0f0f0',
            color: activeTab === 'shop' ? '#fff' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          🏬 Register Shop
        </button>
        <button
          onClick={() => setActiveTab('add-farmer-shop')}
          style={{
            padding: '0.75rem 1.5rem',
            background: activeTab === 'add-farmer-shop' ? '#0066cc' : '#f0f0f0',
            color: activeTab === 'add-farmer-shop' ? '#fff' : '#333',
            border: 'none',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '1rem',
            transition: 'all 0.2s'
          }}
        >
          ➕ Add Farmer to Shop
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'farmer' && <FarmerRegistrationForm shops={shops} onSuccess={() => navigate('/farmers')} />}
      {activeTab === 'shopkeeper' && <ShopkeeperRegistrationForm shops={shops} onSuccess={fetchShops} />}
      {activeTab === 'shop' && <ShopRegistrationForm onSuccess={(createdShop) => { 
        console.log('Shop created, refreshing shop list:', createdShop);
        if (createdShop && createdShop._id) { 
          setShops(prev => {
            const updated = [...prev, createdShop];
            console.log('Updated shops list:', updated);
            return updated;
          }); 
        }
        // Also refresh from server to ensure consistency
        fetchShops();
      }} />}
      {activeTab === 'add-farmer-shop' && <AddFarmerToShopForm shops={shops} farmers={farmers} onSuccess={() => { setFarmers(prev => [...prev]); }} />}
    </div>
  );
}

// Farmer Registration Sub-component
function FarmerRegistrationForm({ shops, onSuccess }) {
  const [form, setForm] = useState({
    farmerId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
    shopId: '',
    paymentMethod: 'cash',
    mpesaNumber: '',
    bankAccountNumber: '',
    pricePerLiter: '',
    notifyBySms: false
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!form.shopId) {
      setError('Please select a shop');
      return;
    }

    if (!form.pricePerLiter || parseFloat(form.pricePerLiter) <= 0) {
      setError('Please enter a valid price per liter (must be greater than 0)');
      return;
    }

    // Validate farmer phone number (local Kenya formats only)
    const phoneRegex = /^0(?:7\d{8}|1\d{8})$/;
    if (!phoneRegex.test((form.phoneNumber || '').trim())) {
      setError('Please enter a valid Kenya phone number for the farmer (e.g. 07XXXXXXXX or 01XXXXXXXX)');
      return;
    }

    if (form.paymentMethod === 'mpesa') {
      // Accept Kenya MPESA/mobile formats (local only): 07XXXXXXXX or 01XXXXXXXX
        const mpesaRegex = /^0(?:7\d{8}|1\d{8})$/;
        if (!mpesaRegex.test((form.mpesaNumber || '').trim())) {
          setError('Invalid MPESA phone number. Use 07XXXXXXXX or 01XXXXXXXX');
        return;
      }
    }

    if (form.paymentMethod === 'bank' && !form.bankAccountNumber) {
      setError('Bank account number is required');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post('/auth/register-farmer', {
        ...form,
        shop: { name: '', location: '', managerName: '' }
      });
      if (res && res.data && res.data.success) {
        const msg = (res.data.data && res.data.data.message) ? res.data.data.message : 'Farmer registration successful and approved';
        alert(msg);
      } else {
        alert((res && res.data && res.data.message) ? res.data.message : 'Farmer registration submitted');
      }
      setForm({
        farmerId: '', firstName: '', middleName: '', lastName: '',
        phoneNumber: '', email: '', shopId: '',
        paymentMethod: 'cash', mpesaNumber: '', bankAccountNumber: '',
        pricePerLiter: '', notifyBySms: false
      });
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Failed to register farmer');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div style={{ color: 'red', marginBottom: '1rem', background: '#ffe6e6', padding: '0.75rem', borderRadius: '4px' }}>{error}</div>}

      <label>Farmer ID (required)</label>
      <input name="farmerId" value={form.farmerId} onChange={handleChange} required />

      <label>First Name (required)</label>
      <input name="firstName" value={form.firstName} onChange={handleChange} required />

      <label>Middle Name</label>
      <input name="middleName" value={form.middleName} onChange={handleChange} />

      <label>Last Name (required)</label>
      <input name="lastName" value={form.lastName} onChange={handleChange} required />

      <label>Phone Number (required)</label>
      <input name="phoneNumber" value={form.phoneNumber} onChange={handleChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />

      <label>Email (optional)</label>
      <input name="email" type="email" value={form.email} onChange={handleChange} />

      <label>Shop Assignment (required)</label>
      <select name="shopId" value={form.shopId} onChange={handleChange} required>
        <option value="">-- Select a shop --</option>
        {shops.map(shop => (
          <option key={shop._id} value={shop._id}>{shop.name || 'Unnamed Shop'}</option>
        ))}
      </select>

      <label>Price Per Liter (KSH) (required)</label>
      <input name="pricePerLiter" type="number" step="0.01" min="0" value={form.pricePerLiter} onChange={handleChange} required />

      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <input type="checkbox" name="notifyBySms" checked={form.notifyBySms} onChange={handleChange} />
        Send credentials by SMS
      </label>

      <h3 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Payment Method</h3>
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <label>
          <input type="radio" name="paymentMethod" value="cash" checked={form.paymentMethod === 'cash'} onChange={handleChange} /> Cash
        </label>
        <label>
          <input type="radio" name="paymentMethod" value="mpesa" checked={form.paymentMethod === 'mpesa'} onChange={handleChange} /> MPESA
        </label>
        <label>
          <input type="radio" name="paymentMethod" value="bank" checked={form.paymentMethod === 'bank'} onChange={handleChange} /> Bank
        </label>
      </div>

      {form.paymentMethod === 'mpesa' && (
        <>
          <label>MPESA Phone Number</label>
          <input name="mpesaNumber" value={form.mpesaNumber} onChange={handleChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />
        </>
      )}

      {form.paymentMethod === 'bank' && (
        <>
          <label>Bank Account Number</label>
          <input name="bankAccountNumber" value={form.bankAccountNumber} onChange={handleChange} required />
        </>
      )}

      <button type="submit" disabled={loading} style={{ marginTop: '1.5rem' }}>
        {loading ? 'Registering...' : 'Register Farmer'}
      </button>
    </form>
  );
}

// Shopkeeper Registration Sub-component
function ShopkeeperRegistrationForm({ shops, onSuccess }) {
  const [form, setForm] = useState({
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    telephone: '',
    idNumber: '',
    shopId: '',
    notificationMethod: 'email'
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!form.shopId) {
      setError('Please select a shop');
      return;
    }

    if (!form.firstName || !form.lastName || !form.telephone || !form.idNumber) {
      setError('Please fill in all required fields (First Name, Last Name, Phone Number, ID Number)');
      return;
    }

    // Validate Kenya phone number (local formats only)
    // Accept mobile (07...) and landline/area (01...)
    const phoneRegex = /^0(?:7\d{8}|1\d{8})$/;
    if (!phoneRegex.test(form.telephone)) {
      setError('Invalid Kenya phone number format (e.g. 07XXXXXXXX or 01XXXXXXXX)');
      return;
    }

    // Validate notification method
    if (form.notificationMethod === 'email' && !form.email) {
      setError('Please provide an email address to send credentials via email');
      return;
    }

    if (form.notificationMethod === 'sms' && !form.telephone) {
      setError('Phone number is required to send credentials via SMS');
      return;
    }

    setLoading(true);
    try {
      // Generate username from first and last name (auto-generate if not provided)
      const generatedUsername = (form.firstName + form.lastName)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .substring(0, 12);
      
      // Generate password (auto-generate)
      const generatedPassword = Math.random().toString(36).slice(-10) + 'A1!';
      
      const payload = {
        firstName: form.firstName,
        middleName: form.middleName,
        lastName: form.lastName,
        email: form.email || undefined,
        telephone: form.telephone,
        idNumber: form.idNumber,
        shopId: form.shopId,
        notificationMethod: form.notificationMethod,
        role: 'shopkeeper',
        username: generatedUsername,
        password: generatedPassword
      };

      console.log('Submitting shopkeeper registration:', payload);
      await api.post('/auth/register-manager', payload);
      
      const method = form.notificationMethod === 'email' ? 'email' : 'SMS';
      alert(`Shopkeeper registered successfully. Credentials will be sent via ${method}.`);
      setForm({
        firstName: '', middleName: '', lastName: '', email: '', telephone: '', idNumber: '',
        shopId: '', notificationMethod: 'email'
      });
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Failed to register shopkeeper');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div style={{ color: 'red', marginBottom: '1rem', background: '#ffe6e6', padding: '0.75rem', borderRadius: '4px' }}>{error}</div>}

      <h3 style={{ marginBottom: '0.5rem', color: '#2c3e50' }}>Register Shopkeeper</h3>
      <p style={{ color: '#6c757d', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
        Username and password will be auto-generated and sent to the shopkeeper based on your selected notification method.
      </p>

      <label>First Name (required)</label>
      <input name="firstName" value={form.firstName} onChange={handleChange} placeholder="e.g. John" required />

      <label>Middle Name</label>
      <input name="middleName" value={form.middleName} onChange={handleChange} placeholder="Optional" />

      <label>Last Name (required)</label>
      <input name="lastName" value={form.lastName} onChange={handleChange} placeholder="e.g. Smith" required />

      <label>Email</label>
      <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Optional if sending via SMS" />

      <label>Phone Number (required) — Kenya format</label>
      <input name="telephone" value={form.telephone} onChange={handleChange} placeholder="e.g. 07XXXXXXXX or 01XXXXXXXX" required />

      <label>ID Number (required)</label>
      <input name="idNumber" value={form.idNumber} onChange={handleChange} required />

      <label>Shop Assignment (required)</label>
      <select name="shopId" value={form.shopId} onChange={handleChange} required>
        <option value="">-- Select a shop --</option>
        {shops.map(shop => (
          <option key={shop._id} value={shop._id}>{shop.name || 'Unnamed Shop'}</option>
        ))}
      </select>

      <h4 style={{ marginTop: '1.5rem', marginBottom: '1rem', color: '#2c3e50' }}>Notification Method</h4>
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input 
            type="radio" 
            name="notificationMethod" 
            value="email" 
            checked={form.notificationMethod === 'email'} 
            onChange={handleChange}
          /> 
          Send via Email
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input 
            type="radio" 
            name="notificationMethod" 
            value="sms" 
            checked={form.notificationMethod === 'sms'} 
            onChange={handleChange}
          /> 
          Send via SMS
        </label>
      </div>

      {form.notificationMethod === 'email' && !form.email && (
        <div style={{ background: '#fff3cd', color: '#856404', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.9rem' }}>
          ⚠️ Email address is required to send credentials via email
        </div>
      )}

      {form.notificationMethod === 'sms' && (
        <div style={{ background: '#d1ecf1', color: '#0c5460', padding: '0.75rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.9rem' }}>
          ℹ️ Credentials will be sent to {form.telephone || 'the provided phone number'} via SMS
        </div>
      )}

      <button type="submit" disabled={loading} style={{ marginTop: '1.5rem' }}>
        {loading ? 'Registering...' : 'Register Shopkeeper'}
      </button>
    </form>
  );
}

// Shop Registration Sub-component
function ShopRegistrationForm({ onSuccess }) {
  const [form, setForm] = useState({
    name: '',
    location: ''
  });
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const res = await api.post('/shops', form);
      console.log('Create shop response:', res);
      // Backend returns { success: true, data: { shop } }
      const created = res?.data?.shop;
      
      if (!created) {
        throw new Error('Shop was created but response is missing shop data');
      }
      
      console.log('Created shop object:', created);
      setSuccess(`✅ Shop "${created.name}" has been successfully registered! It will now appear in all dropdowns.`);
      setForm({ name: '', location: '' });
      // Immediately call onSuccess to add shop to parent state
      if (typeof onSuccess === 'function') onSuccess(created);
    } catch (err) {
      console.error('Shop create error:', err);
      // Show detailed server error when available
      const serverMsg = err?.body?.message || err?.message || 'Failed to register shop';
      setError(serverMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div style={{ color: 'red', marginBottom: '1rem', background: '#ffe6e6', padding: '0.75rem', borderRadius: '4px' }}>{error}</div>}
      {success && <div style={{ color: '#155724', marginBottom: '1rem', background: '#d4edda', padding: '0.75rem', borderRadius: '4px' }}>{success}</div>}

      <label>Shop Name (required)</label>
      <input name="name" value={form.name} onChange={handleChange} required />

      <label>Location (required)</label>
      <input name="location" value={form.location} onChange={handleChange} required />

      {/* Shopkeeper details are optional and can be assigned later; hidden from initial registration form */}

      <button type="submit" disabled={loading} style={{ marginTop: '1.5rem' }}>
        {loading ? 'Registering...' : 'Register Shop'}
      </button>
    </form>
  );
}

// Add Farmer to Shop Sub-component
function AddFarmerToShopForm({ shops, farmers, onSuccess }) {
  const [form, setForm] = useState({
    farmerId: '',
    shopId: ''
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!form.farmerId || !form.shopId) {
      setError('Please select both a farmer and a shop');
      return;
    }

    setLoading(true);
    try {
      // This endpoint adds an existing farmer to a new shop
      await api.post('/farmers/add-to-shop', {
        farmerId: form.farmerId,
        shopId: form.shopId
      });
      alert('Farmer successfully added to shop');
      setForm({ farmerId: '', shopId: '' });
      onSuccess();
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Failed to add farmer to shop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      {error && <div style={{ color: 'red', marginBottom: '1rem', background: '#ffe6e6', padding: '0.75rem', borderRadius: '4px' }}>{error}</div>}

      <h3 style={{ marginBottom: '1rem', color: '#2c3e50' }}>Assign Existing Farmer to Another Shop</h3>
      <p style={{ color: '#6c757d', marginBottom: '1.5rem', fontSize: '0.95rem' }}>
        Select an existing farmer and a shop to assign them to. This allows a farmer to deliver milk to multiple shops.
      </p>

      <label>Select Farmer (required)</label>
      <select name="farmerId" value={form.farmerId} onChange={handleChange} required>
        <option value="">-- Select a farmer --</option>
        {farmers.map(farmer => (
          <option key={farmer._id} value={farmer._id}>
            {farmer.firstName} {farmer.lastName} (ID: {farmer.farmerId})
          </option>
        ))}
      </select>

      <label>Select Shop (required)</label>
      <select name="shopId" value={form.shopId} onChange={handleChange} required>
        <option value="">-- Select a shop --</option>
        {shops.map(shop => (
          <option key={shop._id} value={shop._id}>{shop.name || 'Unnamed Shop'}</option>
        ))}
      </select>

      <button type="submit" disabled={loading} style={{ marginTop: '1.5rem' }}>
        {loading ? 'Adding...' : 'Add Farmer to Shop'}
      </button>
    </form>
  );
}
// `UnifiedRegistration` is the default export declared at the top of the file.
