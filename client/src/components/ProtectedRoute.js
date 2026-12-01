import React from "react";
import { Navigate } from "react-router-dom";
import Cookies from "js-cookie";
import { jwtDecode } from "jwt-decode";
import "./ProtectedRoute.css";

const ProtectedRoute = ({ children, allowedRoles }) => {
    const token = Cookies.get(allowedRoles);

    if (!token) {
        return <Navigate to={`/login?role=${allowedRoles}`} />;
    }

    try {
        const decoded = jwtDecode(token);
        if (allowedRoles !== decoded.role) {
            return <Navigate to={`/login?role=${allowedRoles}`} />;
        }

        const handleLogout = () => {
            Cookies.remove(allowedRoles);
            window.location.href = "/login";
        };

        return (
            <div className="protected-container">
                <header className="protected-header">
                    <span className="user-role">Role: {decoded.role}</span>
                    <button onClick={handleLogout} className="logout-button">
                        Logout
                    </button>
                </header>

                <div className="protected-content">{children}</div>
            </div>
        );
    } catch (err) {
        console.error("Invalid token:", err);
        return <Navigate to={`/login?role=${allowedRoles}`} />;
    }
};

export default ProtectedRoute;
