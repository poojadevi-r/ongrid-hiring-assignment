# Personal Expense Tracker

A full-stack expense management application developed as part of the **OnGrid Full Stack Developer Intern Assignment**.

This project improves the original expense tracker with expense management, validation, deletion recovery, pagination, and visual reports.

> This repository is a fork of the original [OnGrid hiring assignment](https://github.com/raj454raj/ongrid-hiring-assignment). The original assignment structure and attribution are retained. The changes and improvements described below are my implementation.

## Project Overview

The application allows users to manage expense categories and expenses, review transaction history, and understand monthly spending through reports and charts.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript, CSS |
| Backend | Python, Flask |
| Database | MySQL |
| Charts | Recharts |
| API | REST API |
| Version Control | Git, GitHub |

## Features Implemented

- **Category Management:** Add and manage expense categories.
- **Expense Management:** Add and view expenses.
- **Edit Expenses:** Update existing expense details.
- **Soft Delete:** Move expenses to the deleted expenses list without permanently removing them.
- **Restore Expenses:** Restore previously deleted expenses.
- **Pagination:** Navigate expense records page by page.
- **Input Validation:** Validate expense amounts, including positive values and decimal precision.
- **Monthly Reports:** View spending grouped by category.
- **Monthly Trends:** Visualize spending trends over the last six months.
- **Interactive Charts:** Display expense reports using Recharts.

## Improvements and Bug Fixes

The implementation includes improvements to:

1. Active and deleted expense separation.
2. Expense deletion and recovery workflow.
3. Expense editing functionality.
4. Expense amount validation.
5. Pagination calculations and navigation.
6. Monthly category reporting and spending trends.

## Project Structure

```text
ongrid-hiring-assignment/
│
├── backend/
│   ├── app.py
│   ├── config.py
│   ├── models.py
│   ├── requirements.txt
│   ├── schema.sql
│   └── .env.example
│
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── LICENSE
└── README.md
```

## Getting Started

### Prerequisites

- Python 3
- Node.js and npm
- MySQL Server
- Git

### 1. Clone the repository

```bash
git clone https://github.com/poojadevi-r/ongrid-hiring-assignment.git
cd ongrid-hiring-assignment
```

### 2. Set up the database

Create a MySQL database named `expense_tracker` and configure it using the provided SQL schema.

```sql
CREATE DATABASE expense_tracker;
```

Run the SQL statements in `backend/schema.sql` against this database.

### 3. Configure the backend

Navigate to the backend:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file in the backend directory using `.env.example` as a reference. Configure the required database environment variables:

```env
SECRET_KEY=your_secret_key
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_DATABASE=expense_tracker
```

Do not commit your `.env` file or expose database credentials.

Start the Flask backend using the application's configured entry point.

### 4. Set up the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Testing

The application was tested locally for the implemented expense management workflows, including adding, editing, deleting, restoring, pagination, and reports.

## Assignment Context

This project was completed as part of the **OnGrid Full Stack Developer Intern Assignment**.

The original assignment asks candidates to identify and resolve at least five issues in the frontend and/or backend, demonstrate their approach through a screen-and-camera recording, and submit the assignment through the provided form.

Original repository: [raj454raj/ongrid-hiring-assignment](https://github.com/raj454raj/ongrid-hiring-assignment)

## Application Screenshots

### 1. Expense Tracker Dashboard

![Expense Tracker Dashboard](screenshots/expense-tracker-dashboard.png)

### 2. Monthly Reports

![Monthly Reports](screenshots/Reporting.png)

### 3. Expense List

![Expense List](screenshots/Expense-list.png)

### 4. Restore Deleted Expenses

![Restore Deleted Expenses](screenshots/Restore-List.png)

## Author

**Pooja Devi**

GitHub: [poojadevi-r](https://github.com/poojadevi-r)

---

*This project is an implementation and extension of the original assignment repository. Original project ownership and licensing remain with their respective owners.*