const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/dist/face-api.min.js';
const dest = path.join(__dirname, '../public/js/face-api.min.js');

const file = fs.createWriteStream(dest);
https.get(url, response => {
    response.pipe(file);
    file.on('finish', () => {
        file.close();
        console.log('Downloaded face-api.min.js');
    });
});
