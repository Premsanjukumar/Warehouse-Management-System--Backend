const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: process.env.EMAIL_PORT == 465, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendOTP = async (email, otp) => {
  const mailOptions = {
    from: `"Warehouse Management System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="color: #0f172a; text-align: center;">Password Reset Request</h2>
        <p style="color: #64748b; font-size: 16px;">Hello,</p>
        <p style="color: #64748b; font-size: 16px;">We received a request to reset your password for the Warehouse Management System. Use the following 6-digit OTP to proceed:</p>
        <div style="background-color: #f8fafc; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
          <span style="font-size: 32px; font-weight: bold; color: #5046e5; letter-spacing: 4px;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 14px;">This OTP will expire in 10 minutes. If you did not request a password reset, please ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Warehouse Management System &copy; 2026</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

const sendDeactivationEmailToUser = async (email) => {
  const mailOptions = {
    from: `"Warehouse Management System" <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Account Deactivated - Multiple Failed Login Attempts',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #fee2e2; border-radius: 12px; padding: 24px;">
        <h2 style="color: #b91c1c; text-align: center;">Account Locked</h2>
        <p style="color: #64748b; font-size: 16px;">Hello,</p>
        <p style="color: #64748b; font-size: 16px;">Your account for the Warehouse Management System has been deactivated due to multiple consecutive failed login attempts (incorrect password).</p>
        <div style="background-color: #fef2f2; border-radius: 8px; padding: 16px; margin: 24px 0; border: 1px solid #fecaca;">
          <p style="color: #991b1b; font-size: 15px; margin: 0; font-weight: bold;">For your security, your account status has been changed to Deactivated.</p>
        </div>
        <p style="color: #64748b; font-size: 14px;">If you wish to regain access to the system, please contact your System Administrator to verify your identity and reactivate your account.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Warehouse Management System &copy; 2026</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

const sendDeactivationAlertToAdmin = async (adminEmail, userName, userEmail) => {
  const now = new Date();
  const dateTimeString = now.toLocaleString('en-US', { 
    dateStyle: 'medium', 
    timeStyle: 'short' 
  });

  const mailOptions = {
    from: `"WMS Security System" <${process.env.EMAIL_USER}>`,
    to: adminEmail,
    subject: `SECURITY ALERT: Account Locked (${userEmail})`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <h2 style="color: #0f172a; text-align: center;">Security Alert</h2>
        <p style="color: #64748b; font-size: 16px;">Admin Action Required,</p>
        <p style="color: #64748b; font-size: 16px;">An employee account has triggered our security protocols and has been automatically deactivated.</p>
        <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
          <tr>
            <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; background-color: #f8fafc; width: 35%;">User Name</td>
            <td style="padding: 12px; border: 1px solid #e2e8f0;">${userName}</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; background-color: #f8fafc;">User Email</td>
            <td style="padding: 12px; border: 1px solid #e2e8f0;"><a href="mailto:${userEmail}">${userEmail}</a></td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; background-color: #f8fafc;">Reason</td>
            <td style="padding: 12px; border: 1px solid #e2e8f0;">3 Failed Login Attempts</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; background-color: #f8fafc;">Action Taken</td>
            <td style="padding: 12px; border: 1px solid #e2e8f0; color: #b91c1c; font-weight: bold;">Status changed to Deactivated</td>
          </tr>
          <tr>
            <td style="padding: 12px; border: 1px solid #e2e8f0; font-weight: bold; background-color: #f8fafc;">Date and Time</td>
            <td style="padding: 12px; border: 1px solid #e2e8f0;">${dateTimeString}</td>
          </tr>
        </table>
        <p style="color: #64748b; font-size: 14px;">The user has been notified. You may choose to keep the account deactivated or reactivate it via the Employee Directory.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
        <p style="color: #94a3b8; font-size: 12px; text-align: center;">Warehouse Management System &copy; 2026</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
};

module.exports = { sendOTP, sendDeactivationEmailToUser, sendDeactivationAlertToAdmin };
