import { useNavigate } from "react-router-dom";

function Logout() {
  const navigate = useNavigate();

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  }

  return <button onClick={logout}>Logout</button>;
}

export default Logout;
