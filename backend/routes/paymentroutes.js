const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');
const { authenticate, requireRole } = require('../middleware/auth');
const { USER_ROLES } = require('../utils/constants');

// Auto-generate payment from milk records (Shopkeeper only)
router.post('/generate', authenticate, requireRole(USER_ROLES.SHOPKEEPER), paymentController.generatePayment);

// Farmer: list payments for the authenticated farmer (used by farmer UI)
router.get('/farmer/:userId', authenticate, requireRole(USER_ROLES.FARMER), paymentController.getPaymentsForFarmerUser);

// Manager initiates payment - approve and set payment method (Manager only)
router.post('/:id/initiate', authenticate, requireRole(USER_ROLES.MANAGER), paymentController.adminInitiatePayment);

// Shopkeeper approves payment and sends request to manager (Shopkeeper only)
router.post('/:id/approve', authenticate, requireRole(USER_ROLES.SHOPKEEPER), paymentController.managerApprovePayment);

// Shopkeeper confirms cash payment to farmer (Shopkeeper only)
router.post('/:id/manager-confirm', authenticate, requireRole(USER_ROLES.SHOPKEEPER), paymentController.managerConfirmPayment);

// Shopkeeper acknowledges manager notification (dismiss)
router.post('/:id/manager-ack', authenticate, requireRole(USER_ROLES.SHOPKEEPER), paymentController.managerAcknowledgePayment);

// List payments (available to shopkeepers, farmers and managers - filtered by role)
router.get('/', authenticate, paymentController.listPayments);

// Get manager payment processing queue (Manager only - shows approved MPESA/bank payments)
router.get('/queue', authenticate, requireRole(USER_ROLES.MANAGER), paymentController.getAdminPaymentQueue);

// Confirm payment receipt (Farmer only)
router.post('/:id/confirm', authenticate, requireRole(USER_ROLES.FARMER), paymentController.confirmPayment);

// Get payment details (available to both roles, authorization in controller)
router.get('/:id', authenticate, paymentController.getPaymentDetails);

module.exports = router;
