import { useState } from "react";
import api from "../services/api";

function Register() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [message, setMessage] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setMessage("");

        try {
            await api.post("/register", {
                username,
                password,
            });

            setMessage("Registration successful! You can now log in.");
        } catch (err: any) {
            setMessage(err.response?.data?.detail || "Registration failed");
        }
    };

    return (
        <div>
            <h2>Register</h2>

            <form onSubmit={handleSubmit}>
                <div>
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />
                </div>

                <div>
                    <input
                        type="password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                </div>

                {message && <p>{message}</p>}

                <button type="submit">Register</button>
            </form>
        </div>
    );
}

export default Register;