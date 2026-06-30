const token = localStorage.getItem('token');
if (!token) window.location.href = 'index.html';

const headers = {
    'Authorization': `Bearer ${token}`
};

function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

async function loadEmployees() {
    const res = await fetch('/api/hr/employees', { headers });
    const data = await res.json();
    const tbody = document.getElementById('employeeTableBody');
    tbody.innerHTML = '';
    if (data.success) {
        data.employees.forEach(emp => {
            const photoUrl = (emp.ImageURLs && emp.ImageURLs.length > 0 && emp.ImageURLs[0]) ? emp.ImageURLs[0] : '';
            const photoHtml = photoUrl 
                ? `<img src="${photoUrl}" class="employee-avatar" onclick='openEmployeeProfile(${JSON.stringify(emp).replace(/'/g, "&apos;")})'>`
                : `<div class="employee-avatar bg-secondary text-white d-flex align-items-center justify-content-center fw-bold" onclick='openEmployeeProfile(${JSON.stringify(emp).replace(/'/g, "&apos;")})'>?</div>`;

            tbody.innerHTML += `<tr>
                <td>${photoHtml}</td>
                <td><small class="text-muted">${emp.EmployeeID}</small></td>
                <td class="fw-bold">${emp.Name}</td>
                <td><span class="badge bg-secondary text-light">${emp.Department}</span></td>
                <td>${emp.Designation}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteEmployee('${emp.EmployeeID}')">Delete</button>
                </td>
            </tr>`;
        });
    }
}

async function loadAttendance() {
    const date = document.getElementById('filterDate').value;
    let url = '/api/hr/attendance';
    if (date) url += `?date=${date}`;

    const res = await fetch(url, { headers });
    const data = await res.json();
    const tbody = document.getElementById('attendanceTableBody');
    tbody.innerHTML = '';
    if (data.success) {
        data.attendance.forEach(att => {
            tbody.innerHTML += `<tr>
                <td class="fw-bold">${att.Name || 'Unknown'}</td>
                <td>${att.Time}</td>
                <td>${att.Designation || 'Unknown'}</td>
                <td><span class="badge bg-primary">${att.Department || 'Unknown'}</span></td>
            </tr>`;
        });
    }
}

Promise.all([
    faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
    faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
    faceapi.nets.faceRecognitionNet.loadFromUri('/models')
]).then(() => {
    console.log("FaceAPI Models Loaded");
}).catch(e => console.error("Error loading models", e));

let hrStream = null;
let hrLiveBlob = null;

document.getElementById('hrStartCamBtn')?.addEventListener('click', async () => {
    try {
        hrStream = await navigator.mediaDevices.getUserMedia({ video: true });
        document.getElementById('hrVideo').srcObject = hrStream;
        document.getElementById('hrLiveCamContainer').classList.remove('d-none');
        document.getElementById('hrStartCamBtn').classList.add('d-none');
    } catch (err) {
        alert('Could not access camera. Please check permissions.');
    }
});

