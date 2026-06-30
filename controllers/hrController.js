const { docClient, s3Client } = require('../utils/aws');
const { PutCommand, QueryCommand, DeleteCommand } = require('@aws-sdk/lib-dynamodb');
const { DeleteObjectCommand } = require('@aws-sdk/client-s3');
const { v4: uuidv4 } = require('uuid');
const exceljs = require('exceljs');
const axios = require('axios');

exports.registerEmployee = async (req, res) => {
    try {
        const { name, mobileNumber, email, department, designation, address } = req.body;
        const companyId = req.user.companyId;
        const employeeId = uuidv4();
        
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: 'At least one face image is required.' });
        }

        const imageURLs = [];
        let faceEmbeddings = [];
        try {
            if (req.body.embeddings) {
                faceEmbeddings = JSON.parse(req.body.embeddings);
            }
        } catch (e) {
            console.error('Failed to parse embeddings', e);
        }

        // For each uploaded image, get the S3 URL
        for (const file of req.files) {
            imageURLs.push(file.location);
        }

        if (!faceEmbeddings || faceEmbeddings.length === 0) {
            return res.status(400).json({ success: false, message: 'Failed to generate face embeddings on client side.' });
        }

        const params = {
            TableName: 'Employees',
            Item: {
                EmployeeID: employeeId,
                CompanyID: companyId,
                Name: name,
                MobileNumber: mobileNumber,
                Email: email,
                Department: department,
                Designation: designation,
                Address: address,
                ImageURLs: imageURLs,
                FaceEmbeddings: faceEmbeddings,
                CreatedAt: new Date().toISOString()
            }
        };

        await docClient.send(new PutCommand(params));
        res.json({ success: true, message: 'Employee registered successfully', employeeId });
    } catch (error) {
        console.error("Register Employee Error:", error);
        res.status(500).json({ success: false, message: 'Failed to register employee: ' + error.message });
    }
};

exports.downloadExcelTemplate = async (req, res) => {
    try {
        const workbook = new exceljs.Workbook();
        const worksheet = workbook.addWorksheet('Bulk Upload Template');
        
        worksheet.columns = [
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Mobile Number', key: 'mobileNumber', width: 20 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'Department', key: 'department', width: 25 },
            { header: 'Designation', key: 'designation', width: 25 },
            { header: 'Address', key: 'address', width: 40 },
            { header: 'Image Link (Optional)', key: 'imageLink', width: 40 }
        ];

        // Add a sample row
        worksheet.addRow({
            name: 'John Doe',
            mobileNumber: '+1234567890',
            email: 'john.doe@example.com',
            department: 'Software Engineering',
            designation: 'Software Engineer',
            address: '123 Tech Street, City',
            imageLink: 'https://example.com/photo.jpg'
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=' + 'bulk_upload_template.xlsx');
        
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error("Template Gen Error:", error);
        res.status(500).json({ success: false, message: 'Failed to generate template' });
    }
};

exports.bulkUploadEmployees = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Excel file is required.' });
        }

        const companyId = req.user.companyId;
        const workbook = new exceljs.Workbook();
        await workbook.xlsx.load(req.file.buffer);
        
        const worksheet = workbook.worksheets[0];
        let count = 0;

        // Iterate over all rows that have values in a worksheet
        worksheet.eachRow({ includeEmpty: false }, async function(row, rowNumber) {
            if (rowNumber === 1) return; // skip header
            
            const name = row.getCell(1).value;
            const mobileNumber = row.getCell(2).value;
            const email = row.getCell(3).value;
            const department = row.getCell(4).value;
            const designation = row.getCell(5).value;
            const address = row.getCell(6).value;
            const imageLink = row.getCell(7).value;

            if (name) {
                const employeeId = uuidv4();
                
                // Parse Image Link properly if it's a hyperlink object in Excel
                let parsedImageUrl = '';
                if (imageLink) {
                    if (typeof imageLink === 'object' && imageLink.text && imageLink.hyperlink) {
                        parsedImageUrl = imageLink.hyperlink;
                    } else {
                        parsedImageUrl = imageLink.toString();
                    }
                }

                const params = {
                    TableName: 'Employees',
                    Item: {
                        EmployeeID: employeeId,
                        CompanyID: companyId,
                        Name: name.toString(),
                        MobileNumber: mobileNumber ? mobileNumber.toString() : '',
                        Email: email ? email.toString() : '',
                        Department: department ? department.toString() : 'Unknown',
                        Designation: designation ? designation.toString() : 'Unknown',
                        Address: address ? address.toString() : '',
                        ImageURLs: parsedImageUrl ? [parsedImageUrl] : [],
                        FaceEmbeddings: [],
                        CreatedAt: new Date().toISOString()
                    }
                };
                // Async put without blocking loop
                docClient.send(new PutCommand(params)).catch(e => console.error("Bulk insert row error:", e));
                count++;
            }
        });

        // Add a slight delay to allow background insertions
        setTimeout(() => {
            res.json({ success: true, message: 'Bulk upload completed', count });
        }, 1000);

    } catch (error) {
        console.error("Bulk Upload Error:", error);
        res.status(500).json({ success: false, message: 'Failed to process bulk upload: ' + error.message });
    }
};

