require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const path = require('path');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const validator = require('validator');

const app = express();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// CORS configuration
const corsOptions = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://yourdomain.com'] // Replace with your actual domain
    : ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));

// Rate limiting
const generalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: { error: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs for auth routes
  message: { error: 'Too many authentication attempts, please try again later' },
  skipSuccessfulRequests: true,
});

app.use(generalLimiter);
app.use('/api/auth', authLimiter);
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
const MONGODB_URI = process.env.MONGODB_URI;
const BCRYPT_ROUNDS = parseInt(process.env.BCRYPT_ROUNDS) || 12;

// Environment validation
if (!MONGODB_URI) {
  console.error('MONGODB_URI not set. Copy .env.example to .env and edit it.');
  process.exit(1);
}

if (JWT_SECRET === 'dev_secret_change_me' && process.env.NODE_ENV === 'production') {
  console.error('JWT_SECRET must be changed in production!');
  process.exit(1);
}

// Input validation helpers
function validateUsername(username) {
  if (!username || typeof username !== 'string') return false;
  return username.length >= 3 && username.length <= 30 && /^[a-zA-Z0-9_]+$/.test(username);
}

function validatePassword(password) {
  if (!password || typeof password !== 'string') return false;
  return password.length >= 8 && password.length <= 128;
}

mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(()=>console.log('MongoDB connected'))
  .catch(err => { console.error('MongoDB connection error:', err); process.exit(1); });

const userSchema = new mongoose.Schema({ 
  username: { 
    type: String, 
    unique: true, 
    required: true,
    lowercase: true,
    trim: true,
    minlength: 3,
    maxlength: 30,
    match: /^[a-zA-Z0-9_]+$/
  }, 
  passwordHash: { 
    type: String, 
    required: true 
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLoginAt: {
    type: Date
  }
});

const vaultSchema = new mongoose.Schema({ 
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'User', 
    unique: true,
    required: true
  }, 
  blob: { 
    type: String 
  }, 
  meta: { 
    type: Object 
  }, 
  updatedAt: { 
    type: Number 
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const User = mongoose.model('User', userSchema);
const Vault = mongoose.model('Vault', vaultSchema);

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'no auth' });
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'bad auth' });
  try { const payload = jwt.verify(parts[1], JWT_SECRET); req.user = payload; next(); } catch (e) { return res.status(401).json({ error: 'invalid token' }); }
}

app.get('/', (req, res) => res.send('🔐 Password Vault API (MongoDB Atlas)'));

// User profile endpoint to verify session
app.get('/api/user/profile', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({
      id: user._id,
      username: user.username,
      createdAt: user.createdAt || 'Unknown'
    });
  } catch (error) {
    console.error('Profile retrieval error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

// Check username availability endpoint
app.get('/api/auth/check-username/:username', async (req, res) => {
  try {
    const { username } = req.params;
    
    if (!validateUsername(username)) {
      return res.status(400).json({ 
        available: false,
        error: 'Username must be 3-30 characters and contain only letters, numbers, and underscores' 
      });
    }
    
    const existingUser = await User.findOne({ username: username.toLowerCase() });
    
    res.json({ 
      available: !existingUser,
      username: username.toLowerCase(),
      message: existingUser ? 'Username is already taken' : 'Username is available'
    });
  } catch (error) {
    console.error('Username check error:', error);
    res.status(500).json({ available: false, error: 'Unable to check username availability' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Normalize username to lowercase for consistency
    const normalizedUsername = username.toLowerCase().trim();
    
    // Input validation
    if (!validateUsername(normalizedUsername)) {
      return res.status(400).json({ 
        error: 'Username must be 3-30 characters and contain only letters, numbers, and underscores' 
      });
    }
    
    if (!validatePassword(password)) {
      return res.status(400).json({ 
        error: 'Password must be 8-128 characters long' 
      });
    }
    
    // Check if username already exists (case-insensitive)
    const existingUser = await User.findOne({ username: normalizedUsername });
    if (existingUser) {
      return res.status(409).json({ 
        error: 'Username already exists',
        field: 'username',
        suggestion: `Try: ${normalizedUsername}${Math.floor(Math.random() * 999)}`
      });
    }
    
    // Hash password and create user
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = new User({ username: normalizedUsername, passwordHash: hash });
    
    try {
      await user.save();
    } catch (saveError) {
      // Handle potential race condition where user was created between check and save
      if (saveError.code === 11000) {
        return res.status(409).json({ 
          error: 'Username already exists',
          field: 'username',
          suggestion: `Try: ${normalizedUsername}${Math.floor(Math.random() * 999)}`
        });
      }
      throw saveError;
    }
    
    // Generate token
    const token = jwt.sign(
      { id: user._id, username: normalizedUsername }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );
    
    res.status(201).json({ 
      token, 
      username: normalizedUsername,
      message: 'Account created successfully!'
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Input validation
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    
    // Normalize username for case-insensitive lookup
    const normalizedUsername = username.toLowerCase().trim();
    
    // Find user (case-insensitive)
    const user = await User.findOne({ username: normalizedUsername });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Update last login time
    user.lastLoginAt = new Date();
    await user.save();
    
    // Generate token
    const token = jwt.sign(
      { id: user._id, username: user.username }, 
      JWT_SECRET, 
      { expiresIn: '7d' }
    );
    
    res.json({ 
      token, 
      username: user.username,
      message: 'Login successful!'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/vault', authMiddleware, async (req, res) => {
  try {
    // Ensure user can only access their own vault
    const vault = await Vault.findOne({ userId: req.user.id });
    if (!vault) {
      return res.json({ 
        blob: null, 
        meta: null, 
        message: 'No vault found for this user' 
      });
    }
    
    res.json({ 
      blob: vault.blob, 
      meta: vault.meta, 
      updatedAt: vault.updatedAt,
      userId: req.user.id // Include for verification
    });
  } catch (error) {
    console.error('Vault retrieval error:', error);
    res.status(500).json({ error: 'Failed to retrieve vault' });
  }
});

app.post('/api/vault', authMiddleware, async (req, res) => {
  try {
    const { blob, meta } = req.body;
    
    if (!blob) {
      return res.status(400).json({ error: 'Vault blob is required' });
    }
    
    const now = Date.now();
    
    // Find existing vault for this specific user
    let vault = await Vault.findOne({ userId: req.user.id });
    
    if (!vault) {
      // Create new vault for this user
      vault = new Vault({ 
        userId: req.user.id, 
        blob, 
        meta: meta || { createdAt: now, version: '2.0' }, 
        updatedAt: now 
      });
    } else {
      // Update existing vault (only for this user)
      vault.blob = blob;
      vault.meta = meta || vault.meta;
      vault.updatedAt = now;
    }
    
    await vault.save();
    
    res.json({ 
      ok: true, 
      updatedAt: now,
      userId: req.user.id,
      message: 'Vault saved successfully'
    });
  } catch (error) {
    console.error('Vault save error:', error);
    res.status(500).json({ error: 'Failed to save vault' });
  }
});

const clientBuildPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(clientBuildPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  if (req.method === 'GET') res.sendFile(path.join(clientBuildPath, 'index.html'), err => { if (err) next(); });
  else next();
});

app.listen(PORT, () => console.log('Server running on port', PORT));
