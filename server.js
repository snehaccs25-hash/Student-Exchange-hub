
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('Configuration missing. Set MONGODB_URI and a JWT_SECRET of at least 32 characters in .env.');
  process.exit(1);
}

// Middleware
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

function isCollegeEmail(email) {
  return /^[^\s@]+@bmsce\.ac\.in$/.test(email);
}

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  passwordHash: {
    type: String,
    required: true
  }
}, { timestamps: true });

const itemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true },
  condition: { type: String, required: true },
  type: { type: String, required: true },
  description: { type: String, required: true, maxlength: 1500 },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const resourceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 150 },
  subject: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, required: true },
  semester: { type: String, required: true },
  link: { type: String, required: true },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

const requestSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
  itemName: { type: String, required: true },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
    default: 'Pending'
  }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);
const Resource = mongoose.model('Resource', resourceSchema);
const Request = mongoose.model('Request', requestSchema);

// Authentication helpers
function makeToken(user) {
  return jwt.sign(
    { sub: user._id.toString() },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

async function auth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';

    if (!token) {
      return res.status(401).json({ message: 'Please log in again.' });
    }

    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.sub).select('_id name email');

    if (!user) {
      return res.status(401).json({
        message: 'Account not found. Please log in again.'
      });
    }

    req.user = user;
    next();
  } catch (_) {
    return res.status(401).json({
      message: 'Your session expired. Please log in again.'
    });
  }
}

// Response formatting helpers
function cleanItem(doc) {
  return {
    id: doc._id.toString(),
    name: doc.name,
    category: doc.category,
    condition: doc.condition,
    type: doc.type,
    description: doc.description,
    owner: doc.owner,
    email: doc.email,
    createdAt: doc.createdAt.getTime()
  };
}

function cleanResource(doc) {
  return {
    id: doc._id.toString(),
    title: doc.title,
    subject: doc.subject,
    type: doc.type,
    semester: doc.semester,
    link: doc.link,
    owner: doc.owner,
    email: doc.email,
    createdAt: doc.createdAt.getTime()
  };
}

function cleanRequest(doc) {
  return {
    id: doc._id.toString(),
    itemId: doc.itemId.toString(),
    itemName: doc.itemName,
    owner: doc.owner,
    email: doc.email,
    status: doc.status,
    createdAt: doc.createdAt.getTime()
  };
}

// REGISTER
app.post('/api/auth/register', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!name || !isCollegeEmail(email) || password.length < 8) {
      return res.status(400).json({
        message: 'Please use a valid @bmsce.ac.in college email and a password of at least 8 characters.'
      });
    }

    const exists = await User.findOne({ email });

    if (exists) {
      return res.status(409).json({
        message: 'This email is already registered. Please log in.'
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await User.create({
      name,
      email,
      passwordHash
    });

    return res.status(201).json({
      message: 'Account created successfully.'
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: 'This email is already registered. Please log in.'
      });
    }

    console.error('Registration error:', error.message);

    return res.status(500).json({
      message: 'Could not create your account. Please try again.'
    });
  }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!isCollegeEmail(email)) {
      return res.status(400).json({
        message: 'Please use your @bmsce.ac.in college email.'
      });
    }

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        message: 'Invalid email or password.'
      });
    }

    return res.json({
      token: makeToken(user),
      user: {
        name: user.name,
        email: user.email
      }
    });

  } catch (error) {
    console.error('Login error:', error.message);

    return res.status(500).json({
      message: 'Login failed. Please try again.'
    });
  }
});

// CURRENT USER
app.get('/api/auth/me', auth, (req, res) => {
  res.json({
    user: {
      name: req.user.name,
      email: req.user.email
    }
  });
});

// GET ITEMS
app.get('/api/items', auth, async (req, res) => {
  const docs = await Item.find().sort({ createdAt: 1 }).lean();

  res.json({
    items: docs.map(doc => cleanItem(doc))
  });
});

// ADD ITEM
app.post('/api/items', auth, async (req, res) => {
  try {
    const { name, category, condition, type, description } = req.body;

    if (![name, category, condition, type, description]
      .every(v => typeof v === 'string' && v.trim())) {
      return res.status(400).json({
        message: 'Please complete all item fields.'
      });
    }

    const doc = await Item.create({
      name: name.trim(),
      category,
      condition,
      type,
      description: description.trim(),
      owner: req.user.name,
      email: req.user.email,
      user: req.user._id
    });

    res.status(201).json({
      item: cleanItem(doc)
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: 'Could not save the item.'
    });
  }
});

// GET STUDY RESOURCES
app.get('/api/resources', auth, async (req, res) => {
  const docs = await Resource.find().sort({ createdAt: 1 }).lean();

  res.json({
    resources: docs.map(doc => cleanResource(doc))
  });
});

// ADD STUDY RESOURCE
app.post('/api/resources', auth, async (req, res) => {
  try {
    const { title, subject, type, semester, link } = req.body;

    let parsed;

    try {
      parsed = new URL(link);
    } catch (_) {
      return res.status(400).json({
        message: 'Enter a valid resource URL.'
      });
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return res.status(400).json({
        message: 'Only http and https links are allowed.'
      });
    }

    if (![title, subject, type, semester]
      .every(v => typeof v === 'string' && v.trim())) {
      return res.status(400).json({
        message: 'Please complete all study material fields.'
      });
    }

    const doc = await Resource.create({
      title: title.trim(),
      subject: subject.trim(),
      type,
      semester,
      link: parsed.href,
      owner: req.user.name,
      email: req.user.email,
      user: req.user._id
    });

    res.status(201).json({
      resource: cleanResource(doc)
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: 'Could not save the study material.'
    });
  }
});

// GET REQUESTS
app.get('/api/requests', auth, async (req, res) => {
  const docs = await Request.find({
    requester: req.user._id
  }).sort({ createdAt: 1 }).lean();

  res.json({
    requests: docs.map(doc => cleanRequest(doc))
  });
});

// CREATE REQUEST
app.post('/api/requests', auth, async (req, res) => {
  try {
    const item = await Item.findById(req.body.itemId);

    if (!item) {
      return res.status(404).json({
        message: 'This item is no longer available.'
      });
    }

    if (item.user.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'You cannot request your own item.'
      });
    }

    const exists = await Request.findOne({
      itemId: item._id,
      requester: req.user._id,
      status: { $in: ['Pending', 'Approved'] }
    });

    if (exists) {
      return res.status(409).json({
        message: 'You have already requested this item.'
      });
    }

    const doc = await Request.create({
      itemId: item._id,
      itemName: item.name,
      owner: item.owner,
      email: req.user.email,
      requester: req.user._id
    });

    res.status(201).json({
      request: cleanRequest(doc)
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      message: 'Could not submit your request.'
    });
  }
});

// HEALTH CHECK
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    database: mongoose.connection.readyState === 1
      ? 'connected'
      : 'disconnected'
  });
});

// FRONTEND FALLBACK
app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ERROR HANDLER
app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    message: 'Unexpected server error.'
  });
});

// CONNECT DATABASE AND START SERVER
mongoose.connect(MONGODB_URI, {
  serverSelectionTimeoutMS: 12000
})
.then(() => {
  console.log('MongoDB connected successfully.');

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudentHub is running on port ${PORT}`);
  });
})
.catch(error => {
  console.error('MongoDB connection failed:', error.message);
  console.error('Check your MongoDB URI, Atlas Network Access and database user permissions.');
  process.exit(1);
});
