const express = require('express');
const accountController = require('../controllers/accountController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/profile', requireAuth, accountController.profile);
router.post('/profile', requireAuth, accountController.updateProfile);
router.post('/profile/password', requireAuth, accountController.updatePassword);

router.get('/addresses', requireAuth, accountController.addresses);
router.post('/addresses', requireAuth, accountController.saveAddress);
router.post('/addresses/:id/default', requireAuth, accountController.setDefaultAddress);
router.post('/addresses/:id/delete', requireAuth, accountController.deleteAddress);

router.get('/orders', requireAuth, accountController.orders);
router.get('/orders/:id', requireAuth, accountController.orderDetail);
router.post('/orders/:id/cancel', requireAuth, accountController.cancelOrder);

router.get('/favorites', requireAuth, accountController.favorites);

module.exports = router;
