# 🔐 Password Vault

A secure, full-stack password manager built with React and Node.js, featuring client-side encryption using libsodium.

## ✨ Features

- **🔒 End-to-End Encryption**: Passwords are encrypted client-side before being sent to the server
- **🎨 Modern UI**: Dark theme with responsive design
- **📱 Mobile Friendly**: Works seamlessly on all devices
- **🏷️ Categorization**: Organize passwords by category (Personal, Work, Finance, etc.)
- **🔍 Search & Filter**: Quickly find passwords with search and category filters
- **📋 One-Click Copy**: Copy usernames and passwords to clipboard
- **🎲 Password Generator**: Generate strong, random passwords
- **📤 Import/Export**: Backup and restore your vault data
- **⚡ Real-time Saving**: Automatic encryption and secure storage

## 🛡️ Security Features

- **Client-side encryption** using libsodium (XChaCha20-Poly1305)
- **Argon2id key derivation** for password hashing
- **JWT authentication** with secure tokens
- **Rate limiting** to prevent brute force attacks
- **Input validation** and sanitization
- **CORS protection** with configurable origins
- **Security headers** via Helmet.js

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- MongoDB (local or MongoDB Atlas)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd password_vault_uiux_v2
   ```

2. **Install dependencies**
   ```bash
   npm run install-all
   ```

3. **Set up environment variables**
   ```bash
   # Copy environment templates
   cp .env.example .env
   cp client/.env.example client/.env
   
   # Edit .env files with your configuration
   ```

4. **Configure MongoDB**
   - For local MongoDB: `mongodb://localhost:27017/password-vault`
   - For MongoDB Atlas: Get connection string from your cluster

5. **Start development servers**
   ```bash
   npm run dev
   ```

   This runs both the backend (port 4000) and frontend (port 5173) concurrently.

6. **Open your browser**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:4000

## 📁 Project Structure

```
password_vault_uiux_v2/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── Auth.jsx    # Login/Register component
│   │   │   ├── VaultEditor.jsx # Main vault interface
│   │   │   └── ErrorBoundary.jsx # Error handling
│   │   ├── crypto.js       # Client-side encryption
│   │   ├── App.jsx         # Main app component
│   │   ├── main.jsx        # App entry point
│   │   └── styles.css      # Global styles
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/                 # Node.js backend
│   ├── index.js           # Express server
│   └── package.json
├── .env.example           # Environment template
├── package.json           # Root package.json
└── README.md
```

## 🔧 Configuration

### Environment Variables

**Root `.env`:**
```env
MONGODB_URI=mongodb://localhost:27017/password-vault
JWT_SECRET=your-super-secret-jwt-key
PORT=4000
NODE_ENV=development
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

**Client `.env`:**
```env
VITE_API_BASE=http://localhost:4000
VITE_APP_NAME="Password Vault"
VITE_APP_VERSION="2.0.0"
```

## 🎯 Usage

### Creating an Account
1. Open the application
2. Click "Switch" to register
3. Enter a username and strong password
4. Create your vault passphrase (used for encryption)

### Managing Passwords
- **Add**: Click "➕ Add Item" to create new password entries
- **Edit**: Click on any field to edit in-place
- **Copy**: Use 📋 buttons to copy credentials to clipboard
- **Generate**: Use 🎲 to generate strong passwords
- **Delete**: Use 🗑️ to remove entries (with confirmation)
- **Search**: Use the search bar to find specific entries
- **Filter**: Select categories to filter your passwords

### Data Management
- **Export**: Download your encrypted vault as JSON
- **Import**: Upload previously exported vault files
- **Backup**: Regular exports are recommended for data safety

## 🔐 Security Architecture

### Encryption Flow
1. **Key Derivation**: User passphrase → Argon2id → 256-bit key
2. **Encryption**: Vault data → XChaCha20-Poly1305 → Encrypted blob
3. **Storage**: Only encrypted data is sent to/stored on server
4. **Decryption**: Retrieved blob → Client decryption → Plain text vault

### Authentication
- Passwords hashed with bcrypt (12 rounds)
- JWT tokens for session management
- Rate limiting on authentication endpoints
- Secure token storage in localStorage

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Setup
1. Set `NODE_ENV=production`
2. Use strong, unique `JWT_SECRET`
3. Configure MongoDB Atlas or production database
4. Set appropriate CORS origins
5. Use HTTPS in production
6. Configure rate limiting for your use case

### Recommended Production Setup
- **Database**: MongoDB Atlas with encryption at rest
- **Hosting**: Railway, Render, or similar Node.js hosts
- **CDN**: Serve static assets via CDN
- **Monitoring**: Application monitoring and error tracking
- **Backups**: Regular database backups

## 🧪 Development

### Available Scripts
- `npm run dev` - Start development servers
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run install-all` - Install all dependencies

### Code Style
- Modern ES6+ JavaScript
- React functional components with hooks
- Consistent error handling
- Responsive CSS design
- Security-first approach

## 🔍 Troubleshooting

### Common Issues

**"Failed to load vault"**
- Check MongoDB connection
- Verify JWT token validity
- Ensure correct passphrase

**"Encryption error"**
- Verify passphrase matches the one used to encrypt
- Check for corrupted vault data

**"Rate limit exceeded"**
- Wait for rate limit window to reset
- Check rate limit configuration

### Debug Mode
Set `NODE_ENV=development` to enable:
- Detailed error messages
- Console logging
- Development error boundaries

## 📄 License

This project is for educational and personal use. Please review the license file for specific terms.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 🔒 Security Notice

This application handles sensitive data. Please:
- Use strong, unique passphrases
- Keep regular backups
- Use HTTPS in production
- Keep dependencies updated
- Review code before deploying

## 📞 Support

For issues and questions:
- Check the troubleshooting section
- Review error logs
- Open an issue on the repository

---

**⚠️ Important**: This is a personal password manager. Always maintain backups and use strong passphrases for maximum security.