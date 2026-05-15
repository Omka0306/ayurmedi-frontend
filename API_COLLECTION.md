# AyurMedi API Collection
> Base URLs from `.env.e2e` — all endpoints require `Authorization: Bearer <accessToken>` except Auth routes.

## Stack URLs
| Stack | Base URL |
|---|---|
| Auth | `https://rzppm7aioc.execute-api.ap-south-1.amazonaws.com/dev` |
| Core | `https://1k3ebn3hfd.execute-api.ap-south-1.amazonaws.com/dev` |
| Clinical | `https://sn5ai0zj04.execute-api.ap-south-1.amazonaws.com/dev` |
| Billing | `https://p0afccshrh.execute-api.ap-south-1.amazonaws.com/dev` |
| Reports | `https://1un4mr9h5j.execute-api.ap-south-1.amazonaws.com/dev` |
| Therapy | `https://m6yk8333j8.execute-api.ap-south-1.amazonaws.com/dev` |

---

## 1. AUTH (No token required)

### POST /auth/register-hospital
```json
{
  "hospitalName": "Mitram Ayurveda",
  "adminEmail": "admin@mitram.com",
  "password": "Admin@1234!",
  "phone": "9876543210",
  "hospitalType": "AYURVEDIC"
}
```
**Response 201:** `{ data: { hospitalId, userId, message } }`

---

### POST /auth/login
```json
{
  "email": "admin@mitram.com",
  "password": "Admin@1234!"
}
```
**Response 200:** `{ data: { accessToken, refreshToken, idToken, expiresIn, userId, hospitalId, role } }`

---

### POST /auth/refresh
```json
{ "refreshToken": "<refresh_token>" }
```
**Response 200:** `{ data: { accessToken } }`

---

### POST /auth/logout
```json
{ "accessToken": "<access_token>" }
```
**Response 200:** `{ data: { message } }`

---

### POST /auth/forgot-password
```json
{ "email": "admin@mitram.com" }
```
**Response 200:** `{ data: { message } }`

---

### POST /auth/reset-password
```json
{
  "email": "admin@mitram.com",
  "confirmationCode": "123456",
  "newPassword": "NewAdmin@1234!"
}
```
**Response 200:** `{ data: { message } }`

---

### POST /auth/change-password
```json
{
  "accessToken": "<access_token>",
  "oldPassword": "Admin@1234!",
  "newPassword": "NewAdmin@1234!"
}
```
**Response 200:** `{ data: { message } }`

---

## 2. USERS (Auth Stack — requires token)

### GET /users
Query: `?limit=20&lastKey=<pagination_key>`
**Response 200:** `{ data: [{ userId, email, firstName, lastName, role, status }] }`

---

### POST /users
```json
{
  "email": "doctor@mitram.com",
  "password": "Doctor@1234!",
  "firstName": "Shashikant",
  "lastName": "Kumar",
  "phone": "9876543211",
  "role": "DOCTOR",
  "branchId": "<branchId>"
}
```
Roles: `HOSPITAL_ADMIN | DOCTOR | ASSISTANT_DOCTOR | RECEPTIONIST`
**Response 201:** `{ data: { userId, email, role } }`

---

### GET /users/:userId
**Response 200:** `{ data: { userId, email, firstName, lastName, role, status } }`

---

### PUT /users/:userId
```json
{
  "firstName": "Shashikant",
  "phone": "9876543211",
  "role": "DOCTOR",
  "status": "ACTIVE"
}
```
**Response 200:** `{ data: { userId, ... } }`

---

### DELETE /users/:userId
**Response 200:** `{ data: { message } }`

---

## 3. HOSPITAL & BRANCHES (Core Stack)

### GET /hospitals/:hospitalId
**Response 200:** `{ data: { hospitalId, name, hospitalName, adminEmail, phone, hospitalType, createdAt } }`

---

