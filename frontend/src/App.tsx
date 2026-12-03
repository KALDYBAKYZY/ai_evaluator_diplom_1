import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { AdminUsersPage } from "./features/admin/AdminUsersPage";
import { LoginPage } from "./features/auth/LoginPage";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { RegisterPage } from "./features/auth/RegisterPage";
import { CourseDetailPage } from "./features/courses/CourseDetailPage";
import { CoursesPage } from "./features/courses/CoursesPage";
import { StartupDetailPage } from "./features/startups/StartupDetailPage";
import { StartupFormPage } from "./features/startups/StartupFormPage";
import { StartupsPage } from "./features/startups/StartupsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { NotFoundPage } from "./pages/NotFoundPage";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:id" element={<CourseDetailPage />} />
          <Route path="startups" element={<StartupsPage />} />
          <Route path="startups/:id" element={<StartupDetailPage />} />
          <Route element={<ProtectedRoute roles={["student", "admin"]} />}>
            <Route path="startups/new" element={<StartupFormPage />} />
          </Route>
          <Route path="startups/:id/edit" element={<StartupFormPage />} />
          <Route element={<ProtectedRoute roles={["admin"]} />}>
            <Route path="admin/users" element={<AdminUsersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
