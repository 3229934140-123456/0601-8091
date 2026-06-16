import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import Login from "@/pages/Login";
import Users from "@/pages/Users";
import Dashboard from "@/pages/Dashboard";
import CertificateList from "@/pages/certificates/List";
import CertificateDetail from "@/pages/certificates/Detail";
import CertificateApply from "@/pages/certificates/Apply";
import WorkOrderList from "@/pages/workorders/List";
import WorkOrderDetail from "@/pages/workorders/Detail";
import RenewalList from "@/pages/renewal/List";
import RenewalDetail from "@/pages/renewal/Detail";
import ReportsIndex from "@/pages/reports/Index";
import ReportsLogs from "@/pages/reports/Logs";
import ScanConfig from "@/pages/settings/ScanConfig";
import NotificationConfig from "@/pages/settings/NotificationConfig";
import ServerList from "@/pages/settings/ServerList";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<Users />} />
          <Route path="/certificates" element={<CertificateList />} />
          <Route path="/certificates/:id" element={<CertificateDetail />} />
          <Route path="/certificates/apply" element={<CertificateApply />} />
          <Route path="/workorders" element={<WorkOrderList />} />
          <Route path="/workorders/:id" element={<WorkOrderDetail />} />
          <Route path="/renewal" element={<RenewalList />} />
          <Route path="/renewal/:id" element={<RenewalDetail />} />
          <Route path="/reports" element={<ReportsIndex />} />
          <Route path="/reports/logs" element={<ReportsLogs />} />
          <Route path="/logs" element={<ReportsLogs />} />
          <Route path="/settings/scan" element={<ScanConfig />} />
          <Route path="/settings/notification" element={<NotificationConfig />} />
          <Route path="/settings/servers" element={<ServerList />} />
        </Route>
      </Routes>
    </Router>
  );
}
