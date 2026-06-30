const multer = require('multer');
const multerS3 = require('multer-s3');
const { s3Client } = require('../utils/aws');
require('dotenv').config();

const upload = multer({
    storage: multerS3({
        s3: s3Client,
        bucket: process.env.S3_BUCKET_NAME,
        contentType: multerS3.AUTO_CONTENT_TYPE,
        key: function (req, file, cb) {
            const ext = file.mimetype.split('/')[1];
            cb(null, `employee-faces/${Date.now().toString()}-${Math.round(Math.random() * 1E9)}.${ext}`);
        }
    })
});

module.exports = upload;