exports.getEmployees = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        
        const params = {
            TableName: 'Employees',
            IndexName: 'CompanyIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };

        const data = await docClient.send(new QueryCommand(params));
        
        // Remove embeddings from response to save bandwidth
        const employees = data.Items.map(emp => {
            const { FaceEmbeddings, ...rest } = emp;
            return rest;
        });

        res.json({ success: true, employees });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch employees' });
    }
};

exports.deleteEmployee = async (req, res) => {
    try {
        const { id } = req.params;
        const companyId = req.user.companyId;

        // Optionally, check if employee belongs to company and delete S3 images
        const params = {
            TableName: 'Employees',
            Key: { EmployeeID: id }
        };

        await docClient.send(new DeleteCommand(params));
        res.json({ success: true, message: 'Employee deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to delete employee' });
    }
};

exports.getAttendance = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        const date = req.query.date; // Optional filter

        let params = {
            TableName: 'Attendance',
            IndexName: 'CompanyDateIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };

        if (date) {
            params.KeyConditionExpression += ' AND #d = :d';
            params.ExpressionAttributeNames = { '#d': 'Date' };
            params.ExpressionAttributeValues[':d'] = date;
        }

        const data = await docClient.send(new QueryCommand(params));

        // Fetch employees to get Name, Department, Designation
        const empParams = {
            TableName: 'Employees',
            IndexName: 'CompanyIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };
        const empData = await docClient.send(new QueryCommand(empParams));
        const empMap = {};
        empData.Items.forEach(e => {
            empMap[e.EmployeeID] = e;
        });

        const attendance = data.Items.map(item => {
            const emp = empMap[item.EmployeeID] || {};
            return {
                ...item,
                Name: emp.Name || 'Unknown',
                Department: emp.Department || 'Unknown',
                Designation: emp.Designation || 'Unknown'
            };
        });

        res.json({ success: true, attendance });
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to fetch attendance' });
    }
};

exports.exportAttendance = async (req, res) => {
    try {
        const companyId = req.user.companyId;
        
        const params = {
            TableName: 'Attendance',
            IndexName: 'CompanyDateIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };

        const data = await docClient.send(new QueryCommand(params));
        
        // Fetch employees to map Name, Department, Designation
        const empParams = {
            TableName: 'Employees',
            IndexName: 'CompanyIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };
        const empData = await docClient.send(new QueryCommand(empParams));
        const empMap = {};
        empData.Items.forEach(e => {
            empMap[e.EmployeeID] = e;
        });

        const workbook = new exceljs.Workbook();
        const worksheet = workbook.addWorksheet('Attendance');
        
        worksheet.columns = [
            { header: 'Date', key: 'date', width: 15 },
            { header: 'Time', key: 'time', width: 15 },
            { header: 'Name', key: 'name', width: 25 },
            { header: 'Designation', key: 'designation', width: 25 },
            { header: 'Department', key: 'department', width: 25 },
            { header: 'Status', key: 'status', width: 15 }
        ];

        data.Items.forEach(item => {
            const emp = empMap[item.EmployeeID] || {};
            worksheet.addRow({
                date: item.Date,
                time: item.Time,
                name: emp.Name || 'Unknown',
                designation: emp.Designation || 'Unknown',
                department: emp.Department || 'Unknown',
                status: item.Status
            });
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=' + 'attendance.xlsx');
        
        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ success: false, message: 'Failed to export attendance' });
    }
};
