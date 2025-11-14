import React, { useState, useEffect } from "react";
import { Routes, Route, useNavigate, Navigate } from "react-router-dom";
import Header from "./components/Header";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import Profile from "./pages/Profile";
import Branch from "./components/Branch";
import AddStaff from "./components/AddStaff";
import Staffs from "./components/Staffs";
import BranchDetail from "./components/BranchDetail";
import InsuranceList from "./components/InsuranceList";
import VehicleList from "./components/VehicleList";
import AddVehicle from "./components/AddVehicle";
import InspectionList from "./components/Inspection";
import MaintenanceList from "./components/MaintenanceList"; 
import Dashboard from "./components/Dashboard";
import ForgotPassword from "./components/ForgotPassword";
import Tasks from "./components/Tasks";

function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("User parse error:", e);
        localStorage.removeItem("user");
      }
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user");
    localStorage.removeItem("userType");
    setUser(null);
    navigate("/login");
  };

  return (
    <div>
      <Header user={user} handleLogout={handleLogout} />

      <Routes>
        {/* Giriş / Kayıt */}
        <Route path="/login" element={<Login setUser={setUser} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Koruma mantığı: login olmayan kullanıcılar */}
        <Route path="/home" element={user ? <Home user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/dashboard" element={user ? <Dashboard user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/profile" element={user ? <Profile /> : <Navigate to="/login" replace />} />
        <Route path="/tasks" element={user ? <Tasks user={user} /> : <Navigate to="/login" replace />} />

        {/* Şube / Personel */}
        <Route path="/add-branch" element={user ? <Branch /> : <Navigate to="/login" replace />} />
        <Route path="/add-staff" element={user ? <AddStaff /> : <Navigate to="/login" replace />} />
        <Route path="/staffs" element={user ? <Staffs /> : <Navigate to="/login" replace />} />
        <Route path="/subeler/:id" element={user ? <BranchDetail /> : <Navigate to="/login" replace />} />

        {/* Araçlar */}
        <Route path="/vehicles" element={user ? <VehicleList user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/my-vehicles" element={user ? <VehicleList user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/add-vehicle" element={user ? <AddVehicle user={user} /> : <Navigate to="/login" replace />} />

        {/* Sigortalar */}
        <Route path="/insurances" element={user ? <InsuranceList user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/insurance" element={user ? <InsuranceList user={user} /> : <Navigate to="/login" replace />} />

        {/* Muayeneler */}
        <Route path="/inspections" element={user ? <InspectionList user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/my-inspections" element={user ? <InspectionList user={user} /> : <Navigate to="/login" replace />} />

        {/* Bakımlar */}
        <Route path="/maintenances" element={user ? <MaintenanceList user={user} /> : <Navigate to="/login" replace />} />
        <Route path="/my-maintenances" element={user ? <MaintenanceList user={user} /> : <Navigate to="/login" replace />} />

        {/* Root rotası */}
        <Route path="/" element={user ? <Navigate to="/home" replace /> : <Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

export default App;
