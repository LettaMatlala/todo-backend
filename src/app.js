const express = require("express");
const cors = require("cors");
const todosRouter = require("./routes/todos");

const app = express();
const PORT = 5000;

app.use(
  cors({
    origin: /^http:\/\/localhost(:\d+)?$/,
  })
);
app.use(express.json());

app.use("/api/todos", todosRouter);

app.get("/", (req, res) => {
  res.json({ message: "Todo API is running" });
});

app.listen(PORT, () => {
  console.log(`Todo API listening on http://localhost:${PORT}`);
});
