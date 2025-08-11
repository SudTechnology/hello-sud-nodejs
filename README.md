# SudGIP Auth Server Demo (Node.js)

A lightweight Node.js HTTP server implementation for SudGIP authentication services. This project provides a basic implementation of authentication APIs using the SudGIP Auth Node.js SDK, offering the same functionality as the PHP version with a modern Node.js architecture.

## Features

- Three core authentication APIs:
    - `getCode`: Generate authentication code by UID
    - `getSSToken`: Exchange code for SSToken and user information
    - `updateSSToken`: Refresh SSToken for extended access
- Consistent response formatting with the PHP version
- Environment configuration management
- Modular architecture for easy extension
- Built with Express.js for robust HTTP handling

## Prerequisites

- Node.js 14.x or higher
- npm or yarn
- SudGIP Auth Node.js SDK (automatically installed via npm)

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/sud-gip-auth-server-nodejs.git
   cd sud-gip-auth-server-nodejs
   ```
2. Install dependencies:
   ```bash
    npm install
   ```
3. Edit the .env file and set your APP_ID and APP_SECRET:
   ```bash
    APP_ID=your_actual_app_id
    APP_SECRET=your_actual_app_secret
    PORT=8000
   ```

## Running the Server
### Development Environment
Start the development server with:
```bash
  npm run dev
```
This will run the server with nodemon for automatic restarts when changes are detected.

### Production Environment
For production deployment, use:
```bash
  npm start
```

### Example Nginx Configuration:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Project Structure
```text
sud-gip-auth-server-nodejs/
├── src/
│   ├── controllers/        # API controllers
│   │   └── AuthController.js
│   ├── routes/             # Routing system
│   │   └── auth.routes.js
│   ├── app.js              # Application bootstrap
│   └── server.js           # Server entry point
├── .env                    # Environment configuration
├── package.json            # npm configuration
└── README.md               # Project documentation
```

## API Documentation
### 1. getCode (GET)
#### Endpoint:
**/api/getCode?uid={uid}**
#### Parameters:
- uid (required): User identifier
#### Response:
```json
{
    "ret_code": 0,
    "ret_msg": "",
    "data": {
        "code": "generated_code_here"
    }
}
```

### 2. getSSToken (POST)
#### Endpoint:
**/api/getSSToken**
#### Request Body (JSON)::
```json
{
  "code": "code_from_getCode"
}
```
#### Response:
```json
{
  "ret_code": 0,
  "ret_msg": "",
  "sdk_error_code": 0,
  "data": {
    "ss_token": "generated_sstoken_here",
    "expire_date": 1630417861359,
    "user_info": {
      "uid": "xxxxxxx",
      "nick_name": "萌萌",
      "avatar_url": "https://icon.png?128*128",
      "gender": "female",
      "is_ai": 0,
      "ai_level": 0
    }
  }
}
```

### 2. updateSSToken (POST)
#### Endpoint:
**/api/updateSSToken**
#### Request Body (JSON)::
```json
{
  "ss_token": "current_sstoken_here"
}
```
#### Response:
```json
{
  "ret_code": 0,
  "ret_msg": "",
  "sdk_error_code": 0,
  "data": {
    "ss_token": "updated_sstoken_here",
    "expire_date": 1630580156184
  }
}
```

## Error Handling
All API responses follow a standardized format:
```json
{
    "ret_code": 0,          // 0 for success, non-zero for errors
    "ret_msg": "",          // Error message (empty for success)
    "sdk_error_code": 0,    // SDK-specific error code
    "data": {}              // Response data payload
}
```
Common error codes:
- ret_code: 1: General error
- sdk_error_code: 1005: Token validation failed

## License
This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments
- SudGIP Auth Node.js SDK: https://www.npmjs.com/package/sud-gip-auth-nodejs
- Express.js: https://expressjs.com/
- dotenv: https://github.com/motdotla/dotenv