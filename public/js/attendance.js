const token = localStorage.getItem('token');
if (!token) window.location.href = 'index.html';

const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const scanBtn = document.getElementById('scanBtn');
const loader = document.getElementById('loader');
const resultCard = document.getElementById('resultCard');
const errorCard = document.getElementById('errorCard');

// Load Models
Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models')
]).then(() => {
    console.log("FaceAPI Models Loaded");
    startWebcam();
}).catch(e => console.error("Error loading models", e));

// Start Webcam
async function startWebcam() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        video.srcObject = stream;
    } catch (err) {
        alert("Camera access denied or unavailable.");
    }
}

scanBtn.addEventListener('click', async () => {
    // Hide previous results
    resultCard.classList.add('d-none');
    errorCard.classList.add('d-none');
    
    // Show loader
    loader.style.display = 'block';
    scanBtn.disabled = true;

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw current frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    try {
        const detection = await faceapi.detectSingleFace(canvas).withFaceLandmarks().withFaceDescriptor();
        
        if (!detection) {
            throw new Error("No face detected! Please ensure your face is clearly visible.");
        }
        
        const embedding = Array.from(detection.descriptor);
        
        const formData = new FormData();
        formData.append('embedding', JSON.stringify(embedding));
        
        // Also send image so backend has it if needed (optional since backend only needs embedding now)
        canvas.toBlob(async (blob) => {
            formData.append('face', blob, 'scan.jpg');

            try {
                const res = await fetch('/api/attendance/scan', {
                    method: 'POST',
                    headers: { 'Authorization': `Bearer ${token}` },
                    body: formData
                });
                const data = await res.json();

                loader.style.display = 'none';
                scanBtn.disabled = false;

                if (data.success) {
                    document.getElementById('resName').innerText = data.employee.name;
                    document.getElementById('resTime').innerText = data.time;
                    resultCard.classList.remove('d-none');
                    
                    setTimeout(() => {
                        resultCard.classList.add('d-none');
                    }, 5000);
                } else {
                    document.getElementById('errorMsg').innerText = data.message;
                    errorCard.classList.remove('d-none');
                    
                    setTimeout(() => {
                        errorCard.classList.add('d-none');
                    }, 5000);
                }
            } catch (err) {
                loader.style.display = 'none';
                scanBtn.disabled = false;
                document.getElementById('errorMsg').innerText = "Network Error.";
                errorCard.classList.remove('d-none');
            }
        }, 'image/jpeg');
    } catch (err) {
        loader.style.display = 'none';
        scanBtn.disabled = false;
        document.getElementById('errorMsg').innerText = err.message || "Failed to analyze face.";
        errorCard.classList.remove('d-none');
        setTimeout(() => {
            errorCard.classList.add('d-none');
        }, 5000);
    }
});
