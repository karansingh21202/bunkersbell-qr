// src/pages/ShopRegistrationPage.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "../firebase";
import { createShopRegistration } from "../utils/dbInit";

export default function ShopRegistrationPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Form data
  const [formData, setFormData] = useState({
    // Basic Info
    shopName: "",
    ownerName: "",
    email: "",
    phone: "",
    address: "",
    description: "",

    // Verification Documents
    documents: {
      panCard: null,
      gstCertificate: null,
      businessPhoto: null,
    },

    // Operating Hours
    openingHours: {
      monday: { open: "09:00", close: "22:00", closed: false },
      tuesday: { open: "09:00", close: "22:00", closed: false },
      wednesday: { open: "09:00", close: "22:00", closed: false },
      thursday: { open: "09:00", close: "22:00", closed: false },
      friday: { open: "09:00", close: "22:00", closed: false },
      saturday: { open: "09:00", close: "22:00", closed: false },
      sunday: { open: "10:00", close: "21:00", closed: false },
    },

    // OTP Verification
    emailOtp: "",
    phoneOtp: "",
    emailVerified: false,
    phoneVerified: false,
  });

  // Update form data
  const updateFormData = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: null,
      }));
    }
  };

  // Validate current step
  const validateStep = (step) => {
    const newErrors = {};

    switch (step) {
      case 1: // Basic Information
        if (!formData.shopName.trim())
          newErrors.shopName = "Shop name is required";
        if (!formData.ownerName.trim())
          newErrors.ownerName = "Owner name is required";
        if (!formData.email.trim()) newErrors.email = "Email is required";
        if (!formData.phone.trim())
          newErrors.phone = "Phone number is required";
        if (!formData.address.trim()) newErrors.address = "Address is required";

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (formData.email && !emailRegex.test(formData.email)) {
          newErrors.email = "Please enter a valid email address";
        }

        // Phone validation
        const phoneRegex = /^[+]?[0-9]{10,15}$/;
        if (
          formData.phone &&
          !phoneRegex.test(formData.phone.replace(/\s/g, ""))
        ) {
          newErrors.phone = "Please enter a valid phone number";
        }
        break;

      case 2: // Document Upload
        if (!formData.documents.panCard && !formData.documents.gstCertificate) {
          newErrors.documents =
            "Please upload at least PAN Card or GST Certificate";
        }
        if (!formData.documents.businessPhoto) {
          newErrors.businessPhoto = "Business photo is required";
        }
        break;

      case 3: // Operating Hours - No validation needed, has defaults
        break;

      case 4: // OTP Verification
        if (!formData.emailVerified)
          newErrors.emailOtp = "Please verify your email";
        if (!formData.phoneVerified)
          newErrors.phoneOtp = "Please verify your phone number";
        break;

      default:
        // No validation needed for unknown steps
        break;
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle file upload
  const handleFileUpload = async (file, type) => {
    try {
      setLoading(true);

      // For development/testing - skip actual upload and use placeholder
      if (process.env.NODE_ENV === "development") {
        console.log(`Mock upload: ${file.name} for ${type}`);
        const mockURL = `mock-document-${type}-${Date.now()}`;

        setFormData((prev) => ({
          ...prev,
          documents: {
            ...prev.documents,
            [type]: mockURL,
          },
        }));

        setLoading(false);
        return mockURL;
      }

      // Production upload code
      const timestamp = Date.now();
      const fileName = `${type}_${timestamp}_${file.name}`;
      const storageRef = ref(storage, `shop-documents/${fileName}`);

      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      setFormData((prev) => ({
        ...prev,
        documents: {
          ...prev.documents,
          [type]: downloadURL,
        },
      }));

      setLoading(false);
      return downloadURL;
    } catch (error) {
      console.error("Error uploading file:", error);
      setErrors((prev) => ({
        ...prev,
        [type]: "Failed to upload file. Please try again.",
      }));
      setLoading(false);
      throw error;
    }
  };

  // Send OTP
  const sendOTP = async (type) => {
    try {
      setLoading(true);

      let result;
      if (type === "email") {
        const { sendEmailOTP } = await import("../utils/otpService");
        result = await sendEmailOTP(formData.email);
      } else if (type === "phone") {
        const { sendSMSOTP } = await import("../utils/otpService");
        result = await sendSMSOTP(formData.phone);
      }

      if (result.success) {
        alert(`${result.message}. For demo, use: ${result.demoOTP}`);
      } else {
        throw new Error(result.message);
      }

      setLoading(false);
    } catch (error) {
      console.error(`Error sending ${type} OTP:`, error);
      setErrors((prev) => ({
        ...prev,
        [`${type}Otp`]:
          error.message || `Failed to send OTP. Please try again.`,
      }));
      setLoading(false);
    }
  };

  // Verify OTP
  const verifyOTP = async (type, enteredOtp) => {
    try {
      let result;
      if (type === "email") {
        const { verifyEmailOTP } = await import("../utils/otpService");
        result = verifyEmailOTP(formData.email, enteredOtp);
      } else if (type === "phone") {
        const { verifySMSOTP } = await import("../utils/otpService");
        result = verifySMSOTP(formData.phone, enteredOtp);
      }

      if (result.success) {
        setFormData((prev) => ({
          ...prev,
          [`${type}Verified`]: true,
        }));
        setErrors((prev) => ({
          ...prev,
          [`${type}Otp`]: null,
        }));
        return true;
      } else {
        setErrors((prev) => ({
          ...prev,
          [`${type}Otp`]: result.message,
        }));
        return false;
      }
    } catch (error) {
      console.error(`Error verifying ${type} OTP:`, error);
      setErrors((prev) => ({
        ...prev,
        [`${type}Otp`]: "Error verifying OTP. Please try again.",
      }));
      return false;
    }
  };

  // Handle next step
  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  // Handle previous step
  const handlePrevious = () => {
    setCurrentStep((prev) => prev - 1);
  };

  // Submit registration
  const handleSubmit = async () => {
    if (!validateStep(4)) return;

    try {
      setLoading(true);

      const registrationData = {
        info: {
          name: formData.shopName,
          ownerName: formData.ownerName,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          description: formData.description,
        },
        documents: formData.documents,
        openingHours: formData.openingHours,
      };

      const shopId = await createShopRegistration(registrationData);

      alert(
        `Registration submitted successfully! Your Shop ID: ${shopId}\n\nBookmark this link to check your status: ${window.location.origin}/dashboard/${shopId}`
      );
      navigate(`/dashboard/${shopId}`);
    } catch (error) {
      console.error("Error submitting registration:", error);
      alert("Failed to submit registration. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ maxWidth: 600, margin: "0 auto" }}>
      <div className="card">
        <h2>Shop Registration</h2>

        {/* Progress Indicator */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          {[1, 2, 3, 4].map((step) => (
            <div
              key={step}
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                backgroundColor: currentStep >= step ? "#007bff" : "#e9ecef",
                color: currentStep >= step ? "white" : "#6c757d",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 14,
                fontWeight: "bold",
              }}
            >
              {step}
            </div>
          ))}
        </div>

        {/* Step Content */}
        {currentStep === 1 && (
          <BasicInfoStep
            formData={formData}
            updateFormData={updateFormData}
            errors={errors}
          />
        )}

        {currentStep === 2 && (
          <DocumentUploadStep
            formData={formData}
            handleFileUpload={handleFileUpload}
            errors={errors}
            loading={loading}
          />
        )}

        {currentStep === 3 && (
          <OperatingHoursStep
            formData={formData}
            updateFormData={updateFormData}
          />
        )}

        {currentStep === 4 && (
          <OTPVerificationStep
            formData={formData}
            updateFormData={updateFormData}
            sendOTP={sendOTP}
            verifyOTP={verifyOTP}
            errors={errors}
            loading={loading}
          />
        )}

        {/* Navigation Buttons */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginTop: 20,
          }}
        >
          <button
            className="btn secondary"
            onClick={handlePrevious}
            disabled={currentStep === 1}
          >
            Previous
          </button>

          {currentStep < 4 ? (
            <button className="btn" onClick={handleNext}>
              Next
            </button>
          ) : (
            <button className="btn" onClick={handleSubmit} disabled={loading}>
              {loading ? "Submitting..." : "Submit Registration"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Step Components
const BasicInfoStep = ({ formData, updateFormData, errors }) => (
  <div>
    <h3>Basic Information</h3>
    <div style={{ display: "grid", gap: 12 }}>
      <div>
        <input
          className="input"
          placeholder="Shop Name *"
          value={formData.shopName}
          onChange={(e) => updateFormData("shopName", e.target.value)}
        />
        {errors.shopName && <div className="error">{errors.shopName}</div>}
      </div>

      <div>
        <input
          className="input"
          placeholder="Owner Name *"
          value={formData.ownerName}
          onChange={(e) => updateFormData("ownerName", e.target.value)}
        />
        {errors.ownerName && <div className="error">{errors.ownerName}</div>}
      </div>

      <div>
        <input
          className="input"
          type="email"
          placeholder="Email Address *"
          value={formData.email}
          onChange={(e) => updateFormData("email", e.target.value)}
        />
        {errors.email && <div className="error">{errors.email}</div>}
      </div>

      <div>
        <input
          className="input"
          placeholder="Phone Number *"
          value={formData.phone}
          onChange={(e) => updateFormData("phone", e.target.value)}
        />
        {errors.phone && <div className="error">{errors.phone}</div>}
      </div>

      <div>
        <textarea
          className="input"
          placeholder="Shop Address *"
          rows={3}
          value={formData.address}
          onChange={(e) => updateFormData("address", e.target.value)}
        />
        {errors.address && <div className="error">{errors.address}</div>}
      </div>

      <div>
        <textarea
          className="input"
          placeholder="Shop Description (optional)"
          rows={2}
          value={formData.description}
          onChange={(e) => updateFormData("description", e.target.value)}
        />
      </div>
    </div>
  </div>
);

const DocumentUploadStep = ({
  formData,
  handleFileUpload,
  errors,
  loading,
}) => (
  <div>
    <h3>Verification Documents</h3>
    <p className="small">
      Upload at least one business document (PAN/GST) and a business photo
    </p>

    <div style={{ display: "grid", gap: 16 }}>
      <FileUploadField
        label="PAN Card"
        type="panCard"
        currentFile={formData.documents.panCard}
        onUpload={handleFileUpload}
        loading={loading}
        error={errors.panCard}
      />

      <FileUploadField
        label="GST Certificate"
        type="gstCertificate"
        currentFile={formData.documents.gstCertificate}
        onUpload={handleFileUpload}
        loading={loading}
        error={errors.gstCertificate}
      />

      <FileUploadField
        label="Business Photo *"
        type="businessPhoto"
        currentFile={formData.documents.businessPhoto}
        onUpload={handleFileUpload}
        loading={loading}
        error={errors.businessPhoto}
        required
      />

      {errors.documents && <div className="error">{errors.documents}</div>}
    </div>
  </div>
);

const FileUploadField = ({
  label,
  type,
  currentFile,
  onUpload,
  loading,
  error,
  required,
}) => (
  <div>
    <label style={{ display: "block", marginBottom: 4, fontWeight: "bold" }}>
      {label} {required && "*"}
    </label>
    <input
      type="file"
      accept="image/*,.pdf"
      onChange={(e) => {
        const file = e.target.files[0];
        if (file) onUpload(file, type);
      }}
      disabled={loading}
    />
    {currentFile && (
      <div style={{ marginTop: 4, color: "green", fontSize: 12 }}>
        ✅ File uploaded successfully
      </div>
    )}
    {error && <div className="error">{error}</div>}
  </div>
);

const OperatingHoursStep = ({ formData, updateFormData }) => {
  const days = [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ];

  const updateHours = (day, field, value) => {
    updateFormData("openingHours", {
      ...formData.openingHours,
      [day]: {
        ...formData.openingHours[day],
        [field]: value,
      },
    });
  };

  return (
    <div>
      <h3>Operating Hours</h3>
      <p className="small">Set your shop's operating hours for each day</p>

      <div style={{ display: "grid", gap: 12 }}>
        {days.map((day) => (
          <div
            key={day}
            style={{ display: "flex", alignItems: "center", gap: 8 }}
          >
            <div style={{ width: 100, textTransform: "capitalize" }}>{day}</div>

            <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <input
                type="checkbox"
                checked={formData.openingHours[day].closed}
                onChange={(e) => updateHours(day, "closed", e.target.checked)}
              />
              Closed
            </label>

            {!formData.openingHours[day].closed && (
              <>
                <input
                  type="time"
                  value={formData.openingHours[day].open}
                  onChange={(e) => updateHours(day, "open", e.target.value)}
                  style={{ width: 100 }}
                />
                <span>to</span>
                <input
                  type="time"
                  value={formData.openingHours[day].close}
                  onChange={(e) => updateHours(day, "close", e.target.value)}
                  style={{ width: 100 }}
                />
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const OTPVerificationStep = ({
  formData,
  updateFormData,
  sendOTP,
  verifyOTP,
  errors,
  loading,
}) => (
  <div>
    <h3>Verify Contact Information</h3>
    <p className="small">
      We'll send OTP to verify your email and phone number
    </p>

    <div style={{ display: "grid", gap: 16 }}>
      {/* Email Verification */}
      <div>
        <label
          style={{ display: "block", marginBottom: 4, fontWeight: "bold" }}
        >
          Email: {formData.email}
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="input"
            placeholder="Enter Email OTP"
            value={formData.emailOtp}
            onChange={(e) => updateFormData("emailOtp", e.target.value)}
            disabled={formData.emailVerified}
          />
          <button
            className="btn secondary"
            onClick={() => sendOTP("email")}
            disabled={loading || formData.emailVerified}
          >
            {formData.emailVerified ? "✅ Verified" : "Send OTP"}
          </button>
          {formData.emailOtp && !formData.emailVerified && (
            <button
              className="btn"
              onClick={() => verifyOTP("email", formData.emailOtp)}
            >
              Verify
            </button>
          )}
        </div>
        {errors.emailOtp && <div className="error">{errors.emailOtp}</div>}
      </div>

      {/* Phone Verification */}
      <div>
        <label
          style={{ display: "block", marginBottom: 4, fontWeight: "bold" }}
        >
          Phone: {formData.phone}
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            className="input"
            placeholder="Enter Phone OTP"
            value={formData.phoneOtp}
            onChange={(e) => updateFormData("phoneOtp", e.target.value)}
            disabled={formData.phoneVerified}
          />
          <button
            className="btn secondary"
            onClick={() => sendOTP("phone")}
            disabled={loading || formData.phoneVerified}
          >
            {formData.phoneVerified ? "✅ Verified" : "Send OTP"}
          </button>
          {formData.phoneOtp && !formData.phoneVerified && (
            <button
              className="btn"
              onClick={() => verifyOTP("phone", formData.phoneOtp)}
            >
              Verify
            </button>
          )}
        </div>
        {errors.phoneOtp && <div className="error">{errors.phoneOtp}</div>}
      </div>
    </div>
  </div>
);
