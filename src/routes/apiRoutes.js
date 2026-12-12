const express = require('express');
const apiController = require('../controllers/apiController');

const router = express.Router();

router.get('/products/search', apiController.searchProducts);

router.get('/cart', apiController.getCart);
router.post('/cart/items', apiController.addToCart);
router.patch('/cart/items/:productId', apiController.updateCartItem);
router.delete('/cart/items/:productId', apiController.removeCartItem);
router.post('/cart/voucher', apiController.applyVoucher);

router.post('/favorites/toggle', apiController.toggleFavorite);
router.post('/newsletter', apiController.subscribeNewsletter);

module.exports = router;