### PUT /hospitals/:hospitalId
```json
{
  "name": "Mitram Ayurveda Clinic",
  "address": {
    "line1": "123 Main Road",
    "line2": "Near Temple",
    "city": "Pune",
    "state": "MH",
    "zip": "411001"
  },
  "gstin": "27AABCU9603R1ZX",
  "contactPhone": "9876543210",
  "contactEmail": "info@mitram.com",
  "consultationFee": 500,
  "settings": {
    "workingDays": ["MON","TUE","WED","THU","FRI","SAT"],
    "workingHours": { "start": "09:00", "end": "18:00" },
    "tokenPrefix": "A"
  }
}
```
**Response 200:** `{ data: { hospitalId, name, ... } }`

---

### POST /hospitals/:hospitalId/branches
```json
{
  "name": "Main Branch",
  "address": {
    "line1": "123 Main Road",
    "city": "Pune",
    "state": "MH",
    "zip": "411001"
  },
  "phone": "9876543212",
  "isMainBranch": true
}
```
**Response 201:** `{ data: { branchId, name, hospitalId } }`

---

### GET /hospitals/:hospitalId/branches
**Response 200:** `{ data: [{ branchId, name, address, phone, status }] }`

---

### PUT /hospitals/:hospitalId/branches/:branchId
```json
{
  "name": "Kothrud Branch",
  "phone": "9876543213",
  "status": "ACTIVE"
}
```
**Response 200:** `{ data: { branchId, name, ... } }`

---

## 4. DOCTORS (Core Stack)

### POST /hospitals/:hospitalId/doctors
```json
{
  "name": "Vaidya Shashikant Kumar",
  "specialization": "General Ayurveda",
  "registrationNumber": "MH-AYU-12345",
  "branchIds": ["<branchId>"],
  "averageConsultationMinutes": 15,
  "userId": "<userId>"
}
```
**Response 201:** `{ data: { doctorId, name, specialization, registrationNumber } }`

---

### GET /hospitals/:hospitalId/doctors
**Response 200:** `{ data: [{ doctorId, name, specialization, availabilityStatus, branchIds }] }`

---

### PUT /hospitals/:hospitalId/doctors/:doctorId
```json
{
  "name": "Vaidya Shashikant Kumar",
  "availabilityStatus": "AVAILABLE",
  "averageConsultationMinutes": 20,
  "status": "ACTIVE"
}
```
Availability: `AVAILABLE | BUSY | OFF`

---

### DELETE /hospitals/:hospitalId/doctors/:doctorId
**Response 200:** `{ data: { message } }`

---

## 5. FORMS — Dynamic Form Engine (Core Stack)

### GET /hospitals/:hospitalId/forms
**Response 200:** `{ data: [{ formId, name, version, status, sections }] }`

---

### POST /hospitals/:hospitalId/forms
```json
{
  "name": "Patient Intake Form",
  "description": "Rognpatrak - Ayurvedic intake",
  "sections": [
    {
      "sectionId": "basic_info",
      "title": "Basic Information",
      "order": 1,
      "fields": [
        {
          "fieldId": "patient_name",
          "label": "Patient Name / नाव",
          "type": "TEXT",
          "required": true,
          "order": 1
        },
        {
          "fieldId": "age",
          "label": "Age / वय",
          "type": "NUMBER",
          "required": true,
          "order": 2
        },
        {
          "fieldId": "gender",
          "label": "Gender",
          "type": "DROPDOWN",
          "required": true,
          "options": ["MALE","FEMALE","OTHER"],
          "order": 3
        }
      ]
    }
  ]
}
```
Field types: `TEXT | NUMBER | DATE | DATETIME | DROPDOWN | CHECKBOX | RADIO | MULTI_SELECT | TEXTAREA`
**Response 201:** `{ data: { formId, version, status } }`

---

### GET /hospitals/:hospitalId/forms/:formId
**Response 200:** `{ data: { formId, name, version, sections, status } }`

---

### PUT /hospitals/:hospitalId/forms/:formId
Same body structure as POST — creates a new draft version.

---

### POST /hospitals/:hospitalId/forms/:formId/publish
```json
{}
```
**Response 200:** `{ data: { formId, version, status: "PUBLISHED" } }`

---

## 6. PATIENTS (Clinical Stack)

