import { useEffect, useRef, useState } from "react";

interface Message {
    sender: string;
    content: string;
}

function Chat() {
    const username = localStorage.getItem("username") || "";

    const [recipient, setRecipient] = useState("");
    const [content, setContent] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);

    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
    if (!username) return;

    if (socketRef.current) return; // prevent duplicate connections in StrictMode

    const socket = new WebSocket(`ws://127.0.0.1:8000/ws/${username}`);

    socketRef.current = socket;

    socket.onmessage = (event) => {
        const data = JSON.parse(event.data);

        setMessages((prev) => [...prev, data]);
    };

    socket.onopen = () => console.log("Connected as", username);

    return () => {
        socket.close();
        socketRef.current = null;
    };
}, [username]);

    const sendMessage = () => {
        if (!recipient || !content || !socketRef.current) return;

        socketRef.current.send(
            JSON.stringify({
                recipient,
                content,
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