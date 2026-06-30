const { docClient } = require('../utils/aws');
const { QueryCommand, PutCommand } = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');

const MATCH_THRESHOLD = 0.55; // For face-api.js euclidean distance (lower is better)

function euclideanDistance(vecA, vecB) {
    if (vecA.length !== vecB.length) return Infinity;
    let sum = 0;
    for (let i = 0; i < vecA.length; i++) {
        sum += Math.pow(vecA[i] - vecB[i], 2);
    }
    return Math.sqrt(sum);
}

exports.markAttendance = async (req, res) => {
    try {
        const companyId = req.user.companyId;

        if (!req.body.embedding) {
            return res.status(400).json({ success: false, message: 'Face embedding is required.' });
        }

        // 1. Get embedding for the scanned face from the frontend
        let scannedEmbedding;
        try {
            scannedEmbedding = JSON.parse(req.body.embedding);
        } catch(e) {
            return res.status(400).json({ success: false, message: 'Invalid face embedding format.' });
        }

        // 2. Fetch all employees for this company
        const empParams = {
            TableName: 'Employees',
            IndexName: 'CompanyIndex',
            KeyConditionExpression: 'CompanyID = :c',
            ExpressionAttributeValues: { ':c': companyId }
        };

        const empData = await docClient.send(new QueryCommand(empParams));
        const employees = empData.Items || [];

        // 3. Find the best match
        let bestMatch = null;
        let bestDistance = Infinity;

        for (const emp of employees) {
            if (emp.FaceEmbeddings && Array.isArray(emp.FaceEmbeddings)) {
                for (const storedEmbedding of emp.FaceEmbeddings) {
                    const distance = euclideanDistance(scannedEmbedding, storedEmbedding);
                    if (distance < bestDistance) {
                        bestDistance = distance;
                        bestMatch = emp;
                    }
                }
            }
        }

        if (!bestMatch || bestDistance > MATCH_THRESHOLD) {
            return res.status(404).json({ success: false, message: 'No matching employee found or confidence too low.', score: bestDistance });
        }

        const employeeId = bestMatch.EmployeeID;
        const now = new Date();
        const dateStr = now.toISOString().split('T')[0];
        const timeStr = now.toISOString().split('T')[1].substring(0, 8);

        // 4. Prevent Duplicate Attendance for the same day
        const dupParams = {
            TableName: 'Attendance',
            IndexName: 'EmployeeDateIndex',
            KeyConditionExpression: 'EmployeeID = :e AND #d = :d',
            ExpressionAttributeNames: { '#d': 'Date' },
            ExpressionAttributeValues: { ':e': employeeId, ':d': dateStr }
        };

        const dupData = await docClient.send(new QueryCommand(dupParams));
        if (dupData.Items && dupData.Items.length > 0) {
            return res.status(400).json({ success: false, message: 'Attendance already marked for today.', employeeName: bestMatch.Name });
        }

        // 5. Store Attendance
        const attendanceId = uuidv4();
        const attendanceParams = {
            TableName: 'Attendance',
            Item: {
                AttendanceID: attendanceId,
                EmployeeID: employeeId,
                CompanyID: companyId,
                Date: dateStr,
                Time: timeStr,
                Status: 'Present',
                VerificationScore: bestDistance
            }
        };

        await docClient.send(new PutCommand(attendanceParams));

        res.json({
            success: true,
            message: 'Attendance marked successfully.',
            employee: {
                id: employeeId,
                name: bestMatch.Name,
                department: bestMatch.Department
            },
            time: timeStr,
            score: bestDistance
        });

    } catch (error) {
        console.error('Attendance Error:', error);
        res.status(500).json({ success: false, message: 'Failed to process attendance.' });
    }
};
