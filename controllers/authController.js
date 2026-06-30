const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { docClient } = require('../utils/aws');
const { QueryCommand, PutCommand, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

// Dummy SuperAdmin login for this demo since we don't have a SuperAdmin table
// In production, you would store SuperAdmin credentials securely.
const SUPER_ADMIN_EMAIL = 'admin@hrsystem.com';
const SUPER_ADMIN_PASSWORD_HASH = bcrypt.hashSync('admin123', 10);

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check if it's super admin
        if (email === SUPER_ADMIN_EMAIL) {
            const match = await bcrypt.compare(password, SUPER_ADMIN_PASSWORD_HASH);
            if (match) {
                const token = jwt.sign({ id: 'superadmin', role: 'SuperAdmin' }, JWT_SECRET, { expiresIn: '8h' });
                return res.json({ success: true, token, role: 'SuperAdmin' });
            }
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // Check HR Users
        const hrQuery = new QueryCommand({
            TableName: 'HRUsers',
            IndexName: 'EmailIndex',
            KeyConditionExpression: 'Email = :e',
            ExpressionAttributeValues: { ':e': email }
        });

        const data = await docClient.send(hrQuery);
        if (data.Items && data.Items.length > 0) {
            const hr = data.Items[0];
            if (hr.Status !== 'Active') {
                return res.status(403).json({ success: false, message: 'Account is inactive' });
            }
            const match = await bcrypt.compare(password, hr.PasswordHash);
            if (match) {
                const token = jwt.sign({ id: hr.HRID, companyId: hr.CompanyID, role: 'HR' }, JWT_SECRET, { expiresIn: '8h' });
                return res.json({ success: true, token, role: 'HR', companyId: hr.CompanyID });
            }
        }

        res.status(401).json({ success: false, message: 'Invalid credentials' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error logging in' });
    }
};

// Optional endpoint to manually setup the first HR if needed
exports.getPublicCompanies = async (req, res) => {
    try {
        const data = await docClient.send(new ScanCommand({ TableName: 'Companies' }));
        const companies = data.Items.map(c => ({ id: c.CompanyID, name: c.CompanyName }));
        res.json({ success: true, companies });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch companies' });
    }
};

exports.employeeRegister = async (req, res) => {
    try {
        const { email, password, companyId, name, mobileNumber, department, designation, address } = req.body;
        if (!email || !password || !companyId || !name) {
            return res.status(400).json({ success: false, message: 'Missing required fields' });
        }

        const scanCmd = new ScanCommand({
            TableName: 'Employees',
            FilterExpression: 'Email = :e',
            ExpressionAttributeValues: { ':e': email }
        });
        const data = await docClient.send(scanCmd);
        
        if (data.Items && data.Items.length > 0) {
            return res.status(400).json({ success: false, message: 'Email already registered. Please login.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const employeeId = uuidv4();

        const putCmd = new PutCommand({
            TableName: 'Employees',
            Item: {
                EmployeeID: employeeId,
                CompanyID: companyId,
                Name: name,
                MobileNumber: mobileNumber || '',
                Email: email,
                Department: department || '',
                Designation: designation || '',
                Address: address || '',
                PasswordHash: hashedPassword,
                ImageURLs: [],
                FaceEmbeddings: [],
                CreatedAt: new Date().toISOString()
            }
        });

        await docClient.send(putCmd);
        res.json({ success: true, message: 'Registration successful! You can now log in.' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error registering account' });
    }
};

exports.employeeLogin = async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const scanCmd = new ScanCommand({
            TableName: 'Employees',
            FilterExpression: 'Email = :e',
            ExpressionAttributeValues: { ':e': email }
        });
        const data = await docClient.send(scanCmd);
        
        if (!data.Items || data.Items.length === 0) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }
        
        const employee = data.Items[0];
        
        if (!employee.PasswordHash) {
            return res.status(400).json({ success: false, message: 'Account not claimed yet. Please claim your account first.' });
        }

        const match = await bcrypt.compare(password, employee.PasswordHash);
        if (match) {
            const token = jwt.sign({ id: employee.EmployeeID, companyId: employee.CompanyID, role: 'Employee' }, JWT_SECRET, { expiresIn: '8h' });
            return res.json({ success: true, token, role: 'Employee' });
        }

        res.status(401).json({ success: false, message: 'Invalid credentials' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Error logging in' });
    }
};
