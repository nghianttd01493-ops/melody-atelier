const express = require('express');
const shopController = require('../controllers/shopController');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.get('/', shopController.home);
router.get('/products', shopController.products);
router.get('/category/:slug', shopController.category);
router.get('/product/:slug', shopController.productDetail);
router.post('/product/:slug/reviews', requireAuth, shopController.postReview);

router.get('/cart', shopController.cart);
router.post('/cart/voucher', shopController.applyCartVoucher);

router.get('/checkout', requireAuth, shopController.checkout);
router.post('/checkout', requireAuth, shopController.postCheckout);
router.get('/order-success', requireAuth, shopController.orderSuccess);
router.post('/orders/:id/confirm-payment', requireAuth, shopController.confirmPayment);

router.get('/contact', shopController.contact);
router.post('/contact', shopController.postContact);

module.exports = router;