### POST /hospitals/:hospitalId/branches/:branchId/patients
```json
{
  "patientName": "Ramesh Patil",
  "mobileNumber": "9876543220",
  "assignedDoctorId": "<doctorId>",
  "dateOfBirth": "1985-06-15",
  "gender": "MALE",
  "bloodGroup": "B+",
  "address": "123 Shivaji Nagar, Pune",
  "formData": {
    "formTemplateId": "<formId>",
    "formVersion": 1,
    "responses": {
      "age": 38,
      "education": "Graduate",
      "profession": "Teacher",
      "chiefComplaint": "Back pain for 3 months"
    }
  }
}
```
**Response 201:** `{ data: { patientId, uhid, patientName, mobileNumber, tokenId } }`

---

### GET /hospitals/:hospitalId/branches/:branchId/patients
**Response 200:** `{ data: [{ patientId, uhid, patientName, mobileNumber, assignedDoctorId }] }`

---

### GET /hospitals/:hospitalId/branches/:branchId/patients/:patientId
**Response 200:** `{ data: { patientId, uhid, patientName, mobileNumber, gender, bloodGroup, formData, createdAt } }`

---

### PUT /hospitals/:hospitalId/branches/:branchId/patients/:patientId
```json
{
  "patientName": "Ramesh Patil",
  "mobileNumber": "9876543220",
  "bloodGroup": "B+",
  "formData": {
    "formTemplateId": "<formId>",
    "formVersion": 1,
    "responses": { "weight": 72 }
  }
}
```
**Response 200:** `{ data: { patientId, uhid, ... } }`

---

### GET /hospitals/:hospitalId/patients/search
Query: `?name=Ramesh` or `?mobile=9876543220` or `?q=Ramesh`
**Response 200:** `{ data: [{ patientId, uhid, patientName, mobileNumber }] }`

---

### POST /patients/:patientId/history
```json
{
  "historyType": "VISIT_NOTE",
  "note": "Patient returned after 1 month. Condition improved.",
  "attachments": []
}
```
**Response 201:** `{ data: { historyId, patientId, historyType, note } }`

---

### GET /patients/:patientId/history
**Response 200:** `{ data: [{ historyId, historyType, note, createdAt }] }`

---

## 7. TOKEN / QUEUE MANAGEMENT (Therapy Stack)

### POST /hospitals/:hospitalId/branches/:branchId/tokens
```json
{
  "patientId": "<patientId>",
  "doctorId": "<doctorId>",
  "patientName": "Ramesh Patil",
  "doctorName": "Vaidya Shashikant Kumar",
  "priority": "NORMAL"
}
```
Priority: `NORMAL | HIGH | EMERGENCY`
**Response 201:** `{ data: { tokenId, tokenNumber, displayNumber, status, estimatedWaitMinutes } }`

---

### GET /hospitals/:hospitalId/branches/:branchId/tokens/today
**Response 200:** `{ data: [{ tokenId, displayNumber, patientName, doctorName, status }] }`

---

### GET /hospitals/:hospitalId/branches/:branchId/display-queue
Query: `?doctorId=<doctorId>`
**Response 200:** `{ data: { currentToken, waitingTokens: [], completedCount } }`

---

### GET /hospitals/:hospitalId/branches/:branchId/doctors/:doctorId/next-token
**Response 200:** `{ data: { tokenId, displayNumber, patientName, patientId } }`

---

### PUT /tokens/:tokenId/call
**Response 200:** `{ data: { tokenId, status: "IN_CONSULTATION" } }`

---

### PUT /tokens/:tokenId/skip
**Response 200:** `{ data: { tokenId, status: "SKIPPED" } }`

---

### PUT /tokens/:tokenId/complete
**Response 200:** `{ data: { tokenId, status: "COMPLETED" } }`

---

### PUT /tokens/:tokenId/priority
```json
{ "priority": "HIGH" }
```
**Response 200:** `{ data: { tokenId, priority } }`

---

## 8. CONSULTATIONS (Clinical Stack)

### POST /patients/:patientId/consultations
```json
{
  "doctorId": "<doctorId>",
  "hospitalId": "<hospitalId>",
  "branchId": "<branchId>",
  "tokenId": "<tokenId>",
  "chiefComplaint": "Lower back pain radiating to left leg, worsens in morning"
}
```
**Response 201:** `{ data: { consultId, patientId, doctorId, status: "IN_PROGRESS" } }`

---

