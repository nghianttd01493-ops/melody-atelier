const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAdmin } = require('../middlewares/auth');

const router = express.Router();

router.use(requireAdmin);

router.get('/', adminController.dashboard);

// Products
router.get('/products', adminController.products);
router.get('/products/add', adminController.addProductForm);
router.post('/products/add', adminController.createProduct);
router.get('/products/edit/:id', adminController.editProductForm);
router.post('/products/edit/:id', adminController.updateProduct);
router.delete('/products/:id', adminController.deleteProduct);
router.post('/products/delete/:id', adminController.deleteProduct);

// Categories
router.get('/categories', adminController.categories);
router.post('/categories', adminController.saveCategory);
router.delete('/categories/:id', adminController.deleteCategory);
router.post('/categories/delete/:id', adminController.deleteCategory);

// Brands
router.get('/brands', adminController.brands);
router.post('/brands', adminController.saveBrand);
router.delete('/brands/:id', adminController.deleteBrand);
router.post('/brands/delete/:id', adminController.deleteBrand);

// Orders
router.get('/orders', adminController.orders);
router.get('/orders/:id', adminController.orderDetail);
router.post('/orders/:id/status', adminController.updateOrderStatus);
router.patch('/orders/:id/status', adminController.updateOrderStatus);

// Inventory
router.get('/inventory', adminController.inventory);
router.patch('/inventory/:productId', adminController.updateInventory);
router.post('/inventory/:productId', adminController.updateInventory);

// Customers
router.get('/customers', adminController.customers);

// Vouchers
router.get('/vouchers', adminController.vouchers);
router.post('/vouchers', adminController.createVoucher);
router.patch('/vouchers/:id/toggle', adminController.toggleVoucher);
router.delete('/vouchers/:id', adminController.deleteVoucher);
router.post('/vouchers/delete/:id', adminController.deleteVoucher);

// Inquiries & Showroom Appointments
router.get('/inquiries', adminController.inquiries);
router.patch('/inquiries/:id/status', adminController.updateInquiryStatus);
router.delete('/inquiries/:id', adminController.deleteInquiry);

// Reviews Moderation
router.get('/reviews', adminController.reviews);
router.delete('/reviews/:id', adminController.deleteReview);

module.exports = router;
