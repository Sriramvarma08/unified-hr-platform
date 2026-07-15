import { useState, useEffect } from 'react';
import axios from 'axios';

interface AccessRecord {
  app: string;
  is_active: boolean;
}

interface Employee {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  access: AccessRecord[];
}

const AppBadge = ({ app, access, role }: { app: string, access: AccessRecord[], role: string }) => {
  const record = access.find(a => a.app === app);
  
  const roleApps: Record<string, string[]> = {
    "Engineer": ["slack", "github", "google"],
    "Sales": ["slack", "google"]
  };
  const isExpected = roleApps[role]?.includes(app);

  let color = 'bg-gray-100 text-gray-500';
  let text = '⬜ Not Required';

  if (record) {
    if (record.is_active) {
      color = 'bg-green-100 text-green-800';
      text = `✅ ${app.charAt(0).toUpperCase() + app.slice(1)} Active`;
    } else {
      color = 'bg-red-100 text-red-800';
      text = `❌ ${app.charAt(0).toUpperCase() + app.slice(1)} Revoked`;
    }
  } else if (isExpected) {
    color = 'bg-yellow-100 text-yellow-800';
    text = `⏳ ${app.charAt(0).toUpperCase() + app.slice(1)} Pending`;
  }

  return <span className={`px-2 py-1 text-xs rounded-full font-medium ${color}`}>{text}</span>;
};

