const { CreateTableCommand, ListTablesCommand } = require('@aws-sdk/client-dynamodb');
const { CreateBucketCommand, HeadBucketCommand, PutBucketCorsCommand } = require('@aws-sdk/client-s3');
const { dynamoClient, s3Client } = require('./aws');
require('dotenv').config();

async function initDynamoDB() {
    const { TableNames } = await dynamoClient.send(new ListTablesCommand({}));
    
    const tables = [
        {
            TableName: 'Companies',
            KeySchema: [{ AttributeName: 'CompanyID', KeyType: 'HASH' }],
            AttributeDefinitions: [{ AttributeName: 'CompanyID', AttributeType: 'S' }],
            ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
        },
        {
            TableName: 'HRUsers',
            KeySchema: [{ AttributeName: 'HRID', KeyType: 'HASH' }],
            AttributeDefinitions: [
                { AttributeName: 'HRID', AttributeType: 'S' },
                { AttributeName: 'Email', AttributeType: 'S' }
            ],
            GlobalSecondaryIndexes: [{
                IndexName: 'EmailIndex',
                KeySchema: [{ AttributeName: 'Email', KeyType: 'HASH' }],
                Projection: { ProjectionType: 'ALL' },
                ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
            }],
            ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
        },
        {
            TableName: 'Employees',
            KeySchema: [{ AttributeName: 'EmployeeID', KeyType: 'HASH' }],
            AttributeDefinitions: [
                { AttributeName: 'EmployeeID', AttributeType: 'S' },
                { AttributeName: 'CompanyID', AttributeType: 'S' }
            ],
            GlobalSecondaryIndexes: [{
                IndexName: 'CompanyIndex',
                KeySchema: [{ AttributeName: 'CompanyID', KeyType: 'HASH' }],
                Projection: { ProjectionType: 'ALL' },
                ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
            }],
            ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
        },
        {
            TableName: 'Attendance',
            KeySchema: [{ AttributeName: 'AttendanceID', KeyType: 'HASH' }],
            AttributeDefinitions: [
                { AttributeName: 'AttendanceID', AttributeType: 'S' },
                { AttributeName: 'EmployeeID', AttributeType: 'S' },
                { AttributeName: 'Date', AttributeType: 'S' },
                { AttributeName: 'CompanyID', AttributeType: 'S' }
            ],
            GlobalSecondaryIndexes: [
                {
                    IndexName: 'EmployeeDateIndex',
                    KeySchema: [
                        { AttributeName: 'EmployeeID', KeyType: 'HASH' },
                        { AttributeName: 'Date', KeyType: 'RANGE' }
                    ],
                    Projection: { ProjectionType: 'ALL' },
                    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
                },
                {
                    IndexName: 'CompanyDateIndex',
                    KeySchema: [
                        { AttributeName: 'CompanyID', KeyType: 'HASH' },
                        { AttributeName: 'Date', KeyType: 'RANGE' }
                    ],
                    Projection: { ProjectionType: 'ALL' },
                    ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
                }
            ],
            ProvisionedThroughput: { ReadCapacityUnits: 5, WriteCapacityUnits: 5 }
        }
    ];

    for (let table of tables) {
        if (!TableNames.includes(table.TableName)) {
            console.log(`Creating table ${table.TableName}...`);
            await dynamoClient.send(new CreateTableCommand(table));
            console.log(`Created table ${table.TableName}`);
        } else {
            console.log(`Table ${table.TableName} already exists.`);
        }
    }
}

async function initS3() {
    const bucketName = process.env.S3_BUCKET_NAME;
    try {
        await s3Client.send(new HeadBucketCommand({ Bucket: bucketName }));
        console.log(`Bucket ${bucketName} already exists.`);
    } catch (err) {
        if (err.name === 'NotFound') {
            console.log(`Creating bucket ${bucketName}...`);
            await s3Client.send(new CreateBucketCommand({ Bucket: bucketName }));
            console.log(`Created bucket ${bucketName}`);
            
            // Allow public read for images so frontend can display them
            // In a real app we might use pre-signed URLs, but public read is easier for profiles
            // Actually, we'll use CORS to allow uploads from frontend if needed, but we do uploads via backend
        } else {
            console.error(`Error checking bucket: ${err}`);
        }
    }
}

async function init() {
    try {
        await initDynamoDB();
        await initS3();
        console.log("AWS Initialization Complete!");
    } catch (e) {
        console.error("AWS Initialization Failed", e);
    }
}

if (require.main === module) {
    init();
}

module.exports = init;
