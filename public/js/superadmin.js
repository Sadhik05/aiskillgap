const token = localStorage.getItem('token');
if (!token) window.location.href = 'index.html';

const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
};

function logout() {
    localStorage.removeItem('token');
    window.location.href = 'index.html';
}

async function loadStats() {
    const res = await fetch('/api/admin/stats', { headers });
    const data = await res.json();
    if (data.success) {
        document.getElementById('totalCompanies').innerText = data.stats.companies;
        document.getElementById('totalHRs').innerText = data.stats.hrs;
    }
}

async function loadCompanies() {
    const res = await fetch('/api/admin/companies', { headers });
    const data = await res.json();
    const list = document.getElementById('companyList');
    const hrCompanySelect = document.getElementById('hrCompanyId');
    
    list.innerHTML = '';
    if (hrCompanySelect) hrCompanySelect.innerHTML = '<option value="">-- Select Company --</option>';
    
    if (data.success) {
        data.companies.forEach(c => {
            list.innerHTML += `<li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>${c.CompanyName}</strong><br>
                    <small>ID: ${c.CompanyID}</small><br>
                    <span class="badge bg-${c.Status === 'Active' ? 'success' : 'danger'}">${c.Status}</span>
                </div>
                <button class="btn btn-sm btn-outline-secondary" onclick="toggleCompanyStatus('${c.CompanyID}', '${c.Status}')">Toggle Status</button>
            </li>`;
            
            if (hrCompanySelect && c.Status === 'Active') {
                hrCompanySelect.innerHTML += `<option value="${c.CompanyID}">${c.CompanyName} (${c.CompanyID})</option>`;
            }
        });
    }
}

async function loadHRs() {
    const res = await fetch('/api/admin/hrs', { headers });
    const data = await res.json();
    const list = document.getElementById('hrList');
    list.innerHTML = '';
    if (data.success) {
        data.hrs.forEach(h => {
            list.innerHTML += `<li class="list-group-item d-flex justify-content-between align-items-center">
                <div>
                    <strong>${h.Name}</strong> (${h.Email})<br>
                    <small>Company ID: ${h.CompanyID}</small><br>
                    <span class="badge bg-${h.Status === 'Active' ? 'success' : 'danger'}">${h.Status}</span>
                </div>
                <button class="btn btn-sm btn-outline-secondary" onclick="toggleHRStatus('${h.HRID}', '${h.Status}')">Toggle Status</button>
            </li>`;
        });
    }
}

document.getElementById('companyForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const companyName = document.getElementById('cName').value;
    const industry = document.getElementById('cIndustry').value;
    const address = document.getElementById('cAddress').value;

    const res = await fetch('/api/admin/companies', {
        method: 'POST',
        headers,
        body: JSON.stringify({ companyName, industry, address })
    });
    if (res.ok) {
        alert('Company added');
        document.getElementById('companyForm').reset();
        bootstrap.Modal.getInstance(document.getElementById('companyModal')).hide();
        loadCompanies();
        loadStats();
    }
});

document.getElementById('hrForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const companyId = document.getElementById('hCompanyId').value;
    const name = document.getElementById('hName').value;
    const email = document.getElementById('hEmail').value;
    const password = document.getElementById('hPassword').value;

    const res = await fetch('/api/admin/hrs', {
        method: 'POST',
        headers,
        body: JSON.stringify({ companyId, name, email, password })
    });
    if (res.ok) {
        alert('HR Account created');
        document.getElementById('hrForm').reset();
        bootstrap.Modal.getInstance(document.getElementById('hrModal')).hide();
        loadHRs();
        loadStats();
    }
});

async function toggleCompanyStatus(id, currentStatus) {
    const status = currentStatus === 'Active' ? 'Inactive' : 'Active';
    await fetch(`/api/admin/companies/${id}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
    });
    loadCompanies();
}

async function toggleHRStatus(id, currentStatus) {
    const status = currentStatus === 'Active' ? 'Inactive' : 'Active';
    await fetch(`/api/admin/hrs/${id}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status })
    });
    loadHRs();
}

loadStats();
loadCompanies();
loadHRs();
