import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Layout from "./components/Layout";
import Courses from "./pages/Courses";
import Dashboard from "./pages/Dashboard";
import Predictions from "./pages/Predictions";
import Upload from "./pages/Upload";
import Analytics from "./pages/Analytics";
import Questions from "./pages/Questions";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: "#061E29",
            color: "#fff",
            borderRadius: "12px",
            padding: "16px",
          },
          success: {
            iconTheme: {
              primary: "#5F9598",
              secondary: "#fff",
            },
          },
          error: {
            iconTheme: {
              primary: "#ef4444",
              secondary: "#fff",
            },
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route
            path="courses"
            element={
              <ProtectedRoute allowedRoles={["admin", "lecturer"]}>
                <Courses />
              </ProtectedRoute>
            }
          />
          <Route path="predictions" element={<Predictions />} />
          <Route
            path="upload"
            element={
              <ProtectedRoute allowedRoles={["admin", "lecturer"]}>
                <Upload />
              </ProtectedRoute>
            }
          />
          <Route
            path="analytics"
            element={
              <ProtectedRoute allowedRoles={["admin", "lecturer"]}>
                <Analytics />
              </ProtectedRoute>
            }
          />
          <Route path="questions" element={<Questions />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
