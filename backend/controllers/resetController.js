// Controller for manager forgot/reset password
const User = require('../models/user');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });
    const user = await User.findOne({ email: email.toLowerCase(), role: 'manager' });
    if (!user) return res.status(404).json({ success: false, message: 'No manager found with that email.' });

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = token;
    user.resetPasswordExpires = Date.now() + 1000 * 60 * 60; // 1 hour
    await user.save();

    // Send email
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
      return res.status(500).json({ success: false, message: 'Email not configured.' });
    }
    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/manager/reset-password/${token}`;
    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Reset your password',
      text: `Hello,\n\nYou requested a password reset. Click the link below to reset your password:\n${resetUrl}\n\nIf you did not request this, ignore this email.`
    };
    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: 'Reset instructions sent to your email.' });
  } catch (err) {
    console.error('forgotPassword error', err);
    res.status(500).json({ success: false, message: 'Failed to send reset instructions.' });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword, confirmPassword } = req.body;
    if (!token) return res.status(400).json({ success: false, message: 'Token required.' });
    if (!newPassword || !confirmPassword) return res.status(400).json({ success: false, message: 'All fields required.' });
    if (newPassword !== confirmPassword) return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    const user = await User.findOne({ resetPasswordToken: token, resetPasswordExpires: { $gt: Date.now() }, role: 'manager' });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired token.' });
    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ success: true, message: 'Password reset successful.' });
  } catch (err) {
    console.error('resetPassword error', err);
    res.status(500).json({ success: false, message: 'Failed to reset password.' });
  }
};
