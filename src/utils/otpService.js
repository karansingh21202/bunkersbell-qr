// src/utils/otpService.js
// Mock OTP service - Replace with actual SMS/Email service in production

class OTPService {
  constructor() {
    this.otpStorage = new Map(); // In production, this would be server-side
  }

  // Generate OTP
  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  // Send OTP via Email (mock implementation)
  async sendEmailOTP(email) {
    try {
      const otp = this.generateOTP();

      // Store OTP with expiration (5 minutes)
      const expirationTime = Date.now() + 5 * 60 * 1000; // 5 minutes
      this.otpStorage.set(`email_${email}`, { otp, expirationTime });

      // Mock email sending - replace with actual email service
      console.log(`Email OTP for ${email}: ${otp}`);

      // In production, use services like:
      // - SendGrid
      // - AWS SES
      // - Nodemailer
      // - Firebase Functions with email service

      return {
        success: true,
        message: `OTP sent to ${email}`,
        // For demo purposes, return the OTP (remove in production)
        demoOTP: otp,
      };
    } catch (error) {
      console.error("Error sending email OTP:", error);
      return {
        success: false,
        message: "Failed to send email OTP",
      };
    }
  }

  // Send OTP via SMS (mock implementation)
  async sendSMSOTP(phone) {
    try {
      const otp = this.generateOTP();

      // Store OTP with expiration (5 minutes)
      const expirationTime = Date.now() + 5 * 60 * 1000; // 5 minutes
      this.otpStorage.set(`phone_${phone}`, { otp, expirationTime });

      // Mock SMS sending - replace with actual SMS service
      console.log(`SMS OTP for ${phone}: ${otp}`);

      // In production, use services like:
      // - Twilio
      // - AWS SNS
      // - Firebase Functions with SMS service
      // - MSG91
      // - TextLocal

      return {
        success: true,
        message: `OTP sent to ${phone}`,
        // For demo purposes, return the OTP (remove in production)
        demoOTP: otp,
      };
    } catch (error) {
      console.error("Error sending SMS OTP:", error);
      return {
        success: false,
        message: "Failed to send SMS OTP",
      };
    }
  }

  // Verify OTP
  verifyOTP(type, contact, enteredOTP) {
    try {
      const key = `${type}_${contact}`;
      const storedData = this.otpStorage.get(key);

      if (!storedData) {
        return {
          success: false,
          message: "OTP not found or expired",
        };
      }

      // Check if OTP is expired
      if (Date.now() > storedData.expirationTime) {
        this.otpStorage.delete(key);
        return {
          success: false,
          message: "OTP has expired. Please request a new one.",
        };
      }

      // Verify OTP
      if (enteredOTP === storedData.otp) {
        this.otpStorage.delete(key); // Remove OTP after successful verification
        return {
          success: true,
          message: "OTP verified successfully",
        };
      } else {
        return {
          success: false,
          message: "Invalid OTP. Please try again.",
        };
      }
    } catch (error) {
      console.error("Error verifying OTP:", error);
      return {
        success: false,
        message: "Error verifying OTP",
      };
    }
  }

  // Clean expired OTPs (call this periodically)
  cleanExpiredOTPs() {
    const now = Date.now();
    for (const [key, data] of this.otpStorage.entries()) {
      if (now > data.expirationTime) {
        this.otpStorage.delete(key);
      }
    }
  }
}

// Create singleton instance
const otpService = new OTPService();

// Clean expired OTPs every 5 minutes
setInterval(() => {
  otpService.cleanExpiredOTPs();
}, 5 * 60 * 1000);

export default otpService;

// Helper functions for easy use
export const sendEmailOTP = (email) => otpService.sendEmailOTP(email);
export const sendSMSOTP = (phone) => otpService.sendSMSOTP(phone);
export const verifyEmailOTP = (email, otp) =>
  otpService.verifyOTP("email", email, otp);
export const verifySMSOTP = (phone, otp) =>
  otpService.verifyOTP("phone", phone, otp);
