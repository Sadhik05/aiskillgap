# Face Recognition Attendance & HR Management System

## Overview
The **Face Recognition Attendance System** is an automated, secure, and modern human resources solution designed to streamline employee attendance tracking. By leveraging advanced facial recognition technology directly in the browser, the system replaces traditional, manual time-logging methods. Employees can mark their attendance with a simple face scan, which is verified against securely stored facial embeddings. 

This platform provides separate portals for HR administrators and employees. HR managers can onboard new employees, register their facial data (via uploaded photos or live camera capture), manage the company directory, and download daily attendance reports. Employees have access to their own self-service portal to view their profiles and capture their face data if needed.

## Key Features
- **Live Facial Recognition:** Secure attendance marking using `face-api.js` to extract and compare facial embeddings.
- **HR Dashboard:** A comprehensive interface to manage employees, view attendance logs, and onboard new staff.
- **Employee Portal:** A dedicated dashboard for employees to view their profile and capture/update their facial registration data.
- **Excel Integration:** Bulk download attendance records to Excel spreadsheets.
- **Cloud Database & Storage:** Fully integrated with AWS DynamoDB for fast, schema-less data storage and AWS S3 for secure employee image storage.
- **Role-based Authentication:** Secure JWT-based login for HR administrators and employees.

## Technologies Used

### Frontend
- **HTML5 & CSS3:** For structuring and styling the user interfaces.
- **JavaScript (ES6):** Client-side logic and DOM manipulation.
- **Bootstrap 5:** For a responsive, modern, and mobile-friendly UI layout.
- **Face-api.js:** A JavaScript module built on top of TensorFlow.js for face detection, recognition, and facial landmark tracking directly in the browser.

### Backend
- **Node.js:** The runtime environment for the backend server.
- **Express.js:** Fast, unopinionated web framework used for building the RESTful API routing and handling requests.
- **Multer & Multer-S3:** Middleware for handling `multipart/form-data` and directly uploading employee images to AWS S3.
- **JSON Web Tokens (JWT):** For stateless, secure user authentication and authorization.
- **Bcrypt:** For securely hashing passwords before database storage.
- **ExcelJS:** For generating exportable Excel `.xlsx` files from attendance logs.
- **UUID:** For generating unique identifiers for employees and attendance records.

### Cloud & Database (AWS)
- **AWS DynamoDB:** A highly performant NoSQL database used to store Company, Employee, and Attendance records. 
- **AWS S3:** Object storage service used to securely store and retrieve employee profile photos.

## Project Architecture
```text
├── controllers/          # Business logic for routes (HR, Attendance, Auth)
├── middleware/           # Custom middleware (JWT verification, Multer upload config)
├── models/               # Data schema definitions/helpers
├── public/               # Static frontend assets
│   ├── css/              # Custom styling (style.css)
│   ├── js/               # Client-side scripts (hr-dashboard, attendance, face-api)
│   └── models/           # Pre-trained models for face-api.js
├── routes/               # Express API route definitions
├── utils/                # Helper modules (AWS SDK configuration)
├── server.js             # Application entry point
└── package.json          # Node.js dependencies and scripts
```

## Setup and Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd <project-folder>
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Configuration:**
   Create a `.env` file in the root of the project and provide your AWS credentials and JWT Secret:
   ```env
   PORT=3000
   AWS_REGION=your-aws-region
   AWS_ACCESS_KEY_ID=your-access-key
   AWS_SECRET_ACCESS_KEY=your-secret-key
   S3_BUCKET_NAME=your-s3-bucket-name
   JWT_SECRET=your-secure-jwt-secret
   ```

4. **Start the Application:**
   ```bash
   node server.js
   ```

5. **Access the Application:**
   Open your browser and navigate to `http://localhost:3000`

## Future Enhancements
- **Geo-fencing:** Restricting attendance marking to specific physical office locations.
- **Leave Management:** Integrating employee leave requests and approvals into the HR dashboard.
- **Advanced Analytics:** Adding visual charts and graphs for attendance trends over time.
