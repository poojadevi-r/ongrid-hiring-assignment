
import React, { useCallback, useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

const API = "/api";

function App() {
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [deletedExpenses, setDeletedExpenses] = useState([]);

  const [page, setPage] = useState(1);
  const [perPage] = useState(10);
  const [total, setTotal] = useState(0);

  const [monthlyByCat, setMonthlyByCat] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [chartError, setChartError] = useState(null);

  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth() + 1);

  const [form, setForm] = useState({
    category_id: "",
    amount: "",
    description: "",
    expense_date: "",
  });

  // Edit expense state
  const [editingId, setEditingId] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editForm, setEditForm] = useState({
    category_id: "",
    amount: "",
    description: "",
    expense_date: "",
  });

  const [catName, setCatName] = useState("");
  const [msg, setMsg] = useState("");
  const [deletedError, setDeletedError] = useState("");

  // --------------------------------
  // LOAD CATEGORIES
  // --------------------------------

  const loadCategories = useCallback(async () => {
    try {
      const r = await fetch(`${API}/categories`);
      if (!r.ok) throw new Error("Failed to load categories");

      const data = await r.json();
      setCategories(Array.isArray(data) ? data : []);
    } catch (e) {
      setMsg(e.message);
    }
  }, []);

  // --------------------------------
  // LOAD ACTIVE EXPENSES
  // --------------------------------

  const loadExpenses = useCallback(async () => {
    try {
      const r = await fetch(
        `${API}/expenses?page=${page}&per_page=${perPage}`
      );

      if (!r.ok) throw new Error("Failed to load expenses");

      const data = await r.json();

      setExpenses(data.items || []);
      setTotal(data.total || 0);
    } catch (e) {
      setMsg(e.message);
    }
  }, [page, perPage]);

  // --------------------------------
  // LOAD DELETED EXPENSES
  // --------------------------------

  const loadDeletedExpenses = useCallback(async () => {
    try {
      setDeletedError("");

      const r = await fetch(`${API}/expenses/deleted`);

      if (!r.ok) {
        throw new Error("Failed to load deleted expenses");
      }

      const data = await r.json();

      setDeletedExpenses(Array.isArray(data) ? data : []);
    } catch (e) {
      setDeletedError(e.message);
    }
  }, []);

  // --------------------------------
  // LOAD MONTHLY REPORT
  // --------------------------------

  const loadMonthlyReport = useCallback(async () => {
    try {
      const r = await fetch(
        `${API}/reports/monthly?year=${year}&month=${month}`
      );

      if (!r.ok) throw new Error("Failed to load monthly report");

      const data = await r.json();

      // Backend sends name and amt.
      // Recharts uses name and value.
      const chartData = (
        data.category_totals_for_chart || []
      ).map((item) => ({
        name: item.name,
        value: Number(item.amt) || 0,
      }));

      setMonthlyByCat(chartData);
    } catch (e) {
      setMsg(e.message);
    }
  }, [year, month]);

  // --------------------------------
  // LOAD MONTHLY TREND
  // --------------------------------

  const loadTrend = useCallback(async () => {
    setChartError(null);

    try {
      const r = await fetch(`${API}/reports/monthly-trend`);

      if (!r.ok) {
        throw new Error(`Failed to load monthly trend: ${r.status}`);
      }

      const data = await r.json();

      const series = (data.trend_rows || []).map((row) => ({
        month: row.period,
        total: Number(row.spend) || 0,
      }));

      setTrendData(series);
    } catch (e) {
      setChartError(String(e.message || e));
    }
  }, []);

  // --------------------------------
  // INITIAL DATA LOADING
  // --------------------------------

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  useEffect(() => {
    loadDeletedExpenses();
  }, [loadDeletedExpenses]);

  useEffect(() => {
    loadMonthlyReport();
  }, [loadMonthlyReport]);

  useEffect(() => {
    loadTrend();
  }, [loadTrend]);

  // --------------------------------
  // ADD CATEGORY
  // --------------------------------

  const addCategory = async (e) => {
    e.preventDefault();
    setMsg("");

    try {
      const r = await fetch(`${API}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: catName,
        }),
      });

      const data = await r.json();

      if (r.ok) {
        setCatName("");
        loadCategories();
      } else {
        setMsg(data.error || "Failed to add category");
      }
    } catch (e) {
      setMsg(e.message);
    }
  };

  // --------------------------------
  // ADD EXPENSE
  // --------------------------------

  const addExpense = async (e) => {
    e.preventDefault();
    setMsg("");

    const dateStr =
      form.expense_date ||
      new Date().toISOString().slice(0, 10);

    try {
      const r = await fetch(`${API}/expenses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category_id: Number(form.category_id),
          amount: form.amount,
          description: form.description,
          expense_date: dateStr,
        }),
      });

      const data = await r.json();

      if (r.ok) {
        setForm({
          category_id: "",
          amount: "",
          description: "",
          expense_date: "",
        });

        setPage(1);
        loadExpenses();
        loadMonthlyReport();
        loadTrend();
      } else {
        setMsg(data.error || "Failed to add expense");
      }
    } catch (e) {
      setMsg(e.message);
    }
  };

  // --------------------------------
  // DELETE EXPENSE
  // --------------------------------

  const removeExpense = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    try {
      const r = await fetch(`${API}/expenses/${id}`, {
        method: "DELETE",
      });

      const data = await r.json();

      if (!r.ok) {
        setMsg(data.error || "Failed to delete expense");
        return;
      }

      setMsg("Expense deleted successfully");

      loadExpenses();
      loadDeletedExpenses();
      loadMonthlyReport();
      loadTrend();
    } catch (e) {
      setMsg(e.message);
    }
  };

  // --------------------------------
  // RESTORE EXPENSE
  // --------------------------------

  const restoreExpense = async (id) => {
    const confirmed = window.confirm(
      "Do you want to restore this expense?"
    );

    if (!confirmed) return;

    try {
      const r = await fetch(
        `${API}/expenses/${id}/restore`,
        {
          method: "PUT",
        }
      );

      const data = await r.json();

      if (!r.ok) {
        setDeletedError(data.error || "Failed to restore expense");
        return;
      }

      setMsg("Expense restored successfully!");

      // Refresh all related sections
      setPage(1);
      loadExpenses();
      loadDeletedExpenses();
      loadMonthlyReport();
      loadTrend();
    } catch (e) {
      setDeletedError(e.message);
    }
  };

  // --------------------------------
  // EDIT EXPENSE
  // --------------------------------

  const startEdit = (expense) => {
    setEditingId(expense.id);
    setEditForm({
      category_id: String(expense.category_id),
      amount: String(expense.amount),
      description: expense.description || "",
      expense_date: expense.expense_date || "",
    });
    setMsg("");

    // The edit form is below the reports, so scroll directly to it
    // after React has rendered the form.
    window.setTimeout(() => {
      document
        .getElementById("edit-expense-card")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({
      category_id: "",
      amount: "",
      description: "",
      expense_date: "",
    });
  };

  const updateExpense = async (e) => {
    e.preventDefault();

    if (!editingId || isUpdating) return;

    setMsg("");
    setIsUpdating(true);

    try {
      const r = await fetch(`${API}/expenses/${editingId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          category_id: Number(editForm.category_id),
          amount: editForm.amount,
          description: editForm.description,
          expense_date: editForm.expense_date,
        }),
      });

      const data = await r.json();

      if (!r.ok) {
        setMsg(data.error || "Failed to update expense");
        return;
      }

      // Close the edit form after a successful save.
      cancelEdit();
      setMsg("Expense updated successfully!");

      // Refresh the list, report, and trend chart.
      await Promise.all([
        loadExpenses(),
        loadMonthlyReport(),
        loadTrend(),
      ]);

      // Return the user to the updated expenses table.
      window.setTimeout(() => {
        document
          .getElementById("active-expenses")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (error) {
      setMsg(error.message || "Something went wrong while updating");
    } finally {
      setIsUpdating(false);
    }
  };

  // --------------------------------
  // CALCULATIONS
  // --------------------------------

  const pageTotal = expenses.reduce(
    (sum, e) => sum + (Number(e.amount) || 0),
    0
  );

  const totalPages = Math.max(
    1,
    Math.ceil(total / perPage)
  );

  // --------------------------------
  // USER INTERFACE
  // --------------------------------

  return (
    <>
      <h1>Personal expense tracker</h1>

      {msg && (
        <div className="muted" role="status" aria-live="polite">
          {msg}
        </div>
      )}

      {/* CATEGORIES */}

      <div className="card">
        <h2>Categories</h2>

        <form onSubmit={addCategory} className="row">
          <div>
            <label>Name</label>
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Food"
              required
            />
          </div>

          <button type="submit">Add category</button>
        </form>

        <p className="muted">
          {categories.map((c) => c.name).join(", ") ||
            "No categories yet."}
        </p>
      </div>

      {/* ADD EXPENSE */}

      <div className="card">
        <h2>Add expense</h2>

        <form onSubmit={addExpense}>
          <div className="row">
            <div>
              <label>Category</label>

              <select
                value={form.category_id}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    category_id: e.target.value,
                  }))
                }
                required
              >
                <option value="">—</option>

                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Amount</label>

              <input
                type="text"
                inputMode="decimal"
                value={form.amount}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    amount: e.target.value,
                  }))
                }
                placeholder="12.50"
                required
              />
            </div>

            <div>
              <label>Date</label>

              <input
                type="date"
                value={form.expense_date}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    expense_date: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="row">
            <div style={{ flex: 1, maxWidth: "100%" }}>
              <label>Description</label>

              <input
                style={{ maxWidth: "100%" }}
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    description: e.target.value,
                  }))
                }
                placeholder="Optional"
              />
            </div>

            <button type="submit">Add expense</button>
          </div>
        </form>

      </div>

      {/* MONTHLY REPORT */}

      <div className="card">
        <h2>
          Reporting — {year}-{String(month).padStart(2, "0")}
        </h2>

        <div className="row">
          <div>
            <label>Year</label>

            <input
              type="number"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
            />
          </div>

          <div>
            <label>Month</label>

            <input
              type="number"
              min={1}
              max={12}
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            />
          </div>
        </div>

        <p className="muted">
          Sum on this page: <strong>{String(pageTotal)}</strong>
        </p>

        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyByCat}
              margin={{
                top: 8,
                right: 8,
                left: 0,
                bottom: 0,
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#38444d"
              />

              <XAxis dataKey="name" stroke="#8b98a5" />
              <YAxis stroke="#8b98a5" />

              <Tooltip
                contentStyle={{
                  background: "#1a1f26",
                  border: "1px solid #38444d",
                }}
              />

              <Bar
                dataKey="value"
                fill="#1d9bf0"
                name="Total"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* MONTHLY TREND */}

      <div className="card">
        <h2>Monthly trend (6 months)</h2>

        {chartError && (
          <div className="error">{chartError}</div>
        )}

        {!chartError && (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trendData}
                margin={{
                  top: 8,
                  right: 8,
                  left: 0,
                  bottom: 0,
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#38444d"
                />

                <XAxis dataKey="month" stroke="#8b98a5" />
                <YAxis stroke="#8b98a5" />

                <Tooltip
                  contentStyle={{
                    background: "#1a1f26",
                    border: "1px solid #38444d",
                  }}
                />

                <Bar
                  dataKey="total"
                  fill="#7856ff"
                  name="Spend"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* EDIT EXPENSE */}

      {editingId !== null && (
        <div className="card" id="edit-expense-card">
          <h2>Edit expense</h2>

          <form onSubmit={updateExpense}>
            <div className="row">
              <div>
                <label>Category</label>
                <select
                  value={editForm.category_id}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      category_id: e.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label>Amount</label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="0.01"
                  value={editForm.amount}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      amount: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label>Date</label>
                <input
                  type="date"
                  value={editForm.expense_date}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      expense_date: e.target.value,
                    }))
                  }
                  required
                />
              </div>
            </div>

            <div className="row">
              <div style={{ flex: 1, maxWidth: "100%" }}>
                <label>Description</label>
                <input
                  style={{ maxWidth: "100%" }}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Optional"
                />
              </div>
            </div>

            <div className="row">
              <button type="submit" disabled={isUpdating}>
                {isUpdating ? "Saving..." : "Update expense"}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={cancelEdit}
                disabled={isUpdating}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ACTIVE EXPENSES */}

      <div className="card" id="active-expenses">
        <h2>Expenses (paginated)</h2>

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Note</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {expenses.map((e) => (
              <tr key={e.id}>
                <td>{e.expense_date}</td>
                <td>{e.category_name}</td>
                <td>{e.amount}</td>
                <td>{e.description}</td>

                <td>
                  <div className="row">
                    <button
                      type="button"
                      className="ghost"
                      onClick={() => startEdit(e)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      className="danger"
                      onClick={() => removeExpense(e.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {expenses.length === 0 && (
              <tr>
                <td colSpan="5" className="muted">
                  No expenses found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="pager">
          <button
            type="button"
            className="ghost"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Prev
          </button>

          <span className="muted">
            Page {page} / {totalPages} (total {total})
          </span>

          <button
            type="button"
            className="ghost"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      {/* DELETED EXPENSES / RESTORE */}

      <div className="card">
        <h2>Recently deleted expenses</h2>

        <p className="muted">
          Deleted expenses are stored here. You can restore them anytime.
        </p>

        {deletedError && (
          <div className="error">{deletedError}</div>
        )}

        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Note</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {deletedExpenses.map((e) => (
              <tr key={e.id}>
                <td>{e.expense_date}</td>
                <td>{e.category_name}</td>
                <td>{e.amount}</td>
                <td>{e.description}</td>

                <td>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => restoreExpense(e.id)}
                  >
                    Restore
                  </button>
                </td>
              </tr>
            ))}

            {deletedExpenses.length === 0 && !deletedError && (
              <tr>
                <td colSpan="5" className="muted">
                  No deleted expenses.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default App;
