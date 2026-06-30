// Fetch companies on load for the register dropdown
document.addEventListener('DOMContentLoaded', async () => {
    const regCompanySelect = document.getElementById('regCompany');
    try {
        const res = await fetch('/api/auth/companies');
        const data = await res.json();
        
        regCompanySelect.innerHTML = '<option value="">-- Select Company --</option>';
        if (data.success && data.companies && data.companies.length > 0) {
            data.companies.forEach(comp => {
                const opt = document.createElement('option');
                opt.value = comp.id;
                opt.textContent = comp.name;
                regCompanySelect.appendChild(opt);
            });
        } else {
            regCompanySelect.innerHTML = '<option value="">No companies available. Please ask Admin.</option>';
        }
    } catch (error) {
        regCompanySelect.innerHTML = '<option value="">Error loading companies</option>';
    }
});

document.getElementById('employeeLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    const errorDiv = document.getElementById('loginError');
    
    btn.disabled = true;
    btn.innerText = 'Logging in...';
    errorDiv.classList.add('d-none');

    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const res = await fetch('/api/auth/employee/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (data.success) {
            localStorage.setItem('employeeToken', data.token);
            window.location.href = 'employee-dashboard.html';
        } else {
            errorDiv.innerText = data.message;
            errorDiv.classList.remove('d-none');
        }
    } catch (err) {
        errorDiv.innerText = 'Server error. Please try again later.';
        errorDiv.classList.remove('d-none');
    } finally {
        btn.disabled = false;
        btn.innerText = 'Login';
    }
});

document.getElementById('employeeRegisterForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('regBtn');
    const statusDiv = document.getElementById('regStatus');
    
    btn.disabled = true;
    btn.innerText = 'Signing up...';
    statusDiv.classList.add('d-none');

    const payload = {
        companyId: document.getElementById('regCompany').value,
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        mobileNumber: document.getElementById('regMobile').value,
        password: document.getElementById('regPassword').value,
        department: document.getElementById('regDept').value,
        designation: document.getElementById('regDesig').value,
        address: document.getElementById('regAddress').value
    };

    try {
        const res = await fetch('/api/auth/employee/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        statusDiv.innerText = data.message;
        statusDiv.classList.remove('d-none');
        statusDiv.className = `alert ${data.success ? 'alert-success' : 'alert-danger'} mt-3`;
        
        if (data.success) {
            document.getElementById('employeeRegisterForm').reset();
            // Automatically switch to login tab after 2 seconds
            setTimeout(() => {
                const loginTab = new bootstrap.Tab(document.getElementById('login-tab'));
                loginTab.show();
                document.getElementById('loginEmail').value = payload.email;
                statusDiv.classList.add('d-none');
            }, 2000);
        }
    } catch (err) {
        statusDiv.innerText = 'Server error. Please try again later.';
        statusDiv.classList.remove('d-none');
        statusDiv.className = 'alert alert-danger mt-3';
    } finally {
        btn.disabled = false;
        btn.innerText = 'Sign Up';
    }
});
