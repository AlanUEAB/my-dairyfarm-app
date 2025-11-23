import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../../api';

export default function ManagerSuggestions() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [newType, setNewType] = useState('suggestion');
  const [newSubject, setNewSubject] = useState('');
  const [newMessage, setNewMessage] = useState('');
  const [sendToAdmin, setSendToAdmin] = useState(false);
  const currentUser = JSON.parse(sessionStorage.getItem('user') || 'null');
  const [escalateConfirmId, setEscalateConfirmId] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        const loc = new URLSearchParams(window.location.search || '');
        const query = loc.toString() ? '?' + loc.toString() : '';
        const res = await api.get('/suggestions' + query);
        if (!mounted) return;
        setItems(res.data || []);
      } catch (err) {
        setError(err.message || 'Failed to load');
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, []);

  if (loading) return <div>Loading suggestions...</div>;
  if (error) return <div className="error">{error}</div>;

  return (
    <div>
      <h2>Suggestions & Complaints</h2>
      <div style={{ border: '1px solid #ddd', padding: 12, marginBottom: 12 }}>
        <h4>Create new suggestion / complaint</h4>
        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
          <select value={newType} onChange={e=>setNewType(e.target.value)}>
            <option value="suggestion">Suggestion</option>
            <option value="complaint">Complaint</option>
          </select>
          <input placeholder="Subject" value={newSubject} onChange={e=>setNewSubject(e.target.value)} style={{ flex: 1 }} />
        </div>
        <div>
          <textarea placeholder="Message" value={newMessage} onChange={e=>setNewMessage(e.target.value)} style={{ width: '100%', minHeight: 80 }} />
        </div>
        <div style={{ marginTop: 8, display: 'flex', gap: 8, alignItems: 'center' }}>
          <label>
            <input type="checkbox" checked={sendToAdmin} onChange={e=>setSendToAdmin(e.target.checked)} /> {currentUser?.role === 'manager' ? 'Send to shopkeeper' : 'Send to manager'}
          </label>
          <button onClick={async ()=>{
            if(!newSubject || !newMessage) return alert('Subject and message are required');
            setActionLoading(true);
            try{
              // Prevent managers from sending to another manager; only shopkeepers can escalate to manager
              const toAdminFlag = sendToAdmin && currentUser?.role !== 'manager';
              await api.post('/suggestions', { type: newType, subject: newSubject, message: newMessage, toAdmin: toAdminFlag });
              setNewSubject(''); setNewMessage(''); setSendToAdmin(false);
              const res = await api.get('/suggestions');
              setItems(res.data || []);
              alert('Suggestion created');
            }catch(err){
              alert('Failed to create suggestion: ' + (err.message || err));
            }finally{ setActionLoading(false); }
          }} disabled={actionLoading}>Send</button>
        </div>
      </div>
      {items.length === 0 && <div>No suggestions found</div>}
      <ul>
        {items.map(s => (
          <li key={s._id} style={{border: '1px solid #ddd', padding: 8, marginBottom: 8}}>
            <div><strong>{s.subject}</strong> — {s.type} — {new Date(s.createdAt).toLocaleString()}</div>
            <div>{typeof s.message === 'string' || typeof s.message === 'number' ? s.message : (s.message == null ? '' : JSON.stringify(s.message))}</div>
            <div>Farmer: {s.farmerId?.name || s.farmerId?.username || 'Unknown'}</div>
            <div>Status: {s.status}</div>
            {Array.isArray(s.messages) && s.messages.length > 0 && (
              <div style={{marginTop:8}}>
                <h4>Conversation</h4>
                {s.messages.map((m, idx) => (
                      <div key={idx} style={{padding:6, borderTop: '1px solid #eee'}}>
                        <div><small>{m.role} — {new Date(m.createdAt).toLocaleString()}</small></div>
                        <div>{typeof m.message === 'string' ? m.message : JSON.stringify(m.message)}</div>
                      </div>
                    ))}
              </div>
            )}

            <div style={{marginTop:8, display:'flex', gap:8}}>
              <button onClick={async ()=>{
                const msg = prompt('Enter response message to farmer:');
                if(!msg) return;
                setActionLoading(true);
                try{
                  await api.postSuggestionMessage(s._id, { message: msg });
                  // refresh
                  const res = await api.get('/suggestions');
                  setItems(res.data || []);
                }catch(err){
                  alert('Failed to send message: ' + (err.message||err));
                }finally{ setActionLoading(false); }
              }} disabled={actionLoading}>Respond</button>

              {currentUser?.role !== 'manager' && (
                <>
                  <button onClick={() => setEscalateConfirmId(s._id)} disabled={actionLoading || s.escalated}>Escalate to Manager</button>
                  {escalateConfirmId === s._id && (
                    <div style={{position:'fixed', left:0, top:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.35)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000}}>
                      <div style={{width:'90%', maxWidth: '420px', background:'#fff', padding:'18px', borderRadius:'8px', boxShadow:'0 6px 24px rgba(0,0,0,0.2)'}}>
                        <div style={{fontWeight:700, marginBottom:8}}>Confirm escalation</div>
                        <div style={{marginBottom:16}}>Are you sure you want to escalate this suggestion to admin?</div>
                        <div style={{display:'flex', justifyContent:'flex-end', gap:8}}>
                          <button onClick={() => setEscalateConfirmId(null)} style={{padding:'8px 12px', borderRadius:4, border:'1px solid #ddd', background:'#f0f0f0'}}>Cancel</button>
                          <button onClick={async () => {
                            setActionLoading(true);
                            try{
                              await api.postSuggestionMessage(s._id, { escalate: true, message: 'Escalated to admin' });
                              const res = await api.get('/suggestions');
                              setItems(res.data || []);
                              setEscalateConfirmId(null);
                            }catch(err){
                              alert('Failed to escalate: ' + (err.message||err));
                            }finally{ setActionLoading(false); }
                          }} style={{padding:'8px 12px', borderRadius:4, border:'none', background:'#d9534f', color:'#fff'}}>Escalate</button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
