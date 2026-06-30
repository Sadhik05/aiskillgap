const token = localStorage.getItem('employeeToken');
if (!token) window.location.href = 'employee-login.html';

const headers = { 'Authorization': `Bearer ${token}` };

function logout() {
    localStorage.removeItem('employeeToken');
    window.location.href = 'employee-login.html';
}

async function loadProfile() {
    try {
        const res = await fetch('/api/employee/profile', { headers });
        const data = await res.json();
        if (data.success) {
            const emp = data.employee;
            document.getElementById('empName').innerText = emp.Name;
            document.getElementById('empDesig').innerText = emp.Designation;
            document.getElementById('empDept').innerText = emp.Department;
            document.getElementById('empId').innerText = emp.EmployeeID.substring(0, 8).toUpperCase();
            document.getElementById('empEmail').innerText = emp.Email || '---';
            document.getElementById('empMobile').innerText = emp.MobileNumber || '---';
            document.getElementById('empAddress').innerText = emp.Address || '---';

            const photo = document.getElementById('empPhoto');
            const placeholder = document.getElementById('empPhotoPlaceholder');
            if (emp.ImageURLs && emp.ImageURLs.length > 0) {
                photo.src = emp.ImageURLs[0];
                photo.classList.remove('d-none');
                placeholder.classList.add('d-none');
                placeholder.classList.remove('d-flex');
            }
        } else {
            alert('Failed to load profile');
            logout();
        }
    } catch (err) {
        console.error(err);
    }
}

// Setup FaceAPI and Camera
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const startBtn = document.getElementById('startCamBtn');
const captureBtn = document.getElementById('captureBtn');
const statusDiv = document.getElementById('status');
let stream = null;

Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models')
]).then(() => {
    console.log("FaceAPI Models Loaded");
}).catch(e => console.error("Error loading models", e));

startBtn.addEventListener('click', async () => {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        startBtn.classList.add('d-none');
        captureBtn.disabled = false;
    } catch (err) {
        statusDiv.className = 'alert alert-danger';
        statusDiv.innerText = 'Could not access the camera. Please allow camera permissions.';
        statusDiv.classList.remove('d-none');
    }
});

captureBtn.addEventListener('click', async () => {
    captureBtn.disabled = true;
    captureBtn.innerText = 'Analyzing face...';
    statusDiv.classList.add('d-none');

    // Draw video frame to canvas
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to Blob
    canvas.toBlob(async (blob) => {
        try {
            // Detect face from the canvas (which is an image element basically)
            const img = await faceapi.bufferToImage(blob);
            const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();

            if (!detection) {
                statusDiv.className = 'alert alert-warning';
                statusDiv.innerText = 'No clear face detected! Please look straight into the camera and ensure good lighting.';
                statusDiv.classList.remove('d-none');
                captureBtn.disabled = false;
                captureBtn.innerText = 'Capture & Register Face';
                return;
            }

            const faceEmbeddings = [Array.from(detection.descriptor)];

            // Upload to server
            captureBtn.innerText = 'Saving profile...';
            const formData = new FormData();
            formData.append('faces', blob, 'live-capture.jpg');
            formData.append('embeddings', JSON.stringify(faceEmbeddings));

            const res = await fetch('/api/employee/face', {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` }, // Do NOT set Content-Type for FormData
                body: formData
            });

            const data = await res.json();
            if (data.success) {
                statusDiv.className = 'alert alert-success';
                statusDiv.innerText = 'Face successfully registered! You can now use the scanner.';
                statusDiv.classList.remove('d-none');
                
                // Stop camera
                if (stream) stream.getTracks().forEach(track => track.stop());
                video.srcObject = null;
                
                loadProfile(); // Reload to show new picture
            } else {
                throw new Error(data.message);
            }
        } catch (err) {
            statusDiv.className = 'alert alert-danger';
            statusDiv.innerText = 'Server error during upload: ' + err.message;
            statusDiv.classList.remove('d-none');
            captureBtn.disabled = false;
            captureBtn.innerText = 'Capture & Register Face';
        }
    }, 'image/jpeg', 0.9);
});

loadProfile();