### GET /patients/:patientId/consultations
**Response 200:** `{ data: [{ consultId, visitDate, chiefComplaint, status, doctorId }] }`

---

### GET /patients/:patientId/consultations/:consultId
**Response 200:** `{ data: { consultId, chiefComplaint, clinicalExamination, status } }`

---

### PUT /patients/:patientId/consultations/:consultId
```json
{
  "chiefComplaint": "Lower back pain — updated",
  "clinicalExamination": {
    "vitalSigns": {
      "bp": "120/80",
      "pulse": 72,
      "temperature": 98.4,
      "weight": 72
    },
    "ashtavidhaPariksha": {
      "nadi": "Vata-Pitta",
      "jihwa": "Slightly coated",
      "sparsha": "Warm"
    },
    "abdomenExamination": {
      "liver": "Normal",
      "spleen": "Not palpable",
      "navel": "Central"
    },
    "ayurvedicDiagnosis": {
      "dosha": { "vata": true, "pitta": false, "kapha": false },
      "avastha": "Chronic — Vata aggravation",
      "treatmentPrinciple": "Vata pacification, Basti treatment"
    }
  }
}
```
**Response 200:** `{ data: { consultId, clinicalExamination, ... } }`

---

### POST /patients/:patientId/consultations/:consultId/complete
```json
{}
```
**Response 200:** `{ data: { consultId, status: "COMPLETED" } }`

---

## 9. PRESCRIPTIONS (Clinical Stack)

### POST /patients/:patientId/consultations/:consultId/prescriptions
```json
{
  "patientId": "<patientId>",
  "doctorId": "<doctorId>",
  "hospitalId": "<hospitalId>",
  "medicines": [
    {
      "inventoryItemId": "<itemId>",
      "medicineName": "Ashwagandha Churna",
      "dosageForm": "CHURNA",
      "dosageQty": 5,
      "frequency": "TWICE_DAILY",
      "timing": "AFTER_MEALS",
      "durationDays": 30,
      "specialInstructions": "Take with warm milk"
    },
    {
      "medicineName": "Dashamula Kadha",
      "dosageForm": "KADHA",
      "dosageQty": 30,
      "frequency": "TWICE_DAILY",
      "timing": "BEFORE_MEALS",
      "durationDays": 14
    }
  ],
  "treatments": [
    {
      "treatmentType": "ABHYANGA",
      "notes": "Full body oil massage with Mahanarayan oil, 7 days"
    }
  ],
  "dietInstructions": {
    "pathya": ["Warm water", "Ghee", "Green vegetables", "Light easily digestible food"],
    "apathya": ["Cold drinks", "Curd at night", "Heavy non-vegetarian food", "Excessive walking"]
  },
  "lifestyleInstructions": {
    "exercise": "Light yoga — Surya Namaskar 5 rounds, avoid heavy exercise",
    "yoga": "Pawanmuktasana, Bhujangasana, Shalabhasana",
    "rest": "Sleep by 10pm, 8 hours minimum",
    "prohibitedActivities": "Long hours sitting, motorcycle riding"
  },
  "precautions": "Avoid cold water bath. Keep back warm. Do not stand for long periods.",
  "followUpDate": "2026-06-01",
  "treatmentDurationDays": 30
}
```
Dosage forms: `CHURNA | TABLET | KADHA | OIL | GHEE | CAPSULE | SYRUP`
Frequency: `ONCE_DAILY | TWICE_DAILY | THRICE_DAILY | AS_NEEDED`
Timing: `BEFORE_MEALS | AFTER_MEALS | WITH_MEALS | BEDTIME | EMPTY_STOMACH`
Treatments: `ABHYANGA | SWEDANA | BASTI | NASYA | JALAUKAVACHARAN | LEPA | PARISHEK | KATI_BASTI | SHIRO_BASTI`

**Response 201:** `{ data: { rxId, consultId, medicines, treatments, dietInstructions, followUpDate } }`

---

### GET /patients/:patientId/prescriptions
**Response 200:** `{ data: [{ rxId, consultId, medicines, followUpDate, createdAt }] }`

---

### PUT /patients/:patientId/prescriptions/:rxId
Same body as create (all fields optional).
**Response 200:** `{ data: { rxId, ... } }`

