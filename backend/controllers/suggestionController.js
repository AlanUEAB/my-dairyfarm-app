const Suggestion = require('../models/suggestion');
const User = require('../models/user');
const notificationService = require('../utils/notificationService');

// POST /api/suggestions  (farmer)
async function createSuggestion(req, res) {
    try {
      const { type, subject, message, farmerId: bodyFarmerId, toAdmin, target } = req.body;
      const user = req.user;
      // Allow farmers, shopkeepers and managers to create a suggestion via this endpoint.
      if (!user || !['farmer', 'shopkeeper', 'manager'].includes(user.role)) return res.status(403).json({ success: false, message: 'Only farmers, shopkeepers or managers can submit suggestions' });
    if (!type || !subject || !message) return res.status(400).json({ success: false, message: 'type, subject and message are required' });

    let shopId = null;
    let creatorId = user._id;
    let initialMessageRole = user.role;

    if (user.role === 'farmer') {
      // Determine shopId from farmer user or Farmer doc
      shopId = user.shopId || null;
      try {
        if (!shopId) {
          const Farmer = require('../models/farmer');
          const farmerDoc = await Farmer.findOne({ userId: user._id }).lean();
          if (farmerDoc && Array.isArray(farmerDoc.shops) && farmerDoc.shops.length > 0) {
            shopId = farmerDoc.shops[0].shopId;
          }
        }
      } catch (e) {
        console.warn('Could not resolve farmer shopId via Farmer model lookup', e.message);
      }
      if (!shopId) return res.status(400).json({ success: false, message: 'Farmer has no shop assigned; cannot create suggestion' });
    } else if (user.role === 'shopkeeper') {
      // Shopkeepers may create suggestions targeted to manager. Use shopkeeper's shopId if available (for context)
      shopId = user.shopId || null;
      // If shopkeeper is creating on behalf of a farmer, optional bodyFarmerId may be used
      if (bodyFarmerId) {
        // attach the farmerId as provided (assume caller validated it is a valid farmer)
      }
      if (!shopId) return res.status(400).json({ success: false, message: 'Shopkeeper has no shop assigned; cannot create suggestion' });
    }

    // Determine target and whether this should be escalated to manager.
    // target can be provided as 'shopkeeper' or 'manager'. If not provided, use toAdmin flag for backward compatibility.
    let finalTarget = 'shopkeeper';
    if (target === 'manager' || (!!toAdmin && (user.role === 'shopkeeper' || user.role === 'farmer'))) finalTarget = 'manager';
    // Managers creating suggestions default to manager target
    if (user.role === 'manager') finalTarget = 'manager';
    const escalated = finalTarget === 'manager';

    // initial message visibility depends on target: if targeting shopkeeper, visible to farmer and shopkeeper only.
    const initialVisible = finalTarget === 'manager' ? ['farmer', 'manager'] : ['farmer', 'shopkeeper'];

    // Build suggestion
    const suggestion = new Suggestion({
      farmerId: user.role === 'farmer' ? user._id : (bodyFarmerId || undefined),
      shopId,
      type,
      subject,
      message,
      target: finalTarget,
      messages: [{ sender: creatorId, role: initialMessageRole, message, visibleTo: initialVisible }],
      escalated
    });

    // If shopkeeper created and escalated, set forwarded metadata
    if (user.role === 'shopkeeper' && suggestion.escalated) {
      suggestion.forwardedBy = user._id;
      suggestion.forwardedAt = new Date();
      suggestion.status = 'forwarded';
    }

    await suggestion.save();
    return res.status(201).json({ success: true, data: suggestion });
  } catch (err) {
    console.error('createSuggestion error', err);
    // Handle validation errors from mongoose
    if (err.name === 'ValidationError') {
      // Collect first validation message
      const messages = Object.values(err.errors || {}).map(e => e.message).filter(Boolean);
      return res.status(400).json({ success: false, message: messages[0] || 'Invalid suggestion data' });
    }
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/suggestions  (shopkeeper/manager)
async function listSuggestions(req, res) {
  try {
    const user = req.user;
    const { status, type, page = 1, limit = 50 } = req.query;
    const q = {};
    // allow filtering by escalated flag: ?escalated=true
    if (typeof req.query.escalated !== 'undefined') {
      q.escalated = req.query.escalated === 'true' || req.query.escalated === true;
    }
    if (user.role === 'shopkeeper') {
      if (!user.shopId) return res.status(400).json({ success: false, message: 'Shopkeeper has no shop assigned' });
      q.shopId = user.shopId;
      // Shopkeepers should only see suggestions that were NOT escalated to manager (not escalated or escalated: false)
      // This prevents shopkeepers from seeing suggestions a farmer sent directly to manager
      if (typeof req.query.escalated === 'undefined') {
        q.escalated = false;
      }
    }
    // manager should by default only see items escalated to manager
    if (user.role === 'manager') {
      // If caller explicitly provided escalated query or asked for all, respect it.
      if (typeof req.query.escalated === 'undefined' && req.query.all !== 'true') {
        q.escalated = true;
      }
    }
    // non-manager without shop will see nothing unless filters provided
  if (status) q.status = status;
  if (type) q.type = type;

    const skip = (Math.max(1, parseInt(page, 10)) - 1) * parseInt(limit, 10);
    let [items, total] = await Promise.all([
      Suggestion.find(q).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit, 10))
        .populate('farmerId', 'name username')
        .populate('messages.sender', 'name username role')
        .lean(),
      Suggestion.countDocuments(q)
    ]);

    // Filter messages per item so requester only sees messages meant for their role or their user id
    const roleOrId = String(user.role) || '';
    const userIdStr = String(user._id);
    items = items.map(it => {
      const msgs = (it.messages || []).filter(m => {
        // Backwards-compatible: if visibleTo not set, assume visible to all
        if (!m.visibleTo || !Array.isArray(m.visibleTo) || m.visibleTo.length === 0) return true;
        // If visibleTo contains the requesting user's role or their id, include it
        if (m.visibleTo.includes(roleOrId)) return true;
        if (m.visibleTo.includes(userIdStr)) return true;
        return false;
      });
      return { ...it, messages: msgs };
    });

    return res.json({ success: true, data: items, meta: { total, page: parseInt(page, 10), limit: parseInt(limit, 10) } });
  } catch (err) {
    console.error('listSuggestions error', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/suggestions/mine  (farmer's own suggestions)
async function mySuggestions(req, res) {
  try {
    const user = req.user;
    if (!user || user.role !== 'farmer') return res.status(403).json({ success: false, message: 'Only farmers can view their suggestions' });
    const items = await Suggestion.find({ farmerId: user._id })
      .populate('messages.sender', 'name username role')
      .sort({ createdAt: -1 }).lean();

    console.log(`[MSUGG] Farmer ${user._id} fetching suggestions. Found ${items.length} total`);

    // Ensure only messages visible to this farmer are returned
    const userIdStr = String(user._id);
    const filtered = items.map(it => {
      const allMsgs = it.messages || [];
      const visibleMsgs = allMsgs.filter(m => {
        if (!m.visibleTo || !Array.isArray(m.visibleTo) || m.visibleTo.length === 0) return true;
        return m.visibleTo.includes('farmer') || m.visibleTo.includes(userIdStr);
      });
      console.log(`[MSUGG] Suggestion ${it._id}: ${allMsgs.length} total msgs -> ${visibleMsgs.length} visible`);
      return { ...it, messages: visibleMsgs };
    });

    return res.json({ success: true, data: filtered });
  } catch (err) {
    console.error('mySuggestions error', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// GET /api/suggestions/:id
async function getSuggestion(req, res) {
  try {
    const user = req.user;
    const id = req.params.id;
    const suggestion = await Suggestion.findById(id)
      .populate('farmerId', 'name username')
      .populate('messages.sender', 'name username role').lean();
    if (!suggestion) return res.status(404).json({ success: false, message: 'Suggestion not found' });
    if (user.role === 'shopkeeper' && suggestion.shopId.toString() !== (user.shopId || '').toString()) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }
    // Filter messages by visibility for the requesting user
    const roleOrId = String(user.role) || '';
    const userIdStr = String(user._id);
    const msgs = (suggestion.messages || []).filter(m => {
      if (!m.visibleTo || !Array.isArray(m.visibleTo) || m.visibleTo.length === 0) return true;
      if (m.visibleTo.includes(roleOrId)) return true;
      if (m.visibleTo.includes(userIdStr)) return true;
      return false;
    });

    suggestion.messages = msgs;
    return res.json({ success: true, data: suggestion });
  } catch (err) {
    console.error('getSuggestion error', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// PUT /api/suggestions/:id  (shopkeeper/manager can update status/response)
// update suggestion: allow shopkeeper/manager to set status/response, append messages, and escalate
async function updateSuggestion(req, res) {
  try {
    const user = req.user;
    const id = req.params.id;
    const { status, response, message, escalate } = req.body;
    const suggestion = await Suggestion.findById(id);
    if (!suggestion) return res.status(404).json({ success: false, message: 'Suggestion not found' });
    
    // Access control: shopkeeper can only update if it's their shop; manager can update if escalated to manager or all-access
    if (user.role === 'shopkeeper') {
      if (!user.shopId || suggestion.shopId.toString() !== user.shopId.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    } else if (user.role === 'manager') {
      // Manager can update if suggestion was escalated to manager OR is in their context
      if (!suggestion.escalated) {
        return res.status(403).json({ success: false, message: 'This suggestion was not escalated to you; you cannot modify it' });
      }
    } else if (user.role === 'farmer') {
      // Farmer can append messages (reply) to their own suggestion
      if (suggestion.farmerId?.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    } else {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    // Track if we added a message (for notification)
    let addedMessage = false;

    // Append message to conversation if provided
    if (message) {
      suggestion.messages = suggestion.messages || [];
      // Determine visibility for this new message. By default, replies are visible to the same audience as the suggestion target.
      let visible = [];
      if (suggestion.target === 'manager') {
        visible = ['manager', 'farmer'];
      } else {
        // shop-level
        visible = ['shopkeeper', 'farmer'];
      }
      // If the sender is a manager replying, ensure manager visibility
      if (user.role === 'manager' && !visible.includes('manager')) visible.push('manager');

      const newMsg = { sender: user._id, role: user.role, message, visibleTo: visible };
      suggestion.messages.push(newMsg);
      console.log(`[SUGGESTION] User ${user.role} added message to ${suggestion._id}. Visible to: ${visible.join(',')}`);
      addedMessage = true;
      
      // Auto-set status to 'reviewed' when a shopkeeper or manager replies (unless explicitly overridden)
      if (!status && (user.role === 'shopkeeper' || user.role === 'manager')) {
        suggestion.status = 'reviewed';
      }
    }

    if (status) suggestion.status = status;

    // Shopkeeper can forward to manager
    if (escalate && user.role === 'shopkeeper') {
      suggestion.escalated = true;
      suggestion.target = 'manager';
      suggestion.forwardedBy = user._id;
      suggestion.forwardedAt = new Date();
      if (status !== 'forwarded') {
        suggestion.status = 'forwarded';
      }
      // Add 'manager' to visibleTo for all existing messages so manager can see conversation history
      suggestion.messages = (suggestion.messages || []).map(m => {
        const vv = Array.isArray(m.visibleTo) ? m.visibleTo.slice() : [];
        if (!vv.includes('manager')) vv.push('manager');
        return Object.assign({}, m, { visibleTo: vv });
      });
    }

    if ((status && status !== 'pending') || message) {
      suggestion.reviewedBy = user._id;
    }

    await suggestion.save();
    
    // Populate sender for the response so client gets complete message data
    const populatedSuggestion = await Suggestion.findById(id)
      .populate('farmerId', 'name username')
      .populate('messages.sender', 'name username role')
      .lean();

    return res.json({ success: true, data: populatedSuggestion });
  } catch (err) {
    console.error('updateSuggestion error', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

// DELETE /api/suggestions/:id
async function deleteSuggestion(req, res) {
  try {
    const user = req.user;
    const id = req.params.id;
    const suggestion = await Suggestion.findById(id);
    if (!suggestion) return res.status(404).json({ success: false, message: 'Suggestion not found' });

    // Only allow farmer who created it to delete, or manager
    if (user.role === 'farmer') {
      if (!suggestion.farmerId || suggestion.farmerId.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    } else if (user.role === 'shopkeeper') {
      // Allow shopkeeper to delete suggestions belonging to their shop
      if (!user.shopId || suggestion.shopId.toString() !== user.shopId.toString()) {
        return res.status(403).json({ success: false, message: 'Forbidden' });
      }
    } else if (user.role !== 'manager') {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    await Suggestion.findByIdAndDelete(id);
    return res.json({ success: true, message: 'Suggestion deleted' });
  } catch (err) {
    console.error('deleteSuggestion error', err.message);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
}

module.exports = {
  createSuggestion,
  listSuggestions,
  getSuggestion,
  updateSuggestion,
  mySuggestions,
  // Allow deletion of suggestion
  deleteSuggestion
};
