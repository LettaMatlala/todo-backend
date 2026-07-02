const express = require("express");
const { v4: uuidv4 } = require("uuid");
const yup = require("yup");
const db = require("../db/database");

const router = express.Router();

// Shared shape for creating (POST) and updating (PUT) a todo.
const todoSchema = yup.object({
  title: yup.string().trim().required("Title is required"),
  description: yup.string().trim().nullable().notRequired(),
  dueDate: yup.string().trim().nullable().notRequired(),
  priority: yup
    .string()
    .oneOf(["high", "medium", "low"], "Priority must be high, medium, or low")
    .default("medium"),
});

// Used by PATCH to flip the completed flag.
const toggleSchema = yup.object({
  completed: yup.boolean().required("completed is required"),
});

function serializeTodo(row) {
  return {
    ...row,
    completed: Boolean(row.completed),
  };
}

// GET /api/todos
router.get("/", (req, res) => {
  const rows = db
    .prepare("SELECT * FROM todos ORDER BY createdAt DESC")
    .all();
  res.json(rows.map(serializeTodo));
});

// GET /api/todos/:id
router.get("/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM todos WHERE id = ?").get(req.params.id);
  if (!row) {
    return res.status(404).json({ message: "Todo not found" });
  }
  res.json(serializeTodo(row));
});

// POST /api/todos
router.post("/", async (req, res) => {
  try {
    const data = await todoSchema.validate(req.body, { abortEarly: false });
    const todo = {
      id: uuidv4(),
      title: data.title,
      description: data.description || null,
      completed: 0,
      createdAt: new Date().toISOString(),
      dueDate: data.dueDate || null,
      priority: data.priority || "medium",
    };
    db.prepare(
      `INSERT INTO todos (id, title, description, completed, createdAt, dueDate, priority)
       VALUES (@id, @title, @description, @completed, @createdAt, @dueDate, @priority)`
    ).run(todo);
    res.status(201).json(serializeTodo(todo));
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: "Validation failed", errors: err.errors });
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

// PUT /api/todos/:id
router.put("/:id", async (req, res) => {
  const existing = db.prepare("SELECT * FROM todos WHERE id = ?").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: "Todo not found" });
  }
  try {
    const data = await todoSchema.validate(req.body, { abortEarly: false });
    const updated = {
      ...existing,
      title: data.title,
      description: data.description || null,
      dueDate: data.dueDate || null,
      priority: data.priority || existing.priority || "medium",
    };
    db.prepare(
      `UPDATE todos SET title = @title, description = @description, dueDate = @dueDate, priority = @priority WHERE id = @id`
    ).run(updated);
    res.json(serializeTodo(updated));
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: "Validation failed", errors: err.errors });
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

// PATCH /api/todos/:id
router.patch("/:id", async (req, res) => {
  const existing = db.prepare("SELECT * FROM todos WHERE id = ?").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: "Todo not found" });
  }
  try {
    const data = await toggleSchema.validate(req.body, { abortEarly: false });
    const updated = { ...existing, completed: data.completed ? 1 : 0 };
    db.prepare("UPDATE todos SET completed = @completed WHERE id = @id").run(updated);
    res.json(serializeTodo(updated));
  } catch (err) {
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: "Validation failed", errors: err.errors });
    }
    res.status(500).json({ message: "Internal server error" });
  }
});

// DELETE /api/todos/:id
router.delete("/:id", (req, res) => {
  const existing = db.prepare("SELECT * FROM todos WHERE id = ?").get(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: "Todo not found" });
  }
  db.prepare("DELETE FROM todos WHERE id = ?").run(req.params.id);
  res.json({ message: "Todo deleted successfully" });
});

module.exports = router;
