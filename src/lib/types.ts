// Auth / User
export interface Token {
  accessToken: string;
  refreshToken: string;
}

export interface User {
  userId: string;
  email: string;
  name: string;
  role: "superadmin" | "admin" | "doctor" | "receptionist" | "pharmacist";
  hospitalId: string;
  branchId?: string;
  isActive: boolean;
  createdAt: string;
}

// Hospital / Branch
export interface Hospital {
  hospitalId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  gstin?: string;
  logoUrl?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Branch {
  branchId: string;
  hospitalId: string;
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

// Doctor
export interface Doctor {
  doctorId: string;
  hospitalId: string;
  branchId: string;
  userId: string;
  name: string;
  qualification: string;
  specialization: string;
  registrationNumber: string;
  phone: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

// Patient
export interface Patient {
  patientId: string;
  hospitalId: string;
  branchId: string;
  uhid: string;
  name: string;
  dob: string;
  gender: "male" | "female" | "other";
  phone: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  bloodGroup?: string;
  allergies?: string[];
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  isActive: boolean;
  createdAt: string;
}

// Consultation
export interface Consultation {
  consultId: string;
  hospitalId: string;
  branchId: string;
  patientId: string;
  doctorId: string;
  visitDate: string;
  chiefComplaint: string;
  history: string;
  examination: string;
  diagnosis: string;
  prakriti?: string;
  vikriti?: string;
  notes?: string;
  followUpDate?: string;
  status: "open" | "closed" | "follow-up";
  createdAt: string;
}

// Prescription
export interface PrescriptionItem {
  medicineId: string;
  medicineName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions?: string;
}

export interface Prescription {
  prescriptionId: string;
  consultId: string;
  patientId: string;
  doctorId: string;
  items: PrescriptionItem[];
  notes?: string;
  createdAt: string;
}

// Billing
export interface BillItem {
  itemType: "consultation" | "medicine" | "therapy" | "lab" | "other";
  description: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  tax?: number;
  total: number;
}

export interface Bill {
  billId: string;
  hospitalId: string;
  branchId: string;
  patientId: string;
  consultId?: string;
  billNumber: string;
  billDate: string;
  items: BillItem[];
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paidAmount: number;
  balanceAmount: number;
  paymentMode?: "cash" | "card" | "upi" | "insurance" | "other";
  paymentStatus: "pending" | "partial" | "paid";
  notes?: string;
  createdAt: string;
}

// Inventory
export interface InventoryItem {
  itemId: string;
  hospitalId: string;
  branchId: string;
  name: string;
  category: "medicine" | "consumable" | "equipment";
  unit: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  purchasePrice: number;
  sellingPrice: number;
  expiryDate?: string;
  batchNumber?: string;
  manufacturer?: string;
  isActive: boolean;
  updatedAt: string;
}

// Panchakarma / Therapy
export interface PanchakarmaSession {
  sessionId: string;
  pkId: string;
  date: string;
  therapistId?: string;
  notes?: string;
  status: "scheduled" | "in-progress" | "completed" | "cancelled";
}

export interface Panchakarma {
  pkId: string;
  hospitalId: string;
  branchId: string;
  patientId: string;
  consultId: string;
  doctorId: string;
  therapy: string;
  startDate: string;
  endDate?: string;
  totalSessions: number;
  sessions: PanchakarmaSession[];
  notes?: string;
  status: "active" | "completed" | "cancelled";
  createdAt: string;
}

// Queue
export interface QueueEntry {
  queueId: string;
  hospitalId: string;
  branchId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  tokenNumber: number;
  appointmentTime?: string;
  checkInTime: string;
  status: "waiting" | "in-consultation" | "done" | "skipped";
  date: string;
}

// API Response wrappers
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
