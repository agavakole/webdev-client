"use client";

import { useEffect, useState, type FormEvent } from "react";
import { emptyUser, type User } from "../../(kambaz)/account/AccountContext";
import * as client from "../../(kambaz)/account/client";

export default function Users() {
  const [users, setUsers] = useState<User[]>([]);
  const [user, setUser] = useState<User>({ ...emptyUser, role: "STUDENT" });
  const [lastName, setLastName] = useState("");
  const [error, setError] = useState("");

  const loadUsers = async (role = "", name = "") => {
    try {
      const results = await client.findUsers({ role, name });
      setUsers(results);
    } catch {
      setError("Sign in as an administrator to use the Lab 6 user exercises.");
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const createUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    try {
      const created = await client.createUser(user);
      setUsers([...users, created]);
      setUser({ ...emptyUser, role: "STUDENT" });
    } catch {
      setError("Unable to create the user. Check that the username is not already used.");
    }
  };

  const showStudents = async () => {
    await loadUsers("STUDENT");
  };

  const searchLastName = async () => {
    await loadUsers("", lastName);
  };

  const updateName = async (item: User) => {
    const updated = await client.updateUser({
      ...item,
      firstName: "Updated",
      lastName: "Student",
    });
    setUsers(users.map((person) => person._id === updated._id ? updated : person));
  };

  const deleteUser = async (userId: string) => {
    try {
      await client.deleteUser(userId);
      setUsers(users.filter((person) => person._id !== userId));
    } catch {
      setError("Unable to delete this user.");
    }
  };

  return (
    <div id="wd-lab6-users">
      <h2 className="mb-4 text-2xl font-semibold">Lab 6 - Users</h2>

      <form onSubmit={createUser} className="mb-5 flex max-w-xl flex-col gap-2">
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
          required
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
        <button type="submit" className="w-fit rounded bg-blue-600 px-4 py-2 text-white">
          Create User
        </button>
      </form>

      <div className="mb-4 flex flex-wrap gap-2">
        <button type="button" onClick={showStudents} className="rounded border px-3 py-2">
          Filter STUDENT
        </button>
        <input
          className="rounded border border-neutral-300 px-3 py-2"
          placeholder="Search last name"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
        />
        <button type="button" onClick={searchLastName} className="rounded border px-3 py-2">
          Search
        </button>
        <button type="button" onClick={() => loadUsers()} className="rounded border px-3 py-2">
          Show All
        </button>
      </div>

      {error && <p className="mb-3 rounded bg-red-100 px-3 py-2 text-red-800">{error}</p>}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b">
              <th className="p-2">Name</th>
              <th className="p-2">Username</th>
              <th className="p-2">Role</th>
              <th className="p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((item) => (
              <tr key={item._id} className="odd:bg-neutral-50">
                <td className="p-2">{item.firstName} {item.lastName}</td>
                <td className="p-2">{item.username}</td>
                <td className="p-2">{item.role}</td>
                <td className="p-2">
                  <div className="flex gap-3">
                    <button type="button" onClick={() => updateName(item)} className="text-blue-600">
                      Edit Name
                    </button>
                    <button type="button" onClick={() => deleteUser(item._id)} className="text-red-600">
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
