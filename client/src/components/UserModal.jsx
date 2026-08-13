import { useEffect, useState } from "react";
import api from "../api";

function UserModal({ close, user, refresh }) {
  const [username, setUsername] = useState("");

  const [password, setPassword] = useState("");

  const [role, setRole] = useState("");

  const [roles, setRoles] = useState([]);

  const [showRoleForm, setShowRoleForm] = useState(false);

  const [roleName, setRoleName] = useState("");

  const [roleDescription, setRoleDescription] = useState("");

  const [permissions, setPermissions] = useState([]);

  const [selectedPermissions, setSelectedPermissions] = useState([]);

  useEffect(() => {
    loadRoles();

    loadPermissions();

    if (user) {
      setUsername(user.username);

      setRole(user.role._id);
    }
  }, [user]);

  async function loadRoles() {
    const res = await api.get("/roles");

    setRoles(res.data);
  }

  async function loadPermissions() {
    const res = await api.get("/permissions");

    setPermissions(res.data);
  }

  function togglePermission(id) {
    if (selectedPermissions.includes(id)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== id));
    } else {
      setSelectedPermissions([...selectedPermissions, id]);
    }
  }

  async function createRole() {
    const res = await api.post("/roles", {
      name: roleName,

      description: roleDescription,

      permissions: selectedPermissions,
    });

    setRoles([...roles, res.data]);

    setRole(res.data._id);

    setRoleName("");

    setRoleDescription("");

    setSelectedPermissions([]);

    setShowRoleForm(false);
  }

  async function submit(e) {
    e.preventDefault();

    if (user) {
      await api.put(`/users/${user._id}`, {
        username,

        password,

        role,
      });
    } else {
      await api.post("/users", {
        username,

        password,

        role,
      });
    }

    refresh();

    close();
  }

  return (
    <div
      className="
fixed inset-0 bg-black/40 
flex items-center justify-center
"
    >
      <div
        className="
bg-white 
w-[450px]
max-h-[90vh]
overflow-y-auto
rounded-lg
p-6
shadow-lg
"
      >
        <h2 className="text-xl font-bold mb-5">
          {user ? "Edit User" : "Add User"}
        </h2>

        <form onSubmit={submit} className="space-y-4">
          <input
            className="input"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />

          <input
            className="input"
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="flex gap-2">
            <select
              className="input flex-1"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="">Select Role</option>

              {roles.map((r) => (
                <option key={r._id} value={r._id}>
                  {r.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="bg-green-600 text-white px-3 rounded"
              onClick={() => setShowRoleForm(true)}
            >
              + Role
            </button>
          </div>

          {showRoleForm && (
            <div className="border p-3 rounded space-y-3">
              <h3 className="font-bold">Add Role</h3>

              <input
                className="input"
                placeholder="Role name"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
              />

              <textarea
                className="input"
                placeholder="Description"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
              />

              <h4 className="font-semibold">Permissions</h4>

              {permissions.map((p) => (
                <label key={p._id} className="block">
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(p._id)}
                    onChange={() => togglePermission(p._id)}
                  />{" "}
                  {p.name} ({p.key})
                </label>
              ))}

              <button
                type="button"
                className="bg-blue-600 text-white px-3 py-1 rounded"
                onClick={createRole}
              >
                Create Role
              </button>
            </div>
          )}

          <div className="flex gap-3">
            <button className="bg-blue-600 text-white px-4 py-2 rounded">
              Save
            </button>

            <button
              type="button"
              className="bg-gray-400 text-white px-4 py-2 rounded"
              onClick={close}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserModal;
