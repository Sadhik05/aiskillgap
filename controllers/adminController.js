const { docClient } = require('../utils/aws');
const { PutCommand, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');

exports.createCompany = async (req, res) => {
    try {
        const { companyName, industry, address } = req.body;
        const companyId = uuidv4();

        const params = {
            TableName: 'Companies',
            Item: {
                CompanyID: companyId,
                CompanyName: companyName,
                Industry: industry,
                Address: address,
                Status: 'Active',
                CreatedAt: new Date().toISOString()
            }
        };

        await docClient.send(new PutCommand(params));
        res.json({ success: true, message: 'Company created successfully', companyId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to create company' });
    }
};

exports.getCompanies = async (req, res) => {
    try {
        const params = { TableName: 'Companies' };
        const data = await docClient.send(new ScanCommand(params));
        res.json({ success: true, companies: data.Items });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch companies' });
    }
};

exports.updateCompanyStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const params = {
            TableName: 'Companies',
            Key: { CompanyID: id },
            UpdateExpression: 'set #s = :s',
            ExpressionAttributeNames: { '#s': 'Status' },
            ExpressionAttributeValues: { ':s': status },
            ReturnValues: 'ALL_NEW'
        };

        const data = await docClient.send(new UpdateCommand(params));
        res.json({ success: true, company: data.Attributes });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to update company status' });
    }
};

exports.createHR = async (req, res) => {
    try {
        const { companyId, name, email, password } = req.body;
        const hrId = uuidv4();
        const passwordHash = await bcrypt.hash(password, 10);

        const params = {
            TableName: 'HRUsers',
            Item: {
                HRID: hrId,
                CompanyID: companyId,
                Name: name,
                Email: email,
                PasswordHash: passwordHash,
                Status: 'Active',
                CreatedAt: new Date().toISOString()
            }
        };

        await docClient.send(new PutCommand(params));
        res.json({ success: true, message: 'HR account created successfully', hrId });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to create HR account' });
    }
};

exports.getHRs = async (req, res) => {
    try {
        const params = { TableName: 'HRUsers' };
        const data = await docClient.send(new ScanCommand(params));
        // Remove password hash before sending
        const hrs = data.Items.map(hr => {
            const { PasswordHash, ...rest } = hr;
            return rest;
        });
        res.json({ success: true, hrs });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch HRs' });
    }
};

exports.updateHRStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const params = {
            TableName: 'HRUsers',
            Key: { HRID: id },
            UpdateExpression: 'set #s = :s',
            ExpressionAttributeNames: { '#s': 'Status' },
            ExpressionAttributeValues: { ':s': status },
            ReturnValues: 'ALL_NEW'
        };

        const data = await docClient.send(new UpdateCommand(params));
        const { PasswordHash, ...rest } = data.Attributes;
        res.json({ success: true, hr: rest });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to update HR status' });
    }
};

exports.getStats = async (req, res) => {
    try {
        // Very basic stats via Scan (not recommended for large tables, but okay for demo)
        const companies = await docClient.send(new ScanCommand({ TableName: 'Companies', Select: 'COUNT' }));
        const hrs = await docClient.send(new ScanCommand({ TableName: 'HRUsers', Select: 'COUNT' }));
        const employees = await docClient.send(new ScanCommand({ TableName: 'Employees', Select: 'COUNT' }));

        res.json({
            success: true,
            stats: {
                companies: companies.Count,
                hrs: hrs.Count,
                employees: employees.Count
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch stats' });
    }
};
