const { docClient, s3Client } = require('../utils/aws');
const { QueryCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
require('dotenv').config();

exports.getProfile = async (req, res) => {
    try {
        const employeeId = req.user.id;
        
        const qCmd = new QueryCommand({
            TableName: 'Employees',
            KeyConditionExpression: 'EmployeeID = :id',
            ExpressionAttributeValues: { ':id': employeeId }
        });
        
        const data = await docClient.send(qCmd);
        if (data.Items && data.Items.length > 0) {
            const employee = data.Items[0];
            // Don't send password hash back
            delete employee.PasswordHash;
            return res.json({ success: true, employee });
        }
        res.status(404).json({ success: false, message: 'Employee not found' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Error fetching profile' });
    }
};

exports.setupFace = async (req, res) => {
    try {
        const employeeId = req.user.id;
        const faceEmbeddings = req.body.embeddings ? JSON.parse(req.body.embeddings) : [];
        
        if (faceEmbeddings.length === 0 || !req.files || req.files.length === 0) {
            return res.status(400).json({ success: false, message: 'Face embeddings and image are required.' });
        }

        const imageURLs = [];
        for (const file of req.files) {
            imageURLs.push(file.location);
        }

        const updateCmd = new UpdateCommand({
            TableName: 'Employees',
            Key: { EmployeeID: employeeId },
            UpdateExpression: 'SET ImageURLs = list_append(if_not_exists(ImageURLs, :emptyList), :imgs), FaceEmbeddings = list_append(if_not_exists(FaceEmbeddings, :emptyList), :embs)',
            ExpressionAttributeValues: {
                ':imgs': imageURLs,
                ':embs': faceEmbeddings,
                ':emptyList': []
            }
        });

        await docClient.send(updateCmd);
        res.json({ success: true, message: 'Face added successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Error saving face data' });
    }
};
