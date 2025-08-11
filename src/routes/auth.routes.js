const express = require('express');
const router = express.Router();
const authController = require('../controllers/AuthController');

// 注册路由
router.get('/getCode', authController.getCode);
router.post('/getSSToken', authController.getSSToken);
router.post('/updateSSToken', authController.updateSSToken);

module.exports = router;