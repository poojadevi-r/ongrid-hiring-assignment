
"""
Expense Tracker API — Flask + MySQL
Features:
1. Category management
2. Add, view and delete expenses
3. Soft delete and restore expenses
4. Edit existing expenses
5. Monthly expense reports
6. Six-month spending trend
7. Pagination
"""

from datetime import datetime, date
from decimal import Decimal, InvalidOperation
from calendar import monthrange

from flask import Flask, jsonify, request
from flask_cors import CORS

from config import Config
from models import db, Category, Expense


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    CORS(app)

    with app.app_context():
        db.create_all()

    # ---------------------------------
    # CATEGORY ROUTES
    # ---------------------------------

    @app.route("/api/categories", methods=["GET"])
    def list_categories():
        rows = Category.query.order_by(Category.name).all()

        return jsonify([
            {"id": c.id, "name": c.name}
            for c in rows
        ])

    @app.route("/api/categories", methods=["POST"])
    def create_category():
        data = request.get_json() or {}
        name = (data.get("name") or "").strip()

        if not name:
            return jsonify({"error": "Name required"}), 400

        if Category.query.filter_by(name=name).first():
            return jsonify({"error": "Category already exists"}), 409

        category = Category(name=name)

        db.session.add(category)
        db.session.commit()

        return jsonify({
            "id": category.id,
            "name": category.name
        }), 201

    @app.route("/api/categories/<int:cid>", methods=["DELETE"])
    def delete_category(cid):
        category = db.session.get(Category, cid)

        if not category:
            return jsonify({"error": "Category not found"}), 404

        # Preserve expenses by soft-deleting them.
        Expense.query.filter_by(
            category_id=cid,
            is_deleted=0
        ).update({"is_deleted": 1})

        db.session.delete(category)
        db.session.commit()

        return jsonify({"ok": True})

    # ---------------------------------
    # GET EXPENSES WITH PAGINATION
    # ---------------------------------

    @app.route("/api/expenses", methods=["GET"])
    def list_expenses():
        page = max(1, request.args.get("page", 1, type=int))

        per_page = min(
            max(1, request.args.get("per_page", 10, type=int)),
            50
        )

        query = Expense.query.filter_by(is_deleted=0)

        total = query.count()

        rows = query.order_by(
            Expense.expense_date.desc(),
            Expense.id.desc()
        ).offset(
            (page - 1) * per_page
        ).limit(per_page).all()

        return jsonify({
            "items": [
                {
                    "id": e.id,
                    "category_id": e.category_id,
                    "category_name": (
                        e.category.name if e.category else ""
                    ),
                    "amount": str(e.amount),
                    "description": e.description or "",
                    "expense_date": (
                        e.expense_date.isoformat()
                        if e.expense_date else None
                    )
                }
                for e in rows
            ],
            "page": page,
            "per_page": per_page,
            "total": total
        })

    # ---------------------------------
    # ADD EXPENSE
    # ---------------------------------

    @app.route("/api/expenses", methods=["POST"])
    def create_expense():
        data = request.get_json() or {}

        category_id = data.get("category_id")
        amount = data.get("amount")
        description = data.get("description") or ""
        expense_date = data.get("expense_date")

        if category_id is None or amount is None or not expense_date:
            return jsonify({
                "error": "category_id, amount, expense_date required"
            }), 400

        try:
            category_id = int(category_id)

            if category_id <= 0:
                raise ValueError

        except (ValueError, TypeError):
            return jsonify({"error": "Invalid category ID"}), 400

        if not db.session.get(Category, category_id):
            return jsonify({"error": "Invalid category"}), 400

        try:
            amount_value = Decimal(str(amount))

            if not amount_value.is_finite() or amount_value <= 0:
                return jsonify({
                    "error": "Amount must be greater than zero"
                }), 400

            if amount_value.as_tuple().exponent < -2:
                return jsonify({
                    "error": "Maximum 2 decimal places allowed"
                }), 400

            parsed_date = datetime.strptime(
                expense_date[:10], "%Y-%m-%d"
            ).date()

        except (ValueError, TypeError, InvalidOperation):
            return jsonify({
                "error": "Invalid expense details"
            }), 400

        expense = Expense(
            category_id=category_id,
            amount=str(amount_value),
            description=str(description)[:512],
            expense_date=parsed_date
        )

        db.session.add(expense)
        db.session.commit()

        return jsonify({
            "id": expense.id,
            "category_id": expense.category_id,
            "amount": str(expense.amount),
            "description": expense.description,
            "expense_date": expense.expense_date.isoformat()
        }), 201

    # ---------------------------------
    # EDIT / UPDATE EXPENSE
    # ---------------------------------

    @app.route("/api/expenses/<int:eid>", methods=["PUT"])
    def update_expense(eid):
        expense = Expense.query.filter_by(
            id=eid,
            is_deleted=0
        ).first()

        if not expense:
            return jsonify({
                "error": "Expense not found"
            }), 404

        data = request.get_json() or {}

        category_id = data.get("category_id")
        amount = data.get("amount")
        description = data.get("description") or ""
        expense_date = data.get("expense_date")

        if category_id is None or amount is None or not expense_date:
            return jsonify({
                "error": "All required fields must be provided"
            }), 400

        try:
            category_id = int(category_id)

            if category_id <= 0:
                raise ValueError

            amount_value = Decimal(str(amount))

            if not amount_value.is_finite() or amount_value <= 0:
                return jsonify({
                    "error": "Amount must be greater than zero"
                }), 400

            if amount_value.as_tuple().exponent < -2:
                return jsonify({
                    "error": "Maximum 2 decimal places allowed"
                }), 400

            parsed_date = datetime.strptime(
                expense_date[:10], "%Y-%m-%d"
            ).date()

        except (ValueError, TypeError, InvalidOperation):
            return jsonify({
                "error": "Invalid expense details"
            }), 400

        category = db.session.get(Category, category_id)

        if not category:
            return jsonify({
                "error": "Invalid category"
            }), 400

        expense.category_id = category_id
        expense.amount = str(amount_value)
        expense.description = str(description)[:512]
        expense.expense_date = parsed_date

        db.session.commit()

        return jsonify({
            "message": "Expense updated successfully",
            "id": expense.id
        }), 200

    # ---------------------------------
    # SOFT DELETE EXPENSE
    # ---------------------------------

    @app.route("/api/expenses/<int:eid>", methods=["DELETE"])
    def delete_expense(eid):
        expense = Expense.query.filter_by(
            id=eid,
            is_deleted=0
        ).first()

        if not expense:
            return jsonify({
                "error": "Expense not found"
            }), 404

        expense.is_deleted = 1

        db.session.commit()

        return jsonify({
            "message": "Expense deleted successfully"
        })

    # ---------------------------------
    # GET DELETED EXPENSES
    # ---------------------------------

    @app.route("/api/expenses/deleted", methods=["GET"])
    def list_deleted_expenses():
        expenses = Expense.query.filter_by(
            is_deleted=1
        ).order_by(
            Expense.expense_date.desc(),
            Expense.id.desc()
        ).all()

        return jsonify([
            {
                "id": e.id,
                "category_name": (
                    e.category.name if e.category else ""
                ),
                "amount": str(e.amount),
                "description": e.description or "",
                "expense_date": (
                    e.expense_date.isoformat()
                    if e.expense_date else None
                )
            }
            for e in expenses
        ])

    # ---------------------------------
    # RESTORE DELETED EXPENSE
    # ---------------------------------

    @app.route("/api/expenses/<int:eid>/restore", methods=["PUT"])
    def restore_expense(eid):
        expense = Expense.query.filter_by(
            id=eid,
            is_deleted=1
        ).first()

        if not expense:
            return jsonify({
                "error": "Deleted expense not found"
            }), 404

        if not db.session.get(Category, expense.category_id):
            return jsonify({
                "error": "Original category no longer exists"
            }), 400

        expense.is_deleted = 0

        db.session.commit()

        return jsonify({
            "message": "Expense restored successfully",
            "id": expense.id
        }), 200

    # ---------------------------------
    # MONTHLY REPORT
    # ---------------------------------

    @app.route("/api/reports/monthly", methods=["GET"])
    def report_monthly():
        today = datetime.utcnow().date()

        year = request.args.get("year", today.year, type=int)
        month = request.args.get("month", today.month, type=int)

        try:
            start = date(year, month, 1)
            end = date(year, month, monthrange(year, month)[1])
        except ValueError:
            return jsonify({"error": "Invalid year or month"}), 400

        expenses = Expense.query.filter(
            Expense.expense_date >= start,
            Expense.expense_date <= end,
            Expense.is_deleted == 0
        ).all()

        by_category = {}

        for expense in expenses:
            key = expense.category_id

            if key not in by_category:
                by_category[key] = {
                    "category_id": key,
                    "category_name": (
                        expense.category.name
                        if expense.category else ""
                    ),
                    "total": 0.0
                }

            by_category[key]["total"] += float(expense.amount)

        series = list(by_category.values())

        return jsonify({
            "year": year,
            "month": month,
            "by_category": series,
            "category_totals_for_chart": [
                {
                    "name": item["category_name"],
                    "amt": item["total"]
                }
                for item in series
            ]
        })

    # ---------------------------------
    # SIX MONTH MONTHLY TREND
    # ---------------------------------

    @app.route("/api/reports/monthly-trend", methods=["GET"])
    def report_monthly_trend():
        now = datetime.utcnow().date()

        buckets = []

        for i in range(5, -1, -1):
            total_months = now.year * 12 + now.month - 1 - i

            year = total_months // 12
            month = total_months % 12 + 1

            start = date(year, month, 1)
            end = date(
                year,
                month,
                monthrange(year, month)[1]
            )

            expenses = Expense.query.filter(
                Expense.expense_date >= start,
                Expense.expense_date <= end,
                Expense.is_deleted == 0
            ).all()

            total = sum(
                float(e.amount) for e in expenses
            )

            period = f"{year}-{month:02d}"

            buckets.append({
                "period": period,
                "spend": total,
                "month": period,
                "total": total
            })

        return jsonify({
            "trend_rows": buckets,
            "monthly_series": buckets
        })

    return app


# ---------------------------------
# APPLICATION ENTRY POINT
# ---------------------------------

app = create_app()

if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=5001,
        debug=True
    )
