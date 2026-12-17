
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('crypto');
const { GoogleGenAI } = require('@google/genai');

console.log('LOADED SERVER FILE:', __filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET;
const MONGODB_URI = process.env.MONGODB_URI;

// Gemini configuration
const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  : null;

if (!MONGODB_URI || !JWT_SECRET || JWT_SECRET.length < 32) {
  console.error(
    'Configuration missing. Set MONGODB_URI and a JWT_SECRET of at least 32 characters in .env.'
  );
  process.exit(1);
}

// MIDDLEWARE
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// AUTH RATE LIMITER
app.use('/api/auth', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false
}));

// AI RATE LIMITER
const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many AI requests. Please try again later.'
  }
});

// COLLEGE EMAIL VALIDATION
function isCollegeEmail(email) {
  return /^[^\s@]+@bmsce\.ac\.in$/.test(email);
}

// HTML ESCAPING
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

// USER SCHEMA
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
  },
  resetTokenHash: {
    type: String,
    default: null
  },
  resetTokenExpires: {
    type: Date,
    default: null
  }
}, { timestamps: true });

// ITEM SCHEMA
const itemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  category: { type: String, required: true },
  condition: { type: String, required: true },
  type: { type: String, required: true },
  description: {
    type: String,
    required: true,
    maxlength: 1500
  },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// RESOURCE SCHEMA
const resourceSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  type: { type: String, required: true },
  semester: { type: String, required: true },
  link: { type: String, required: true },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// REQUEST SCHEMA
const requestSchema = new mongoose.Schema({
  itemId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Item',
    required: true
  },
  itemName: { type: String, required: true },
  owner: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'],
    default: 'Pending'
  }
}, { timestamps: true });

// MODELS
const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);
const Resource = mongoose.model('Resource', resourceSchema);
const Request = mongoose.model('Request', requestSchema);

// AUTHENTICATION HELPERS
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
    const token = header.startsWith('Bearer ')
      ? header.slice(7)
      : '';

    if (!token) {
      return res.status(401).json({
        message: 'Please log in again.'
      });
    }

    const payload = jwt.verify(token, JWT_SECRET);

    const user = await User.findById(payload.sub)
      .select('_id name email');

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

// RESPONSE FORMATTING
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

// FORGOT PASSWORD
app.post('/api/auth/forgot-password', async (req, res) => {
  const genericMessage =
    'If an account exists with this email, a password reset link will be sent.';

  let user = null;

  try {
    const email = String(req.body.email || '')
      .trim()
      .toLowerCase();

    if (!isCollegeEmail(email)) {
      return res.status(200).json({
        message: genericMessage
      });
    }

    user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({
        message: genericMessage
      });
    }

    if (
      !process.env.APP_URL ||
      !process.env.BREVO_API_KEY ||
      !process.env.BREVO_SENDER_EMAIL
    ) {
      throw new Error('Password reset email configuration missing.');
    }

    const resetToken = crypto.randomBytes(32).toString('hex');

    const resetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');

    user.resetTokenHash = resetTokenHash;
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);

    await user.save();

    const resetUrl =
      `${process.env.APP_URL.replace(/\/+$/, '')}/reset-password.html?token=${resetToken}`;

    const emailResponse = await fetch(
      'https://api.brevo.com/v3/smtp/email',
      {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          sender: {
            name: 'StudentHub',
            email: process.env.BREVO_SENDER_EMAIL
          },
          to: [{
            email: user.email,
            name: user.name
          }],
          subject: 'Reset your StudentHub password',
          htmlContent: `
            <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px">
              <h2>Reset your password</h2>
              <p>Hello ${escapeHtml(user.name)},</p>
              <p>We received a request to reset your StudentHub password.</p>
              <p>
                <a href="${resetUrl}"
                   style="background:#635bff;color:white;padding:12px 20px;text-decoration:none;border-radius:8px;display:inline-block">
                  Reset Password
                </a>
              </p>
              <p>This link expires in 15 minutes and can only be used once.</p>
              <p>If you did not request this, you can ignore this email.</p>
              <p>StudentHub Team</p>
            </div>
          `
        })
      }
    );

    if (!emailResponse.ok) {
      throw new Error(
        `Brevo email request failed: ${emailResponse.status}`
      );
    }

    return res.status(200).json({
      message: genericMessage
    });

  } catch (error) {
    console.error('Forgot password error:', error.message);

    // Invalidate the token if email sending fails
    if (user) {
      try {
        user.resetTokenHash = null;
        user.resetTokenExpires = null;
        await user.save();
      } catch (cleanupError) {
        console.error(
          'Reset token cleanup error:',
          cleanupError.message
        );
      }
    }

    return res.status(200).json({
      message: genericMessage
    });
  }
});

