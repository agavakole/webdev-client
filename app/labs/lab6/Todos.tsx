"use client";

import { useEffect, useState, type FormEvent } from "react";
import axios from "axios";

type Todo = {
  _id: string;
  title: string;
  completed: boolean;
};

const HTTP_SERVER = process.env.NEXT_PUBLIC_HTTP_SERVER;
const TODOS_API = `${HTTP_SERVER}/lab6/todos`;
const axiosWithCredentials = axios.create({ withCredentials: true });

export default function Todos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [title, setTitle] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const [error, setError] = useState("");

  const loadTodos = async (completedOnly = false) => {
    setError("");
    try {
      const url = completedOnly ? `${TODOS_API}/completed` : TODOS_API;
      const response = await axiosWithCredentials.get(url);
      setTodos(response.data);
      setShowCompleted(completedOnly);
    } catch {
      setError("Unable to load todos.");
    }
  };

  useEffect(() => {
    loadTodos();
  }, []);

  const createTodo = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    try {
      await axiosWithCredentials.post(TODOS_API, { title, completed: false });
      setTitle("");
      await loadTodos(showCompleted);
    } catch {
      setError("Unable to create todo.");
    }
  };

  const toggleCompleted = async (todo: Todo) => {
    try {
      await axiosWithCredentials.put(`${TODOS_API}/${todo._id}`, {
        completed: !todo.completed,
      });
      await loadTodos(showCompleted);
    } catch {
      setError("Unable to update todo.");
    }
  };

  const deleteTodo = async (todoId: string) => {
    try {
      await axiosWithCredentials.delete(`${TODOS_API}/${todoId}`);
      await loadTodos(showCompleted);
    } catch {
      setError("Unable to delete todo.");
    }
  };

  return (
    <section id="wd-lab6-todos" className="mb-8">
      <h2 className="mb-3 text-2xl font-semibold">Lab 6 - Todos (Mongoose CRUD)</h2>

      <form onSubmit={createTodo} className="mb-4 flex max-w-xl gap-2">
        <input
          className="min-w-0 flex-1 rounded border border-neutral-300 px-3 py-2"
          placeholder="New todo"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
        <button type="submit" className="rounded bg-blue-600 px-4 py-2 text-white">
          Create
        </button>
      </form>

      <div className="mb-4 flex gap-2">
        <button
          type="button"
          onClick={() => loadTodos(false)}
          className="rounded border px-3 py-2"
        >
          Find All
        </button>
        <button
          type="button"
          onClick={() => loadTodos(true)}
          className="rounded border px-3 py-2"
        >
          Find Completed
        </button>
      </div>

      {error && <p className="mb-3 text-red-600">{error}</p>}

      <ul className="space-y-2">
        {todos.map((todo) => (
          <li key={todo._id} className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={todo.completed}
              onChange={() => toggleCompleted(todo)}
              aria-label={`Mark ${todo.title} completed`}
            />
            <span className={todo.completed ? "line-through" : ""}>
              {todo.title}
            </span>
            <button
              type="button"
              onClick={() => deleteTodo(todo._id)}
              className="text-red-600"
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
