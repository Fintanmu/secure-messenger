import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { importPublicKey, importPrivateKey, encryptMessage, decryptMessage } from "../crypto/keys";

interface Message {
    sender: string;
    content: string;
}

function Chat() {
    const username = localStorage.getItem("username") || "";

    const [recipient, setRecipient] = useState("");
    const [content, setContent] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const privateKeyRef = useRef<CryptoKey | null>(null);
    const socketRef = useRef<WebSocket | null>(null);

    // Load your own private key once, so it's ready for decrypting
    useEffect(() => {
        const stored = localStorage.getItem(`privateKey_${username}`);
        if (stored) {
            importPrivateKey(stored).then((key) => {
                privateKeyRef.current = key;
            });
        }
    }, [username]);

    // Open the WebSocket connection
    useEffect(() => {
        if (!username) return;
        if (socketRef.current) return; // prevent duplicate connections in StrictMode

        const socket = new WebSocket(`ws://127.0.0.1:8000/ws/${username}`);
        socketRef.current = socket;

        socket.onmessage = async (event) => {
            const data = JSON.parse(event.data);
            if (!privateKeyRef.current) return;
            try {
                const decrypted = await decryptMessage(privateKeyRef.current, data.content);
                setMessages((prev) => [...prev, { sender: data.sender, content: decrypted }]);
            } catch (err) {
                console.error("Failed to decrypt message:", err);
            }
        };

        socket.onopen = () => console.log("Connected as", username);

        return () => {
            socket.close();
            socketRef.current = null;
        };
    }, [username]);

    // Load past message history
    useEffect(() => {
        if (!username) return;

        const loadHistory = async () => {
            const stored = localStorage.getItem(`privateKey_${username}`);
            if (!stored) return;

            const privateKey = await importPrivateKey(stored);
            const response = await api.get(`/messages/${username}`);
            const decryptedHistory: Message[] = [];

            for (const msg of response.data) {
                if (msg.receiver !== username) continue; // can only decrypt messages sent TO us
                try {
                    const decrypted = await decryptMessage(privateKey, msg.content);
                    decryptedHistory.push({ sender: msg.sender, content: decrypted });
                } catch (err) {
                    console.error("Could not decrypt stored message", err);
                }
            }

            setMessages(decryptedHistory);
        };

        loadHistory();
    }, [username]);

    const sendMessage = async () => {
        if (!recipient || !content || !socketRef.current) return;

        try {
            const response = await api.get(`/users/${recipient}/public-key`);
            const recipientPublicKey = await importPublicKey(response.data.public_key);
            const encryptedContent = await encryptMessage(recipientPublicKey, content);

            socketRef.current.send(
                JSON.stringify({
                    recipient,
                    content: encryptedContent,
                })
            );

            setMessages((prev) => [
                ...prev,
                {
                    sender: username,
                    content,
                },
            ]);

            setContent("");
        } catch (err) {
            console.error("Failed to send encrypted message", err);
            alert("Could not send message — recipient may not have registered a public key yet.");
        }
    };

    return (
        <div>
            <h2>Chat as {username}</h2>

            <div>
                <input
                    type="text"
                    placeholder="Send to (username)"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                />
            </div>

            <div
                style={{
                    border: "1px solid #ccc",
                    height: "300px",
                    overflowY: "auto",
                    margin: "10px 0",
                    padding: "8px",
                }}
            >
                {messages.map((msg, i) => (
                    <div key={i}>
                        <strong>{msg.sender}:</strong> {msg.content}
                    </div>
                ))}
            </div>

            <input
                type="text"
                placeholder="Type a message"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            />

            <button onClick={sendMessage}>Send</button>
        </div>
    );
}

export default Chat;