---

### GET /prescriptions/:rxId/pdf
**Response 200:** `{ data: { url, generated, s3Key } }` — `url` is a pre-signed S3 URL (15 min expiry)

---

## 10. BILLING (Billing Stack)

### POST /patients/:patientId/bills
```json
{
  "patientId": "<patientId>",
  "hospitalId": "<hospitalId>",
  "branchId": "<branchId>",
  "consultId": "<consultId>",
  "lineItems": [
    {
      "type": "CONSULTATION",
      "description": "OPD Consultation",
      "quantity": 1,
      "unitPrice": 500
    },
    {
      "type": "MEDICINE",
      "inventoryItemId": "<itemId>",
      "description": "Ashwagandha Churna 200g",
      "quantity": 2,
      "unitPrice": 120
    },
    {
      "type": "THERAPY",
      "description": "Abhyanga Massage",
      "quantity": 1,
      "unitPrice": 800
    }
  ],
  "discountType": "PERCENTAGE",
  "discountValue": 10,
  "taxRate": 0
}
```
Line item types: `CONSULTATION | MEDICINE | PANCHAKARMA | THERAPY`
**Response 201:** `{ data: { billId, totalAmount, discountAmount, netAmount, paidAmount, balanceDue, status } }`

---

### GET /patients/:patientId/bills
**Response 200:** `{ data: [{ billId, totalAmount, paidAmount, balanceDue, status, createdAt }] }`

---

### GET /patients/:patientId/bills/:billId
**Response 200:** `{ data: { billId, lineItems, totalAmount, paidAmount, balanceDue, payments, status } }`

---

### PUT /patients/:patientId/bills/:billId
```json
{
  "status": "CANCELLED"
}
```
**Response 200:** `{ data: { billId, status } }`

---

### POST /patients/:patientId/bills/:billId/payments
```json
{
  "amount": 500,
  "mode": "UPI",
  "reference": "UPI-TXN-123456",
  "paidAt": "2026-05-04T10:00:00.000Z"
}
```
Modes: `CASH | UPI | CARD | BANK_TRANSFER | INSURANCE`
**Response 201:** `{ data: { billId, paidAmount, balanceDue, status, payments } }`

---

### GET /patients/:patientId/bills/:billId/pdf
**Response 200:** `{ data: { url } }` — pre-signed S3 URL

---

### GET /hospitals/:hospitalId/bills/summary
Query: `?from=2026-05-01&to=2026-05-31`
**Response 200:** `{ data: { totalRevenue, totalBills, paidBills, pendingBills, periodFrom, periodTo } }`

---

## 11. INVENTORY (Billing Stack)

### POST /hospitals/:hospitalId/inventory
```json
{
  "name": "Ashwagandha Churna",
  "genericName": "Withania somnifera",
  "category": "CHURNA",
  "unit": "GRAM",
  "purchasePrice": 80,
  "sellingPrice": 120,
  "currentStock": 2000,
  "reorderLevel": 500,
  "reorderQuantity": 1000,
  "supplierName": "Baidyanath Distributors",
  "supplierContact": "9876543230",
  "batchNumber": "BN-2026-001",
  "expiryDate": "2028-03-31"
}
```
Categories: `CLASSICAL_AYURVEDIC | PROPRIETARY | PANCHAKARMA_OIL | HERB | CONSUMABLE | CHURNA | KADHA | TABLET | OIL | GHEE`
Units: `TABLET | GRAM | ML | BOTTLE | PACKET | PIECE`
**Response 201:** `{ data: { itemId, name, category, currentStock, status } }`

---

### GET /hospitals/:hospitalId/inventory
Query: `?lowStock=true` (optional — filters to items below reorder level)
**Response 200:** `{ data: [{ itemId, name, category, currentStock, reorderLevel, status }] }`

---

### GET /hospitals/:hospitalId/inventory/:itemId
**Response 200:** `{ data: { itemId, name, genericName, category, unit, purchasePrice, sellingPrice, currentStock, reorderLevel, batchNumber, expiryDate, status } }`

---

### PUT /hospitals/:hospitalId/inventory/:itemId
```json
{
  "sellingPrice": 130,
  "reorderLevel": 600,
  "supplierName": "Dabur Distributors"
}
```
**Response 200:** `{ data: { itemId, ... } }`

