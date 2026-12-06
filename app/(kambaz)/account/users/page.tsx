"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { emptyUser, useAccountContext, type User } from "../AccountContext";
import * as client from "../client";

export default function Users() {
  const { currentUser } = useAccountContext();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [user, setUser] = useState<User>({ ...emptyUser });
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const loadUsers = async () => {
    try {
      const results = await client.findUsers({ role, name });
      setUsers(results);
    } catch {
      setError("Unable to load users. Sign in as an administrator.");
    }
  };

  useEffect(() => {
    if (!currentUser) {
      router.push("/account/signin");
      return;
    }

    if (currentUser.role !== "ADMIN") {
      router.push("/account/profile");
      return;
    }

    loadUsers();
  }, [currentUser, router, role, name]);

  const saveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      if (user._id) {
        const updates = { ...user };
        const updateData = updates.password ? updates : {
          _id: updates._id,
          username: updates.username,
          firstName: updates.firstName,
          lastName: updates.lastName,
          email: updates.email,
          role: updates.role,
          loginId: updates.loginId,
          section: updates.section,
          lastActivity: updates.lastActivity,
          totalActivity: updates.totalActivity,
        };
        const updated = await client.updateUser(updateData);
        setUsers(users.map((item) => item._id === updated._id ? updated : item));
      } else {
        const created = await client.createUser(user);
        setUsers([...users, created]);
      }

      setUser({ ...emptyUser });
    } catch {
      setError("Unable to save this user. Check the username and try again.");
    }
  };

  const removeUser = async (userId: string) => {
    try {
      await client.deleteUser(userId);
      setUsers(users.filter((item) => item._id !== userId));
    } catch {
      setError("Unable to delete this user.");
    }
  };

  if (!currentUser || currentUser.role !== "ADMIN") {
    return null;
  }

  return (
    <div id="wd-admin-users">
      <h2 className="mb-4 text-2xl font-semibold">Manage Users</h2>

      <form onSubmit={saveUser} className="mb-6 flex max-w-xl flex-col gap-3">
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="Username"
          value={user.username}
          onChange={(event) => setUser({ ...user, username: event.target.value })}
          required
        />
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="Password"
          type="password"
          value={user.password}
          onChange={(event) => setUser({ ...user, password: event.target.value })}
          required={!user._id}
        />
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="First name"
          value={user.firstName}
          onChange={(event) => setUser({ ...user, firstName: event.target.value })}
        />
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="Last name"
          value={user.lastName}
          onChange={(event) => setUser({ ...user, lastName: event.target.value })}
        />
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          type="email"
          placeholder="Email"
          value={user.email}
          onChange={(event) => setUser({ ...user, email: event.target.value })}
        />
        <select
          className="rounded border border-neutral-300 px-3 py-2"
          value={user.role}
          onChange={(event) => setUser({ ...user, role: event.target.value as User["role"] })}
        >
          <option value="STUDENT">STUDENT</option>
          <option value="TA">TA</option>
          <option value="FACULTY">FACULTY</option>
          <option value="ADMIN">ADMIN</option>
        </select>
        <div className="flex gap-2">
          <button type="submit" className="w-fit rounded bg-blue-600 px-4 py-2 text-white">
            {user._id ? "Update User" : "Add User"}
          </button>
          {user._id && (
            <button
              type="button"
              onClick={() => setUser({ ...emptyUser })}
              className="rounded border border-neutral-300 px-4 py-2"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="mb-4 flex flex-wrap gap-2">
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="Search first or last name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <select
          className="rounded border border-neutral-300 px-3 py-2"
          value={role}
          onChange={(event) => setRole(event.target.value)}
        >
          <option value="">All roles</option>
          <option value="STUDENT">STUDENT</option>
          <option value="TA">TA</option>
          <option value="FACULTY">FACULTY</option>
          <option value="ADMIN">ADMIN</option>
        </select>
      </div>

      {error && <p className="mb-3 rounded bg-red-100 px-3 py-2 text-red-800">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-300">
              <th className="p-2">Name</th>
              <th className="p-2">Username</th>
              <th className="p-2">Email</th>
              <th className="p-2">Role</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => (
              <tr key={item._id} className="odd:bg-neutral-50">
                <td className="p-2">{item.firstName} {item.lastName}</td>
                <td className="p-2">{item.username}</td>
                <td className="p-2">{item.email}</td>
                <td className="p-2">{item.role}</td>
                <td className="p-2">
                  <div className="flex gap-3">
                    <button type="button" className="text-blue-600" onClick={() => setUser({ ...emptyUser, ...item, password: "" })}>
                      Edit
                    </button>
                    <button type="button" className="text-red-600" onClick={() => removeUser(item._id)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
