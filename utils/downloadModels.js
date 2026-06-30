const https = require('https');
const fs = require('fs');
const path = require('path');

const baseUrl = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';
const modelsPath = path.join(__dirname, '../public/models');

const filesToDownload = [
    'face_landmark_68_model-weights_manifest.json',
    'face_landmark_68_model-shard1',
    'face_recognition_model-weights_manifest.json',
    'face_recognition_model-shard1',
    'face_recognition_model-shard2',
    'ssd_mobilenetv1_model-weights_manifest.json',
    'ssd_mobilenetv1_model-shard1',
    'ssd_mobilenetv1_model-shard2'
];

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, response => {
            if (response.statusCode === 200) {
                response.pipe(file);
                file.on('finish', () => {
                    file.close(resolve);
                });
            } else {
                reject(`Server responded with ${response.statusCode}: ${response.statusMessage}`);
            }
        }).on('error', err => {
            fs.unlink(dest, () => reject(err.message));
        });
    });
}

async function start() {
    if (!fs.existsSync(modelsPath)) fs.mkdirSync(modelsPath, { recursive: true });

    for (let filename of filesToDownload) {
        console.log(`Downloading ${filename}...`);
        try {
            await downloadFile(baseUrl + filename, path.join(modelsPath, filename));
            console.log(`Success: ${filename}`);
        } catch (e) {
            console.error(`Failed to download ${filename}`, e);
        }
    }
}

start();