---

### DELETE /hospitals/:hospitalId/inventory/:itemId
Archives the item (soft delete).
**Response 200:** `{ data: { itemId, status: "ARCHIVED" } }`

---

### POST /hospitals/:hospitalId/inventory/:itemId/stock-in
```json
{
  "quantity": 1000,
  "reason": "Monthly stock purchase",
  "batchNumber": "BN-2026-002",
  "expiryDate": "2028-06-30",
  "purchasePrice": 78,
  "referenceId": "PO-2026-045"
}
```
**Response 201:** `{ data: { item: { itemId, currentStock }, transaction: { txnId, type, quantity } } }`

---

### POST /hospitals/:hospitalId/inventory/:itemId/stock-adjust
```json
{
  "quantity": -50,
  "reason": "Damaged stock removal"
}
```
Positive = add, Negative = remove.
**Response 201:** `{ data: { item: { itemId, currentStock }, transaction: { txnId, quantity, balanceAfter } } }`

---

### GET /hospitals/:hospitalId/inventory/alerts/low-stock
**Response 200:** `{ data: [{ itemId, name, currentStock, reorderLevel, reorderQuantity, supplierName }] }`

---

### GET /hospitals/:hospitalId/inventory/alerts/expiry
**Response 200:** `{ data: [{ itemId, name, expiryDate, currentStock }] }`

---

## 12. PANCHAKARMA (Therapy Stack)

### POST /patients/:patientId/panchakarma
```json
{
  "patientId": "<patientId>",
  "doctorId": "<doctorId>",
  "hospitalId": "<hospitalId>",
  "branchId": "<branchId>",
  "procedureType": "BASTI",
  "totalSessions": 8,
  "startDate": "2026-05-10",
  "endDate": "2026-05-25",
  "preProcedure": {
    "snehapanaOil": "Mahanarayan Taila",
    "snehapanaQty": "60ml increasing",
    "abhyangaDays": 3,
    "swedanaDays": 3
  },
  "materialsRequired": [
    {
      "inventoryItemId": "<itemId>",
      "itemName": "Mahanarayan Taila",
      "quantity": 500,
      "unit": "ML"
    }
  ],
  "billingMode": "FULL_COURSE"
}
```
Procedures: `VAMANA | VIRECHANA | BASTI | NASYA | RAKTAMOKSHANA | OTHER`
Billing: `PER_SESSION | FULL_COURSE`
**Response 201:** `{ data: { pkId, procedureType, totalSessions, status: "PLANNED" } }`

---

### GET /patients/:patientId/panchakarma
**Response 200:** `{ data: [{ pkId, procedureType, totalSessions, completedSessions, status }] }`

---

### GET /panchakarma/:pkId
**Response 200:** `{ data: { pkId, procedureType, sessions, preProcedure, materialsRequired, status } }`

---

### PUT /panchakarma/:pkId
```json
{
  "status": "IN_PROGRESS",
  "endDate": "2026-05-28"
}
```
**Response 200:** `{ data: { pkId, status } }`

---

### POST /panchakarma/:pkId/complete
```json
{}
```
**Response 200:** `{ data: { pkId, status: "COMPLETED" } }`

---

### POST /panchakarma/:pkId/sessions
```json
{
  "patientId": "<patientId>",
  "sessionNumber": 1,
  "date": "2026-05-10",
  "startTime": "09:00",
  "endTime": "10:00",
  "therapistId": "<userId>",
  "vitalsBefore": { "bp": "120/80", "pulse": 72 },
  "vitalsAfter": { "bp": "118/76", "pulse": 68 },
  "materialsUsed": [
    {
      "inventoryItemId": "<itemId>",
      "itemName": "Mahanarayan Taila",
      "quantity": 60,
      "unit": "ML"
    }
  ],
  "observations": "Patient comfortable. Good response to treatment.",
  "doctorNotes": "Continue as planned.",
  "status": "COMPLETED"
}
```
**Response 201:** `{ data: { sessionId, sessionNumber, status } }`

---

### GET /panchakarma/:pkId/sessions
**Response 200:** `{ data: [{ sessionId, sessionNumber, date, status, therapistId }] }`

