import { useState } from "react";
import api from "../services/api";
import {generateKeyPair,exportKey} from "../crypto/keys";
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
            const keyPair = await generateKeyPair();
            const publicKeyStr = await exportKey(keyPair.publicKey);
            const privateKeyStr = await exportKey(keyPair.privateKey);
            localStorage.setItem(`privateKey_${username}`, privateKeyStr);
            await api.post("/users/public-key", {
                username,
                public_key: publicKeyStr,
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