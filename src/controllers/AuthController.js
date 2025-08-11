class AuthController {
    /**
     * 生成认证码
     * @param {Request} req
     * @param {Response} res
     */
    async getCode(req, res) {
        const { uid } = req.query;

        if (!uid) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: 'Missing uid parameter',
                sdk_error_code: 0,
                data: {}
            });
        }

        try {
            // 假设 getCode 方法返回 { code: "xxx", expireDate: 123456 }
            const codeData = await req.authService.getCode(uid);

            // 修正响应格式：直接将 code 和 expireDate 放入 data 中
            return res.json({
                ret_code: 0,
                ret_msg: '',
                sdk_error_code: 0,
                data: {
                    code: codeData.code,       // 直接提取 code
                    expireDate: codeData.expireDate  // 直接提取 expireDate
                }
            });
        } catch (error) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: error.message,
                sdk_error_code: 0,
                data: {}
            });
        }
    }

    /**
     * 交换SSToken和用户信息
     * @param {Request} req
     * @param {Response} res
     */
    async getSSToken(req, res) {
        const { code } = req.body;

        if (!code) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: 'Missing code parameter',
                sdk_error_code: 0,
                data: {}
            });
        }

        try {
            // 通过code获取uid
            const uidResponse = await req.authService.getUidByCode(code);
            if (!uidResponse.isSuccess) {
                return res.status(400).json({
                    ret_code: 1,
                    ret_msg: '',
                    sdk_error_code: uidResponse.errorCode,
                    data: {}
                });
            }

            // 获取SSToken
            const sstokenObj = await req.authService.getSSToken(uidResponse.uid);

            return res.json({
                ret_code: 0,
                ret_msg: '',
                sdk_error_code: 0,
                data: {
                    ss_token: sstokenObj.token,
                    expire_date: sstokenObj.expireDate,
                    user_info: {
                        uid: uidResponse.uid,
                        nick_name: '萌萌',
                        avatar_url: 'https://icon.png?128*128',
                        gender: 'female',
                        is_ai: 0,
                        ai_level: 0
                    }
                }
            });
        } catch (error) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: error.message,
                sdk_error_code: 0,
                data: {}
            });
        }
    }

    /**
     * 刷新SSToken
     * @param {Request} req
     * @param {Response} res
     */
    async updateSSToken(req, res) {
        const { ss_token } = req.body;

        if (!ss_token) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: 'Missing ss_token parameter',
                sdk_error_code: 0,
                data: {}
            });
        }

        try {
            // 通过SSToken获取uid
            const uidResponse = await req.authService.getUidBySSToken(ss_token);
            if (!uidResponse.isSuccess) {
                return res.status(400).json({
                    ret_code: 1,
                    ret_msg: '',
                    sdk_error_code: uidResponse.errorCode,
                    data: {}
                });
            }

            // 生成新的SSToken
            const newSSTokenObj = await req.authService.getSSToken(uidResponse.uid);

            return res.json({
                ret_code: 0,
                ret_msg: '',
                sdk_error_code: 0,
                data: {
                    ss_token: newSSTokenObj.token,
                    expire_date: newSSTokenObj.expireDate
                }
            });
        } catch (error) {
            return res.status(400).json({
                ret_code: 1,
                ret_msg: error.message,
                sdk_error_code: 0,
                data: {}
            });
        }
    }
}

module.exports = new AuthController();