---

### PUT /panchakarma/:pkId/sessions/:sessionId
```json
{
  "patientId": "<patientId>",
  "vitalsAfter": { "bp": "116/74", "pulse": 66 },
  "observations": "Excellent response.",
  "doctorNotes": "Reduce oil to 50ml next session."
}
```
**Response 200:** `{ data: { sessionId, observations } }`

---

### GET /panchakarma/:pkId/report/pdf
**Response 200:** `{ data: { url } }` — pre-signed S3 URL

---

## 13. REPORTS (Reports Stack)

### GET /patients/:patientId/reports/full-history/pdf
Query: `?hospitalId=<hospitalId>`
**Response 202:** `{ data: { jobId, status: "QUEUED" } }` — poll `/reports/jobs/:jobId`

---

### GET /patients/:patientId/reports/visit-summary/pdf
Query: `?hospitalId=<hospitalId>&consultId=<consultId>`
**Response 202:** `{ data: { jobId } }`

---

### GET /patients/:patientId/reports/discharge-summary/pdf
Query: `?hospitalId=<hospitalId>&consultId=<consultId>`
**Response 202:** `{ data: { jobId } }`

---

### GET /reports/jobs/:jobId
**Response 200:** `{ data: { jobId, status: "QUEUED|PROCESSING|COMPLETED|FAILED", pdfUrl } }`

---

### GET /hospitals/:hospitalId/reports/daily-opd
Query: `?date=2026-05-04`
**Response 200:** `{ data: { date, totalPatients, byDoctor: [{ doctorId, doctorName, count }] } }`

---

### GET /hospitals/:hospitalId/reports/revenue
Query: `?from=2026-05-01&to=2026-05-31`
**Response 200:** `{ data: { totalRevenue, paidAmount, pendingAmount, byDay: [] } }`

---

### GET /hospitals/:hospitalId/reports/inventory-usage
Query: `?from=2026-05-01&to=2026-05-31`
**Response 200:** `{ data: [{ itemId, name, totalUsed, unit }] }`

---

### GET /hospitals/:hospitalId/reports/doctor-load
Query: `?from=2026-05-01&to=2026-05-31`
**Response 200:** `{ data: [{ doctorId, doctorName, totalConsultations, avgPerDay }] }`

---

### GET /hospitals/:hospitalId/reports/low-stock
**Response 200:** `{ data: [{ itemId, name, currentStock, reorderLevel }] }`

---

### GET /hospitals/:hospitalId/reports/expiry
Query: `?days=30` (items expiring within N days)
**Response 200:** `{ data: [{ itemId, name, expiryDate, currentStock }] }`

---

## 14. DASHBOARD (Reports Stack)

### GET /dashboard/admin
Query: `?hospitalId=<hospitalId>`
**Response 200:**
```json
{
  "data": {
    "todayPatients": 24,
    "waiting": 6,
    "inConsultation": 3,
    "completed": 15,
    "revenueToday": 12500,
    "lowStockAlerts": 3,
    "expiringAlerts": 1,
    "doctorDistribution": [
      { "doctorName": "Vaidya Kumar", "patientsToday": 12 }
    ],
    "activePanchakarmaPatients": 5
  }
}
```

---

### GET /dashboard/doctor
Query: `?hospitalId=<hospitalId>&doctorId=<doctorId>`
**Response 200:** `{ data: { todayPatients, waiting, inConsultation, completed, myQueue: [] } }`

---

### GET /dashboard/reception
Query: `?hospitalId=<hospitalId>&branchId=<branchId>`
**Response 200:** `{ data: { totalTokensToday, waiting, inConsultation, completed, currentQueue: [] } }`

---

## Standard Response Format
All responses follow this envelope:
```json
{ "success": true, "data": { ... } }
```
Errors:
```json
{ "success": false, "error": "message", "statusCode": 400 }
```

## Common HTTP Status Codes
| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 202 | Accepted (async job queued) |
| 400 | Validation error |
| 401 | Unauthenticated |
| 403 | Forbidden (wrong hospital) |
| 404 | Not found |
| 409 | Conflict (duplicate / insufficient stock) |
| 500 | Server error |
