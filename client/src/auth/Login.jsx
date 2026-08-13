import { useState } from "react";
import api from "../api";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  async function submit(e) {
    e.preventDefault();

    const res = await api.post("/auth/login", {
      username,
      password,
    });

    localStorage.setItem("token", res.data.token);

    localStorage.setItem("user", JSON.stringify(res.data.user));

    window.location = "/dashboard";
  }

  return (
    <form onSubmit={submit}>
      <input
        placeholder="username"
        onChange={(e) => setUsername(e.target.value)}
      />

      <input
        type="password"
        placeholder="password"
        onChange={(e) => setPassword(e.target.value)}
      />

      <button>Login</button>
    </form>
  );
}

export default Login;
