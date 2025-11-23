const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/auth');
const suggestionController = require('../controllers/suggestionController');

// Farmer: view own suggestions (specific route must come before generic /:id route)
router.get('/mine', authenticate, requireRole('farmer'), suggestionController.mySuggestions);

// Farmer or Shopkeeper: create a suggestion/complaint
router.post('/', authenticate, requireRole(['farmer', 'shopkeeper']), suggestionController.createSuggestion);

// Shopkeeper/Manager: list suggestions for their shop (or all for manager)
router.get('/', authenticate, requireRole(['shopkeeper', 'manager']), suggestionController.listSuggestions);

// Get single suggestion by id (authenticated users; controller will enforce access rules)
router.get('/:id', authenticate, suggestionController.getSuggestion);

// Update suggestion (authenticated users): shopkeepers/managers can change status/escalate/respond; farmers can append messages
router.put('/:id', authenticate, suggestionController.updateSuggestion);

// Delete suggestion (farmer may delete own suggestion; manager may delete any)
router.delete('/:id', authenticate, suggestionController.deleteSuggestion);

module.exports = router;