// RESET PASSWORD
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');

    const passwordPattern =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/;

    if (!/^[a-f0-9]{64}$/.test(token)) {
      return res.status(400).json({
        message: 'Invalid or expired reset link.'
      });
    }

    if (!passwordPattern.test(password)) {
      return res.status(400).json({
        message: 'Password must contain at least 8 characters, including uppercase, lowercase, a number and a special character.'
      });
    }

    const resetTokenHash = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.findOneAndUpdate(
      {
        resetTokenHash,
        resetTokenExpires: { $gt: new Date() }
      },
      {
        $set: {
          passwordHash,
          resetTokenHash: null,
          resetTokenExpires: null
        }
      },
      { new: true }
    );

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired reset link. Please request a new one.'
      });
    }

    return res.json({
      message: 'Password reset successfully. You can now log in.'
    });

  } catch (error) {
    console.error('Reset password error:', error.message);

    return res.status(500).json({
      message: 'Could not reset your password. Please try again.'
    });
  }
});

// STUDENTHUB AI CHATBOT


// STUDENTHUB AI CHATBOT - STREAMING VERSION

app.post('/api/ai/chat', auth, aiChatLimiter, async (req, res) => {
  try {
    if (!genAI) {
      return res.status(503).json({
        message: 'AI assistant is not configured.'
      });
    }

    const question = String(req.body.question || '').trim();

    if (!question || question.length > 1500) {
      return res.status(400).json({
        message: 'Enter a question of up to 1500 characters.'
      });
    }

    const startTime = Date.now();
    let firstTextReceived = false;

    const stream = await genAI.models.generateContentStream({
      model: 'gemini-3.8-flash',
      contents: question,
      
     config: {
       systemInstruction:
       'You are StudentHub AI, a friendly academic study assistant. Help college students with programming, mathematics, engineering and other academic subjects. Explain concepts simply, give short examples and answer directly. Avoid unnecessary introductions.',
       maxOutputTokens: 400,
       thinkingConfig: {
        thinkingLevel: 'LOW'
      }
    }

    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');

    res.flushHeaders();

    for await (const chunk of stream) {
      const text = chunk.text;

      if (text) {
        if (!firstTextReceived) {
          firstTextReceived = true;

          console.log(
            'Gemini time to first text:',
            ((Date.now() - startTime) / 1000).toFixed(2),
            'seconds'
          );
        }

        res.write(text);
      }
    }

    console.log(
      'Gemini total stream time:',
      ((Date.now() - startTime) / 1000).toFixed(2),
      'seconds'
    );

    res.end();

  } catch (error) {
    console.error('StudentHub AI error:', error.message);

    if (res.headersSent) {
      res.end('\n\nSorry, the response was interrupted. Please try again.');
    } else {
      res.status(500).json({
        message: 'AI assistant is temporarily unavailable. Please try again.'
      });
    }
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
  try {
    const docs = await Item.find()
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      items: docs.map(doc => cleanItem(doc))
    });
  } catch (error) {
    console.error('Get items error:', error.message);
    res.status(500).json({
      message: 'Could not load items.'
    });
  }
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
    console.error('Add item error:', error.message);

    res.status(500).json({
      message: 'Could not save the item.'
    });
  }
});

// GET STUDY RESOURCES
app.get('/api/resources', auth, async (req, res) => {
  try {
    const docs = await Resource.find()
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      resources: docs.map(doc => cleanResource(doc))
    });
  } catch (error) {
    console.error('Get resources error:', error.message);

    res.status(500).json({
      message: 'Could not load study resources.'
    });
  }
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
    console.error('Add resource error:', error.message);

    res.status(500).json({
      message: 'Could not save the study material.'
    });
  }
});

// GET REQUESTS
app.get('/api/requests', auth, async (req, res) => {
  try {
    const docs = await Request.find({
      requester: req.user._id
    })
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      requests: docs.map(doc => cleanRequest(doc))
    });
  } catch (error) {
    console.error('Get requests error:', error.message);

    res.status(500).json({
      message: 'Could not load requests.'
    });
  }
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
    console.error('Create request error:', error.message);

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
      : 'disconnected',
    ai: genAI ? 'configured' : 'not configured'
  });
});

// REGISTERED ROUTES
console.log(
  'Registered routes:',
  app._router.stack
    .filter(layer => layer.route)
    .map(layer => ({
      path: layer.route.path,
      methods: Object.keys(layer.route.methods)
    }))
);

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
  console.error(
    'Check your MongoDB URI, Atlas Network Access and database user permissions.'
  );
  process.exit(1);
});
