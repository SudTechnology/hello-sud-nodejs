require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/auth.routes');
const SudGIPAuth = require('sud-gip-auth-nodejs');

// 初始化应用
const app = express();

// 中间件
app.use(express.json());

// 初始化认证服务
const authService = new SudGIPAuth(
    process.env.APP_ID,
    process.env.APP_SECRET
);

// 注入认证服务到请求对象
app.use((req, res, next) => {
    req.authService = authService;
    next();
});

// 路由注册
app.use('/api', authRoutes);

// 错误处理中间件
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        ret_code: 1,
        ret_msg: 'Internal Server Error',
        sdk_error_code: 0,
        data: {}
    });
});

module.exports = app;