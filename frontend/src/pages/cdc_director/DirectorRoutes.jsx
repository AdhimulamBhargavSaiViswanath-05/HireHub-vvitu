import { Routes, Route } from "react-router-dom";

import DashboardHome from "./DashboardHome";
import Statistics from "./Statistics";
import ManageStudents from "./ManageStudents";
import ManageStaff from "./ManageStaff";
import PendingApprovals from "./PendingApprovals";
import MeetingApprovals from "./MeetingApprovals";
import NotFound from "./NotFound";
import AlumniTalksPublic from "../alumni/AlumniTalksPublic";
import Reports from "../Reports";

export default function DirectorRoutes() {
  return (
    <Routes>
      <Route path="dashboard" element={<DashboardHome />} />
      <Route path="manage-students" element={<ManageStudents />} />
      <Route path="manage-staff" element={<ManageStaff />} />
      <Route path="statistics" element={<Statistics />} />
      <Route path="pending-approvals" element={<PendingApprovals />} />
      <Route path="meeting-approvals" element={<MeetingApprovals />} />
      <Route path="alumni-talks" element={<AlumniTalksPublic />} />
      <Route path="reports" element={<Reports />} />

      {/* fallback */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
