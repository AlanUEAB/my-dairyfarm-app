import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api';
import SuggestionForm from '../../components/SuggestionForm';
import AuthContext from '../../context/AuthContext';

function ShopkeeperDashboard() {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  
  // State for live data
  const [totalFarmers, setTotalFarmers] = useState(0);
  const [notYetAppeared, setNotYetAppeared] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);

  // Get user info from auth context
  const shopkeeperName = auth?.user?.fullName || auth?.user?.username || 'Shopkeeper';
  const role = 'Shopkeeper';
  const shopName = auth?.user?.shop?.name || 'Dairy Shop'; // Adjust based on your user model

  // Fetch farmers and milk records on mount
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError('');

        // Fetch farmers for this shopkeeper's shop
        const farmersRes = await api.get('/farmers');
        const farmers = farmersRes || [];
        setTotalFarmers(farmers.length || 0);

        // Fetch milk records that haven't been approved/sent yet
        const milkRes = await api.get('/milk/recorded');
        const milkRecords = milkRes || [];
        // Count records that are in 'recorded' status (not approved or sent)
        const pending = milkRecords.filter(m => 
          m.status === 'recorded' || m.status === 'pending' || !m.status
        ).length;
        setNotYetAppeared(pending || 0);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
        setTotalFarmers(0);
        setNotYetAppeared(0);
      } finally {
        setLoading(false);
      }
    };

    if (auth?.isAuthenticated) {
      fetchDashboardData();
      // fetch recent suggestions for this shop
      (async function loadSuggestions(){
        setSuggestionsLoading(true);
        try{
          const res = await api.get('/suggestions?limit=5');
          setSuggestions(res.data || []);
        }catch(e){
          console.warn('Failed to load suggestions', e);
          setSuggestions([]);
        }finally{ setSuggestionsLoading(false); }
      })();
    }
  }, [auth?.isAuthenticated]);

  // Poll for new suggestions so that farmer-submitted complaints appear on the shopkeeper dashboard
  useEffect(() => {
    let mounted = true;
    if (!auth?.isAuthenticated) return;
    const interval = setInterval(async () => {
      try {
        const res = await api.get('/suggestions?limit=5');
        if (!mounted) return;
        setSuggestions(res.data || []);
      } catch (e) {
        // ignore poll errors
      }
    }, 10000); // every 10 seconds

    return () => { mounted = false; clearInterval(interval); };
  }, [auth?.isAuthenticated]);

  const handleOpen = (section) => {
    // Map sections to routes in the app
    switch (section) {
      case 'Register Farmers':
        return navigate('/farmers/register');
      case 'Enter Milk Data':
        return navigate('/milk/record');
      case 'Approve Milk & Send to Manager':
        // Shopkeeper review/approval page
        return navigate('/milk/recorded');
      case 'Payment Management':
        return navigate('/payments');
      case 'Suggestions & Complaints':
        // Shopkeepers should view the shop-level suggestions list (shopkeeper/manager endpoint)
        return navigate('/admin/suggestions');
      case 'Reports':
        return navigate('/shopkeeper/reports');
      case 'Farmers List':
        return navigate('/farmers');
      case "Today's deliveries":
        return navigate('/milk/records');
      default:
        console.log('Open section:', section);
        alert(`${section} — Open (placeholder)`);
    }
  };

  return (
    <div className="shopkeeper-dashboard p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-gray-600">Welcome, <span className="font-semibold">{shopkeeperName}</span></p>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500">{role}</div>
          <div className="text-lg font-medium">Shop: <span className="font-semibold">{shopName}</span></div>
        </div>
      </div>

      <section className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 mb-6">
        <h2 className="text-lg font-semibold mb-3">Shopkeeper Control</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <button
            onClick={() => handleOpen('Register Farmers')}
            className="flex items-center gap-3 p-4 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
          >
            <span className="text-2xl">👤</span>
            <div className="text-left">
              <div className="font-semibold">Register Farmers</div>
              <div className="text-sm text-gray-600">Add new farmers to the system</div>
            </div>
            <div className="ml-auto text-sm text-blue-600">Open</div>
          </button>

          <button
            onClick={() => handleOpen('Enter Milk Data')}
            className="flex items-center gap-3 p-4 rounded-lg bg-indigo-50 hover:bg-indigo-100 transition-colors"
          >
            <span className="text-2xl">🥛</span>
            <div className="text-left">
              <div className="font-semibold">Enter Milk Data</div>
              <div className="text-sm text-gray-600">Record milk delivered by each farmer</div>
            </div>
            <div className="ml-auto text-sm text-indigo-600">Open</div>
          </button>

          <button
            onClick={() => handleOpen('Approve Milk & Send to Manager')}
            className="flex items-center gap-3 p-4 rounded-lg bg-emerald-50 hover:bg-emerald-100 transition-colors"
          >
            <span className="text-2xl">✅</span>
            <div className="text-left">
              <div className="font-semibold">Approve Milk & Send</div>
              <div className="text-sm text-gray-600">Approve totals and forward to manager for payment</div>
            </div>
            <div className="ml-auto text-sm text-emerald-600">Open</div>
          </button>

          <button
            onClick={() => handleOpen('Suggestions & Complaints')}
            className="flex items-center gap-3 p-4 rounded-lg bg-yellow-50 hover:bg-yellow-100 transition-colors"
          >
            <span className="text-2xl">💬</span>
            <div className="text-left">
              <div className="font-semibold">Suggestions & Complaints</div>
              <div className="text-sm text-gray-600">Make a complaint or suggestion</div>
            </div>
            <div className="ml-auto text-sm text-yellow-700">Open</div>
          </button>

          <button
            onClick={() => handleOpen('Reports')}
            className="flex items-center gap-3 p-4 rounded-lg bg-sky-50 hover:bg-sky-100 transition-colors"
          >
            <span className="text-2xl">📊</span>
            <div className="text-left">
              <div className="font-semibold">Reports</div>
              <div className="text-sm text-gray-600">Generate milk data reports</div>
            </div>
            <div className="ml-auto text-sm text-sky-600">Open</div>
          </button>

          <button
            onClick={() => handleOpen('Farmers List')}
            className="flex items-center gap-3 p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
          >
            <span className="text-2xl">👥</span>
            <div className="text-left">
              <div className="font-semibold">Farmers List</div>
              <div className="text-sm text-gray-600">View farmers assigned to this shop</div>
            </div>
            <div className="ml-auto text-sm text-gray-700">Open</div>
          </button>
        </div>
      </section>

      <section className="mt-6 bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h3 className="text-lg font-semibold mb-3">Suggestions & Complaints</h3>

        {/* Inline submission form for shopkeepers */}
        <div style={{ marginBottom: 12 }}>
          <SuggestionForm onSubmitted={async () => {
            // refresh recent suggestions after submit
            try {
              setSuggestionsLoading(true);
              const res = await api.get('/suggestions?limit=5');
              setSuggestions(res.data || []);
            } catch (e) {
              console.warn('Failed to refresh suggestions', e);
            } finally {
              setSuggestionsLoading(false);
            }
          }} />
        </div>

        {/* recent suggestions list */}
        {suggestionsLoading ? (
          <div>Loading...</div>
        ) : suggestions.length === 0 ? (
          <div style={{ color: '#6b7280' }}>No recent suggestions</div>
        ) : (
          <div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {suggestions.map(s => (
                <li key={s._id} style={{ padding: '10px 0', borderBottom: '1px solid #f3f4f6' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{s.subject}</div>
                      <div style={{ marginTop: 6, color: '#374151' }}>{s.type} • {s.status}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{new Date(s.createdAt).toLocaleDateString()}</div>
                      {/* Allow shopkeeper to delete suggestions that belong to this shop */}
                      <button className="danger-btn" onClick={async () => {
                        // eslint-disable-next-line no-restricted-globals
                        if (!window.confirm('Delete this suggestion? This cannot be undone.')) return;
                        try {
                          await api.delete(`/suggestions/${s._id}`);
                          setSuggestions(prev => prev.filter(i => i._id !== s._id));
                        } catch (err) {
                          alert('Failed to delete: ' + (err.message || err));
                        }
                      }}>Delete</button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div style={{ marginTop: 8, textAlign: 'right' }}>
              <button className="secondary-btn" onClick={async () => {
                // toggle show all (load more) behavior
                if (!showAllSuggestions) {
                  try {
                    setSuggestionsLoading(true);
                    const res = await api.get('/suggestions?limit=100');
                    setSuggestions(res.data || []);
                    setShowAllSuggestions(true);
                  } catch (e) {
                    console.warn('Failed to load all suggestions', e);
                  } finally { setSuggestionsLoading(false); }
                } else {
                  // collapse back to recent 5
                  try { setSuggestionsLoading(true); const res = await api.get('/suggestions?limit=5'); setSuggestions(res.data || []); setShowAllSuggestions(false); } catch (e) { console.warn(e); } finally { setSuggestionsLoading(false); }
                }
              }}>{showAllSuggestions ? 'Show less' : 'Show all'}</button>
            </div>
          </div>
        )}
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-lg font-semibold mb-3">Today's deliveries</h3>
          <div className="text-gray-600">No deliveries scheduled (placeholder)</div>
          <div className="mt-4">
            <button
              onClick={() => handleOpen("Today's deliveries")}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              View
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-lg font-semibold mb-3">Farmers</h3>
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-500">Total Farmers</div>
              <div className="text-2xl font-bold">{totalFarmers}</div>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-500">Not yet appeared</div>
              <div className="text-2xl font-semibold text-red-600">{notYetAppeared}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ShopkeeperDashboard;