document.getElementById('hrCaptureBtn')?.addEventListener('click', () => {
    const video = document.getElementById('hrVideo');
    const canvas = document.getElementById('hrCanvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    
    canvas.toBlob(blob => {
        hrLiveBlob = blob;
        document.getElementById('hrLiveStatus').classList.remove('d-none');
        // Stop camera
        if (hrStream) hrStream.getTracks().forEach(track => track.stop());
        document.getElementById('hrLiveCamContainer').classList.add('d-none');
    }, 'image/jpeg', 0.9);
});

document.getElementById('employeeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('regBtn');
    const status = document.getElementById('regStatus');
    
    btn.disabled = true;
    btn.innerText = 'Detecting Faces and Generating Embeddings...';
    status.className = 'alert d-none';

    const name = document.getElementById('eName').value;
    const email = document.getElementById('eEmail').value;
    const mobileNumber = document.getElementById('eMobile').value;
    const department = document.getElementById('eDept').value;
    const designation = document.getElementById('eDesig').value;
    const address = document.getElementById('eAddress').value;
    const files = document.getElementById('eFaces').files;

    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    formData.append('mobileNumber', mobileNumber);
    formData.append('department', department);
    formData.append('designation', designation);
    formData.append('address', address);
    
    const faceEmbeddings = [];

    try {
        if (hrLiveBlob) {
            formData.append('faces', hrLiveBlob, 'live-capture.jpg');
            const img = await faceapi.bufferToImage(hrLiveBlob);
            const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
            if (detection) {
                faceEmbeddings.push(Array.from(detection.descriptor));
            } else {
                throw new Error("Could not detect a clear face in live picture.");
            }
        } else {
            for (let i = 0; i < files.length; i++) {
                formData.append('faces', files[i]);
                const img = await faceapi.bufferToImage(files[i]);
                const detection = await faceapi.detectSingleFace(img).withFaceLandmarks().withFaceDescriptor();
                
                if (detection) {
                    faceEmbeddings.push(Array.from(detection.descriptor));
                } else {
                    throw new Error(`Could not detect a clear face in image ${i + 1}`);
                }
            }
        }
        
        formData.append('embeddings', JSON.stringify(faceEmbeddings));

        btn.innerText = 'Uploading to Server...';
        const res = await fetch('/api/hr/employees', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` },
            body: formData
        });
        const data = await res.json();

        if (data.success) {
            status.className = 'alert alert-success';
            status.innerText = 'Employee registered successfully!';
            document.getElementById('employeeForm').reset();
            hrLiveBlob = null;
            document.getElementById('hrLiveStatus').classList.add('d-none');
            document.getElementById('hrStartCamBtn').classList.remove('d-none');
            loadEmployees();
            setTimeout(() => {
                bootstrap.Modal.getInstance(document.getElementById('employeeModal')).hide();
                status.className = 'alert d-none';
            }, 2000);
        } else {
            status.className = 'alert alert-danger';
            status.innerText = data.message;
        }
    } catch (err) {
        status.className = 'alert alert-danger';
        status.innerText = 'An error occurred during registration.';
    } finally {
        btn.disabled = false;
        btn.innerText = 'Register Employee & Train Face';
    }
});

async function deleteEmployee(id) {
    if (confirm('Are you sure you want to delete this employee?')) {
        await fetch(`/api/hr/employees/${id}`, {
            method: 'DELETE',
            headers
        });
        loadEmployees();
    }
}

function exportAttendance() {
    const date = document.getElementById('filterDate').value;
    let url = '/api/hr/attendance/export';
    if (date) url += `?date=${date}`;

    fetch(url, { headers })
        .then(res => res.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `attendance_${date || 'all'}.xlsx`;
            document.body.appendChild(a);
            a.click();
            a.remove();
        });
}

function openEmployeeProfile(emp) {
    document.getElementById('profileName').innerText = emp.Name;
    document.getElementById('profileDept').innerText = emp.Department;
    document.getElementById('profileDesig').innerText = emp.Designation;
    document.getElementById('profileId').innerText = emp.EmployeeID.substring(0, 8).toUpperCase();
    document.getElementById('profileEmail').innerText = emp.Email || '---';
    document.getElementById('profileMobile').innerText = emp.MobileNumber || '---';
    document.getElementById('profileAddress').innerText = emp.Address || '---';

    const photoImg = document.getElementById('profilePhoto');
    const placeholder = document.getElementById('profilePhotoPlaceholder');
    const uploadBtn = document.getElementById('profileUploadFaceBtn');

    if (emp.ImageURLs && emp.ImageURLs.length > 0) {
        photoImg.src = emp.ImageURLs[0];
        photoImg.classList.remove('d-none');
        placeholder.classList.add('d-none');
        placeholder.classList.remove('d-flex');
        uploadBtn.innerText = 'Update Face Photos';
    } else {
        photoImg.src = '';
        photoImg.classList.add('d-none');
        placeholder.classList.remove('d-none');
        placeholder.classList.add('d-flex');
        uploadBtn.innerText = 'Upload Missing Face Photos';
    }

    // Keep ID in memory for later if needed
    window.currentProfileId = emp.EmployeeID;

    const modal = new bootstrap.Modal(document.getElementById('employeeProfileModal'));
    modal.show();
}

function openFaceUpload() {
    // Hide profile modal and open registration/edit modal with pre-filled details
    // In a real production app, this would open an update endpoint.
    alert("This would open the face upload process for Employee ID: " + window.currentProfileId);
}

// Bulk upload removed.

// Set default date to today
document.getElementById('filterDate').value = new Date().toISOString().split('T')[0];

loadEmployees();
loadAttendance();
