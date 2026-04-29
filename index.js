const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db');
const { sendOTP, sendDeactivationEmailToUser, sendDeactivationAlertToAdmin } = require('./src/utils/mailer');

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

// --- ROUTES ---

// Health Check
app.get('/', (req, res) => {
  res.send('Warehouse Management System API is running...');
});

// LOGIN ROUTE
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  
  try {
    const [users] = await db.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email address' });
    }

    const user = users[0];
    
    if (user.status === 'Inactive' || user.status === 'Deactivated') {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact Admin.' });
    }

    if (user.password !== password) {
      // Increment failed login attempts
      const newAttempts = user.failed_login_attempts + 1;
      
      if (newAttempts >= 3) {
        // Deactivate the account
        await db.execute('UPDATE users SET failed_login_attempts = ?, status = ? WHERE id = ?', [newAttempts, 'Deactivated', user.id]);
        
        // Find system admin email
        const [admins] = await db.execute('SELECT email FROM users WHERE role = ? LIMIT 1', ['System Admin']);
        const adminEmail = admins.length > 0 ? admins[0].email : 'premsanjukumar01@gmail.com';
        
        // Send emails asynchronously
        sendDeactivationEmailToUser(user.email).catch(console.error);
        sendDeactivationAlertToAdmin(adminEmail, user.name, user.email).catch(console.error);
        
        return res.status(403).json({ success: false, message: 'Account locked due to multiple failed login attempts. Check your email.' });
      } else {
        // Just update attempts and return error
        await db.execute('UPDATE users SET failed_login_attempts = ? WHERE id = ?', [newAttempts, user.id]);
        return res.status(401).json({ success: false, message: `Incorrect password. ${3 - newAttempts} attempts remaining.` });
      }
    }

    // On successful login, reset attempts to 0
    if (user.failed_login_attempts > 0) {
      await db.execute('UPDATE users SET failed_login_attempts = 0 WHERE id = ?', [user.id]);
    }
    
    res.json({ success: true, user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status
    }});
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET ALL EMPLOYEES
app.get('/api/employees', async (req, res) => {
  try {
    const [employees] = await db.execute('SELECT id, name, email, role, status FROM users');
    res.json(employees);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// REGISTER EMPLOYEE
app.post('/api/employees', async (req, res) => {
  const { name, email, password, role } = req.body;
  try {
    const [rows] = await db.execute(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?) RETURNING id',
      [name, email, password, role]
    );
    res.json({ success: true, id: rows[0].id });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE EMPLOYEE DETAILS
app.put('/api/employees/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, role, password } = req.body;
  
  try {
    if (password) {
      await db.execute(
        'UPDATE users SET name = ?, email = ?, role = ?, password = ? WHERE id = ?',
        [name, email, role, password, id]
      );
    } else {
      await db.execute(
        'UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?',
        [name, email, role, id]
      );
    }
    res.json({ success: true, message: 'Employee updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// UPDATE EMPLOYEE STATUS
app.put('/api/employees/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  try {
    if (status === 'Active') {
      // If activating, also reset failed login attempts
      await db.execute('UPDATE users SET status = ?, failed_login_attempts = 0 WHERE id = ?', [status, id]);
    } else {
      await db.execute('UPDATE users SET status = ? WHERE id = ?', [status, id]);
    }
    res.json({ success: true, status });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// FORGOT PASSWORD ROUTE
app.post('/api/forgot-password', async (req, res) => {
  const { email } = req.body;
  
  try {
    // 1. Check if user exists
    const [users] = await db.execute('SELECT id FROM users WHERE email = ?', [email]);
    
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'No account found with this email' });
    }

    // 2. Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 mins from now

    // 3. Store OTP in database
    await db.execute(
      'UPDATE users SET reset_otp = ?, otp_expiry = ? WHERE email = ?',
      [otp, expiry, email]
    );

    // 4. Send Email
    try {
      await sendOTP(email, otp);
      res.json({ success: true, message: 'OTP sent to your email' });
    } catch (mailError) {
      console.error('Mail Error:', mailError);
      // Even if mail fails, we return success for security (or maybe not for local dev?)
      // For local dev, let's show the error.
      res.status(500).json({ 
        success: false, 
        message: 'User found, but failed to send email. Check your SMTP settings in .env',
        error: mailError.message,
        dev_otp: otp // Help the user in dev mode
      });
    }
  } catch (error) {
    console.error('Forgot Password Error:', error);
    res.status(500).json({ success: false, message: 'Internal server error: ' + error.message });
  }
});

// VERIFY OTP & RESET PASSWORD
app.post('/api/reset-password', async (req, res) => {
  const { email, otp, newPassword } = req.body;
  
  try {
    const [users] = await db.execute(
      'SELECT id FROM users WHERE email = ? AND reset_otp = ? AND otp_expiry > NOW()',
      [email, otp]
    );

    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Update password, clear OTP, and reactivate account automatically
    await db.execute(
      "UPDATE users SET password = ?, reset_otp = NULL, otp_expiry = NULL, status = 'Active', failed_login_attempts = 0 WHERE email = ?",
      [newPassword, email]
    );

    res.json({ success: true, message: 'Password reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// CHANGE PASSWORD (while logged in)
app.post('/api/change-password', async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;
  
  try {
    const [users] = await db.execute(
      'SELECT id FROM users WHERE email = ? AND password = ?',
      [email, currentPassword]
    );

    if (users.length === 0) {
      return res.status(400).json({ success: false, message: 'Invalid current password' });
    }

    // Update password
    await db.execute(
      'UPDATE users SET password = ? WHERE email = ?',
      [newPassword, email]
    );

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

app.listen(PORT, () => {
  console.log('Server is running on port ' + PORT);
});
