import React, { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import "./Login.css";

const Login = () => {
    const [searchParams] = useSearchParams();
    const roleFromUrl = searchParams.get("role") || "";
    const [role, setRole] = useState(roleFromUrl);
    const [secretKey, setSecretKey] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        setRole(roleFromUrl);
    }, [roleFromUrl]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");

        try {
            const response = await fetch("/auth", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role, secretKey }),
            });

            if (response.status === 401) {
                setError("Invalid credentials");
                return;
            }
            if (response.status === 404) {
                setError("Cannot reach authentication server");
                return;
            }

            const redirectPath = {
                Receptionist: "/front-desk",
                Safety_Official: "/race-control",
                Lap_line_Observer: "/lap-line-tracker",
            };

            navigate(redirectPath[role] || "/");
        } catch (err) {
            setError("Unexpected error. Please try again.");
        }
    };

    return (
        <div className="login-container">
            <form onSubmit={handleLogin} className="login-form">
                <div className="input-group">
                    <label>Role:</label>
                    <select value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value=""></option>
                        <option value="Receptionist">Receptionist</option>
                        <option value="Safety_Official">Safety Official</option>
                        <option value="Lap_line_Observer">Lap-line Observer</option>
                    </select>
                </div>
                <div className="input-group">
                    <label>Secret Key:</label>
                    <input
                        type="password"
                        value={secretKey}
                        onChange={(e) => setSecretKey(e.target.value)}
                        required
                    />
                </div>
                {error && <p className="error-message">{error}</p>}
                <button type="submit" className="login-button">Login</button>
            </form>
        </div>
    );
};

export default Login;
