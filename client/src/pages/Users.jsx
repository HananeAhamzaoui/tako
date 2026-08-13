import { useEffect, useState } from "react";
import api from "../api";
import UserModal from "../components/UserModal";

function Users() {
  const [users, setUsers] = useState([]);

  const [showModal, setShowModal] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem("user"));

  const permissions = currentUser?.permissions || [];

  async function loadUsers() {
    try {
      const res = await api.get("/users");

      setUsers(res.data);
    } catch (error) {
      console.log(error.response?.data || error.message);
    }
  }

  async function deleteUser(id) {
    try {
      await api.delete(`/users/${id}`);

      loadUsers();
    } catch (error) {
      console.log(error.response?.data || error.message);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-2xl font-bold">Users</h2>

        {permissions.includes("users.create") && (
          <button
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            onClick={() => {
              setSelectedUser(null);

              setShowModal(true);
            }}
          >
            + Add User
          </button>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border border-gray-300">
          <thead className="bg-gray-100">
            <tr>
              <th className="border p-3">Username</th>

              <th className="border p-3">Role</th>

              <th className="border p-3">Permissions</th>

              <th className="border p-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {users.map((user) => (
              <tr key={user._id} className="hover:bg-gray-50">
                <td className="border p-3">{user.username}</td>

                <td className="border p-3">
                  <p className="font-semibold">{user.role?.name}</p>

                  <p className="text-sm text-gray-500">
                    {user.role?.description}
                  </p>
                </td>

                <td className="border p-3">
                  {user.role?.permissions?.map((permission) => (
                    <div key={permission._id} className="text-sm">
                      {permission.name}
                    </div>
                  ))}
                </td>

                <td className="border p-3 space-x-2">
                  {permissions.includes("users.update") && (
                    <button
                      className="bg-yellow-500 text-white px-3 py-1 rounded"
                      onClick={() => {
                        setSelectedUser(user);

                        setShowModal(true);
                      }}
                    >
                      Edit
                    </button>
                  )}

                  {permissions.includes("users.delete") && (
                    <button
                      className="bg-red-600 text-white px-3 py-1 rounded"
                      onClick={() => deleteUser(user._id)}
                    >
                      Delete
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <UserModal
          user={selectedUser}
          close={() => setShowModal(false)}
          refresh={loadUsers}
        />
      )}
    </div>
  );
}

export default Users;
