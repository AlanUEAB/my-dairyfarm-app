import React, { useEffect, useState } from 'react';
import api from '../api';

export default function MySuggestions(){
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const statusColors = {
    pending: '#FFA500',      // Orange
    reviewed: '#4169E1',     // Royal Blue
    resolved: '#228B22',     // Forest Green
    dismissed: '#808080',    // Gray
    forwarded: '#FF6347'     // Tomato (Red)
  };

  const statusLabels = {
    pending: '⏳ Pending',
    reviewed: '👀 Reviewed',
    resolved: '✅ Resolved',
    dismissed: '🚫 Dismissed',
    forwarded: '➡️ Forwarded'
  };

  // Colors for suggestion type
  const typeColors = {
    complaint: '#28a745', // green
    suggestion: '#0066cc' // blue
  };

  const loadSuggestions = async () => {
    try{
      const res = await api.getMySuggestions();
      return res.data || [];
    }catch(err){
      setError(err.message || 'Failed to load');
      return [];
    }
  };

  useEffect(()=>{
    let mounted = true;
    let isFirstLoad = true;
    let lastDataHash = '';
    
    async function load(){
      if (!mounted) return;
      try {
        const res = await api.getMySuggestions();
        if (!mounted) return;
        const newItems = res.data || [];
        
        // Create a simple hash to compare data without full JSON stringify
        const newHash = JSON.stringify(newItems.map(s => ({ _id: s._id, status: s.status, messages: s.messages?.length })));
        
        // Only update if data has actually changed
        if (newHash !== lastDataHash) {
          lastDataHash = newHash;
          setItems(newItems);
        }
        
        isFirstLoad = false;
      } catch(err){
        if (mounted) setError(err.message || 'Failed to load');
      }
    }
    
    load();

    // Auto-refresh every 10 seconds to show new replies
    const interval = setInterval(() => {
      if(mounted) load();
    }, 10000);

    return ()=> {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  const [expandedId, setExpandedId] = useState(null);
  const user = JSON.parse(sessionStorage.getItem('user') || 'null');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', message: '' }

  const handleDelete = async (id) => {
    setConfirmDeleteId(id);
  };

  const performDelete = async (id) => {
    try {
      await api.delete(`/suggestions/${id}`);
      // remove from state
      setItems(prev => prev.filter(i => i._id !== id));
      setExpandedId(null);
      setFeedback({ type: 'success', message: 'Deleted successfully' });
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to delete: ' + (err.message || 'Server error') });
    } finally {
      setConfirmDeleteId(null);
      // clear feedback after 3s
      setTimeout(() => setFeedback(null), 3000);
    }
  };

  const handleReplySubmit = async (suggestionId) => {
    if (!replyMessage.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a message' });
      setTimeout(() => setFeedback(null), 3000);
      return;
    }
    setSubmittingReply(true);
    try {
      await api.postSuggestionMessage(suggestionId, { message: replyMessage });
      setReplyMessage('');
      setReplyingTo(null);
      
      // Refresh suggestions after reply
      const newItems = await loadSuggestions();
      if (newItems && newItems.length > 0) {
        setItems(newItems);
        // applyFilterAndSort will be called automatically by useEffect
      }
      setFeedback({ type: 'success', message: 'Reply sent successfully' });
      setTimeout(() => setFeedback(null), 3000);
    } catch (err) {
      setFeedback({ type: 'error', message: 'Failed to send reply: ' + (err.message || 'Server error') });
      setTimeout(() => setFeedback(null), 4000);
    } finally {
      setSubmittingReply(false);
    }
  };

  if(error) return <div className="error" style={{padding: '20px', color: 'red'}}>{error}</div>;

  return (
    <div style={{padding: '20px', maxWidth: '900px', margin: '0 auto'}}>
      <h1 style={{color: '#2c3e50', marginBottom: '30px'}}>My Complaints & Suggestions</h1>

      {feedback && (
        <div style={{marginBottom: '12px', padding: '10px 14px', borderRadius: '6px', color: feedback.type === 'success' ? '#155724' : '#721c24', backgroundColor: feedback.type === 'success' ? '#d4edda' : '#f8d7da', border: '1px solid ' + (feedback.type === 'success' ? '#c3e6cb' : '#f5c6cb') }}>
          {feedback.message}
        </div>
      )}

      {confirmDeleteId && (
        <div style={{position:'fixed', left:0, top:0, right:0, bottom:0, backgroundColor:'rgba(0,0,0,0.35)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000}}>
          <div style={{width:'90%', maxWidth: '420px', background:'#fff', padding:'18px', borderRadius:'8px', boxShadow:'0 6px 24px rgba(0,0,0,0.2)'}}>
            <div style={{fontWeight:700, marginBottom:8}}>Confirm deletion</div>
            <div style={{marginBottom:16}}>Are you sure you want to delete this complaint/suggestion? This action cannot be undone.</div>
            <div style={{display:'flex', justifyContent:'flex-end', gap:8}}>
              <button onClick={() => setConfirmDeleteId(null)} style={{padding:'8px 12px', borderRadius:4, border:'1px solid #ddd', background:'#f0f0f0'}}>Cancel</button>
              <button onClick={() => performDelete(confirmDeleteId)} style={{padding:'8px 12px', borderRadius:4, border:'none', background:'#d9534f', color:'#fff'}}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {items.length === 0 && (
        <div style={{
          padding: '40px',
          textAlign: 'center',
          color: '#999',
          backgroundColor: '#f9f9f9',
          borderRadius: '8px'
        }}>
          No complaints or suggestions found
        </div>
      )}

      {/* Simple List View */}
      <div>
        {items.map(s => (
          <div key={s._id}>
            {/* Collapsed/List View */}
            {expandedId !== s._id && (
              <div style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 1fr 1fr',
                gap: '15px',
                padding: '15px',
                backgroundColor: '#fff',
                border: '1px solid #e0e0e0',
                borderLeft: `6px solid ${s.type === 'complaint' ? typeColors.complaint : 'transparent'}`,
                borderRadius: '6px',
                marginBottom: '12px',
                alignItems: 'center',
                fontSize: '14px'
              }}>
                {/* Title */}
                <div style={{fontWeight: '500', color: s.type === 'complaint' ? typeColors.complaint : '#2c3e50', wordBreak: 'break-word'}}>
                  {s.subject}
                </div>
                
                {/* Date */}
                <div style={{color: '#666', fontSize: '13px'}}>
                  {new Date(s.createdAt).toLocaleDateString()}
                </div>
                
                {/* Status */}
                <div style={{
                  display: 'inline-block',
                  padding: '4px 12px',
                  backgroundColor: statusColors[s.status] || '#999',
                  color: 'white',
                  borderRadius: '12px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>
                  {statusLabels[s.status] || s.status}
                </div>
                
                {/* View Details Button */}
                <button 
                  onClick={() => setExpandedId(s._id)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#0066cc',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '13px'
                  }}
                >
                  View Details
                </button>
              </div>
            )}

            {/* Expanded Details View */}
            {expandedId === s._id && (
              <div style={{
                padding: '20px',
                backgroundColor: '#fff',
                border: `2px solid ${statusColors[s.status] || '#ccc'}`,
                borderLeft: `5px solid ${statusColors[s.status] || '#ccc'}`,
                borderRadius: '6px',
                marginBottom: '12px'
              }}>
                {/* Header */}
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px'}}>
                  <div>
                    <h3 style={{margin: '0 0 8px 0', color: s.type === 'complaint' ? typeColors.complaint : '#2c3e50'}}>{s.subject}</h3>
                    <div style={{fontSize: '13px', color: '#666'}}>
                      {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <button 
                    onClick={() => setExpandedId(null)}
                    style={{
                      padding: '8px 12px',
                      backgroundColor: '#f0f0f0',
                      color: '#333',
                      border: '1px solid #ddd',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      fontWeight: '600'
                    }}
                  >
                    Close
                  </button>
                  {user && user.role === 'farmer' && (
                    <button
                      onClick={() => handleDelete(s._id)}
                      style={{
                        padding: '8px 12px',
                        marginLeft: '8px',
                        backgroundColor: '#d9534f',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontWeight: '600'
                      }}
                    >
                      🗑 Delete
                    </button>
                  )}
                </div>

                {/* Status Badge */}
                <div style={{
                  display: 'inline-block',
                  padding: '6px 14px',
                  backgroundColor: statusColors[s.status] || '#999',
                  color: 'white',
                  borderRadius: '16px',
                  fontWeight: 'bold',
                  marginBottom: '15px',
                  fontSize: '13px'
                }}>
                  {statusLabels[s.status] || s.status}
                </div>

                {/* Message */}
                <div style={{
                  backgroundColor: '#f9f9f9',
                  padding: '15px',
                  borderRadius: '6px',
                  marginBottom: '15px',
                  lineHeight: '1.6',
                  color: '#333'
                }}>
                  {typeof s.message === 'string' || typeof s.message === 'number' ? s.message : (s.message == null ? '' : JSON.stringify(s.message))}
                </div>

                {/* Forwarded Indicator */}
                {s.forwardedAt && (
                  <div style={{
                    padding: '10px',
                    backgroundColor: '#fff3cd',
                    border: '1px solid #ffc107',
                    borderRadius: '6px',
                    marginBottom: '15px',
                    fontSize: '13px',
                    color: '#856404'
                  }}>
                    ➡️ Forwarded to admin on {new Date(s.forwardedAt).toLocaleString()}
                  </div>
                )}

                {/* Message status summary (no conversation) */}
                <div style={{marginBottom: '15px', padding: '12px', backgroundColor: '#f8faf0', borderRadius: '6px', border: '1px solid #e6f4df'}}>
                  <div style={{fontSize: '14px', fontWeight: 600, color: s.status === 'pending' ? '#856404' : (s.status === 'reviewed' ? '#155724' : (s.status === 'forwarded' ? '#721c24' : '#155724'))}}>
                      {/* Show admin-specific copy when the suggestion has been escalated/forwarded */}
                      {s.status === 'pending' && (s.escalated || s.forwardedAt ? 'Waiting for manager reply' : 'Waiting for shopkeeper reply')}
                      {s.status === 'reviewed' && 'Seen by manager'}
                      {s.status === 'forwarded' && 'Forwarded to manager'}
                      {s.status === 'resolved' && 'Resolved'}
                      {s.status === 'dismissed' && 'Dismissed'}
                    </div>
                </div>

                {/* Reply Section */}
                {s.status !== 'resolved' && s.status !== 'dismissed' && (
                  <div style={{padding: '15px', backgroundColor: '#f0f0f0', borderRadius: '6px'}}>
                    {replyingTo === s._id ? (
                      <div>
                        <h4 style={{margin: '0 0 10px 0'}}>Send a Reply</h4>
                        <textarea 
                          value={replyMessage} 
                          onChange={e => setReplyMessage(e.target.value)}
                          placeholder="Type your reply..."
                          style={{
                            width: '100%',
                            minHeight: '80px',
                            padding: '10px',
                            borderRadius: '4px',
                            border: '1px solid #ccc',
                            fontSize: '13px',
                            fontFamily: 'Arial, sans-serif',
                            boxSizing: 'border-box'
                          }}
                          maxLength={2000}
                        />
                        <div style={{marginTop: '10px', display: 'flex', gap: '10px'}}>
                          <button 
                            onClick={() => handleReplySubmit(s._id)} 
                            disabled={submittingReply}
                            style={{
                              padding: '8px 16px',
                              backgroundColor: '#0066cc',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: submittingReply ? 'not-allowed' : 'pointer',
                              fontWeight: 'bold',
                              opacity: submittingReply ? 0.6 : 1,
                              fontSize: '13px'
                            }}
                          >
                            {submittingReply ? '⏳ Sending...' : 'Send'}
                          </button>
                          <button 
                            onClick={() => { setReplyingTo(null); setReplyMessage(''); }}
                            style={{
                              padding: '8px 16px',
                              backgroundColor: '#999',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '13px'
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button 
                        onClick={() => setReplyingTo(s._id)}
                        style={{
                          padding: '8px 16px',
                          backgroundColor: '#0066cc',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontWeight: '600',
                          fontSize: '13px'
                        }}
                      >
                        💬 Reply
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
