/** Demonstrates the SDK sequence without implementing JWT signing in the server. */
class AuthService {
    constructor(auth) {
        this.auth = auth;
    }

    getCode(uid) {
        return { code: this.auth.getCode(uid).code };
    }

    getSSToken(code) {
        const user = this.auth.getUidByCode(code);
        if (!user.isSuccess) {
            return { errorCode: user.errorCode };
        }
        const token = this.auth.getSSToken(user.uid);
        return {
            data: {
                ss_token: token.token,
                expire_date: token.expireDate,
                user_info: this.mockUserInfo(user.uid)
            }
        };
    }

    updateSSToken(ssToken) {
        const user = this.auth.getUidBySSToken(ssToken);
        if (!user.isSuccess) {
            return { errorCode: user.errorCode };
        }
        const token = this.auth.getSSToken(user.uid);
        // Refresh issues another token; it does not revoke the previous token.
        return { data: { ss_token: token.token, expire_date: token.expireDate } };
    }

    mockUserInfo(uid) {
        // Only UID comes from the verified token. Replace the other demo values
        // with a lookup in your own user store; the avatar URL is a placeholder.
        return {
            uid,
            nick_name: 'Demo User',
            avatar_url: 'https://example.com/avatar.png',
            gender: 'female',
            is_ai: 0,
            ai_level: 0
        };
    }
}

module.exports = AuthService;