function App() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [view, setView] = useState('dashboard');
  const [auditLogs, setAuditLogs] = useState([]);
  const [securityFlags, setSecurityFlags] = useState([]);
  
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Engineer');

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('https://unified-hr-backend.onrender.com/api/employees');
      setEmployees(response.data);
    } catch (error) { console.error('Error fetching employees:', error); }
  };

  const fetchAudit = async () => {
    try {
      const [auditRes, flagsRes] = await Promise.all([
        axios.get('https://unified-hr-backend.onrender.com/api/audit'),
        axios.get('https://unified-hr-backend.onrender.com/api/security-flags')
      ]);
      setAuditLogs(auditRes.data);
      setSecurityFlags(flagsRes.data.flags);
    } catch (error) { console.error('Error fetching audit:', error); }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleHire = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('https://unified-hr-backend.onrender.com/api/employees', {
        first_name: firstName, last_name: lastName, email: email, role_template: role
      });
      setFirstName(''); setLastName(''); setEmail(''); setShowForm(false);
      fetchEmployees();
      setTimeout(() => fetchEmployees(), 3000);
      setTimeout(() => fetchEmployees(), 7000);
    } catch (error) { console.error('Error hiring:', error); }
  };

  const handleOffboard = async (id: string) => {
    try {
      await axios.post(`https://unified-hr-backend.onrender.com/api/employees/${id}/offboard`);
      fetchEmployees();
      setTimeout(() => fetchEmployees(), 2000);
      setTimeout(() => fetchEmployees(), 5000);
    } catch (error) { console.error('Error offboarding:', error); }
  };

  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      
      {/* Sidebar */}
      <aside className="w-64 bg-[#1a1a1a] text-white flex flex-col p-4">
        <div className="text-2xl font-bold mb-8 px-2">Unified<span className="text-blue-400">HR</span></div>
        <nav className="flex flex-col space-y-2">
          <button 
            onClick={() => setView('dashboard')}
            className={`text-left py-2 px-3 rounded-lg transition-colors ${view === 'dashboard' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
          >
            📊 Dashboard
          </button>
          <button 
            onClick={() => { setView('audit'); fetchAudit(); }}
            className={`text-left py-2 px-3 rounded-lg transition-colors ${view === 'audit' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
          >
            🛡️ Audit & Security
          </button>
          <button 
            onClick={() => setView('integrations')}
            className={`text-left py-2 px-3 rounded-lg transition-colors mt-4 ${view === 'integrations' ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
          >
            ⚙️ Integrations
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="bg-white p-6 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {view === 'dashboard' ? 'Employee Directory' : view === 'audit' ? 'Audit Logs & Compliance' : 'Integrations Marketplace'}
            </h1>
            <p className="text-gray-500 text-sm">
              {view === 'dashboard' ? 'Manage onboarding and offboarding' : view === 'audit' ? 'SOC2 Type II Ready Audit Trail' : 'Manage your connected IT applications'}
            </p>
          </div>
          {view === 'dashboard' && (
            <button 
              onClick={() => setShowForm(!showForm)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
            >
              {showForm ? 'Cancel' : '+ Onboard New Hire'}
            </button>
          )}
        </header>

        <div className="p-6">
          {showForm && view === 'dashboard' && (
            <form onSubmit={handleHire} className="bg-white p-6 rounded-xl shadow-md mb-8 border border-gray-100">
              <h2 className="text-xl font-bold mb-4">New Employee Details</h2>
              <div className="grid grid-cols-2 gap-4">
                <input type="text" placeholder="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="border p-2 rounded-lg" required />
                <input type="text" placeholder="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} className="border p-2 rounded-lg" required />
                <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="border p-2 rounded-lg col-span-2" required />
                <select value={role} onChange={(e) => setRole(e.target.value)} className="border p-2 rounded-lg col-span-2">
                  <option value="Engineer">Engineer (Slack, GitHub, Google)</option>
                  <option value="Sales">Sales (Slack, Google)</option>
                </select>
              </div>
              <button type="submit" className="mt-4 bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded-lg w-full">
                Confirm & Start Automated Onboarding
              </button>
            </form>
          )}

          {view === 'integrations' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold mb-2">App Integrations</h2>
                <p className="text-sm text-gray-500 mb-6">Connect your workspace apps to enable automated provisioning and deprovisioning.</p>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="border rounded-xl p-5 flex flex-col items-center text-center hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center text-2xl mb-3">#</div>
                    <h3 className="font-bold text-gray-900">Slack</h3>
                    <p className="text-xs text-gray-500 mb-4">Slack Web API + OAuth</p>
                    <button className="w-full bg-green-50 text-green-700 font-medium py-2 rounded-lg text-sm border border-green-200">✅ Connected</button>
                  </div>

                  <div className="border rounded-xl p-5 flex flex-col items-center text-center hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-2xl mb-3">🐙</div>
                    <h3 className="font-bold text-gray-900">GitHub</h3>
                    <p className="text-xs text-gray-500 mb-4">SCIM + REST API</p>
                    <button className="w-full bg-green-50 text-green-700 font-medium py-2 rounded-lg text-sm border border-green-200">✅ Connected</button>
                  </div>

                  <div className="border rounded-xl p-5 flex flex-col items-center text-center hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-2xl mb-3">G</div>
                    <h3 className="font-bold text-gray-900">Google Workspace</h3>
                    <p className="text-xs text-gray-500 mb-4">Admin SDK Directory API</p>
                    <button className="w-full bg-green-50 text-green-700 font-medium py-2 rounded-lg text-sm border border-green-200">✅ Connected</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === 'dashboard' ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left p-4 font-semibold text-gray-600">Employee</th>
                    <th className="text-left p-4 font-semibold text-gray-600">Status</th>
                    <th className="text-left p-4 font-semibold text-gray-600">App Provisioning Checklist</th>
                    <th className="text-right p-4 font-semibold text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {employees.map((emp) => (
                    <tr key={emp.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="p-4">
                        <div className="font-medium text-gray-900">{emp.name}</div>
                        <div className="text-sm text-gray-500">{emp.email}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${emp.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {emp.status === 'active' ? 'Active' : 'Offboarded'}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col space-y-1">
                          <AppBadge app="slack" access={emp.access} role={emp.role} />
                          <AppBadge app="github" access={emp.access} role={emp.role} />
                          <AppBadge app="google" access={emp.access} role={emp.role} />
                        </div>
                      </td>
                      <td className="p-4 text-right">
                        {emp.status === 'active' && (
                          <button onClick={() => handleOffboard(emp.id)} className="bg-red-50 hover:bg-red-100 text-red-600 font-medium py-2 px-4 rounded-lg text-sm">
                            Offboard
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : view === 'audit' ? (
            /* SOC2 Security & Compliance View */
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                <h2 className="text-xl font-bold mb-4 flex items-center gap-2">🛡️ SOC2 Anomaly Detection</h2>
                <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-red-800">Critical Access Violations (Greater than 48 Hours)</h3>
                    <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full">{securityFlags.length} ACTIVE FLAGS</span>
                  </div>
                  {securityFlags.length === 0 ? (
                    <p className="text-sm text-red-700">✅ No anomalies detected. All offboarded employees have been fully revoked.</p>
                  ) : (
                    <div className="space-y-2">
                      {securityFlags.map((flag: any, i) => (
                        <div key={i} className="bg-white p-3 rounded-lg border border-red-200 flex justify-between items-center">
                          <div>
                            <span className="font-medium text-gray-900">{flag.employee_name}</span>
                            <span className="text-gray-500 text-sm ml-2">({flag.email})</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-sm text-gray-600">Still active in: <span className="font-bold text-red-600 capitalize">{flag.active_apps.join(', ')}</span></span>
                            <button className="bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-lg">Force Revoke</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b">
                  <h2 className="text-xl font-bold">Immutable Audit Trail</h2>
                  <p className="text-sm text-gray-500">Every provisioning action is logged permanently for SOC2 auditors.</p>
                </div>
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left p-4 font-semibold text-gray-600 text-sm">Timestamp (UTC)</th>
                      <th className="text-left p-4 font-semibold text-gray-600 text-sm">Action</th>
                      <th className="text-left p-4 font-semibold text-gray-600 text-sm">App</th>
                      <th className="text-left p-4 font-semibold text-gray-600 text-sm">Status</th>
                      <th className="text-left p-4 font-semibold text-gray-600 text-sm">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log: any) => (
                      <tr key={log.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="p-4 text-sm text-gray-500 font-mono">{new Date(log.timestamp).toLocaleString()}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 text-xs rounded-full font-medium ${log.action === 'PROVISION' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'}`}>{log.action}</span>
                        </td>
                        <td className="p-4 text-gray-700 capitalize">{log.app_name}</td>
                        <td className="p-4">
                          <span className={`px-2 py-1 text-xs rounded-full ${log.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{log.status}</span>
                        </td>
                        <td className="p-4 text-sm text-gray-500">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}

export default App;