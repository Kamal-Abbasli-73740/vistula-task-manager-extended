# Vistula Task Manager Extended

**Student ID:** 73740

## Live Application
* **Main App:** https://kamal-abbasli-73740.github.io/vistula-task-manager-extended/
* **Statistics Page:** https://kamal-abbasli-73740.github.io/vistula-task-manager-extended/statistics.html
* **Application Info JSON:** https://kamal-abbasli-73740.github.io/vistula-task-manager-extended/info.json

## Database Structure
The application uses a PostgreSQL database hosted on Supabase with two tables:

1. **`categories`**
   * `id` (`BIGINT`, Primary Key, auto-generated)
   * `name` (`TEXT`, Required)
2. **`tasks`**
   * `id` (`BIGINT`, Primary Key, auto-generated)
   * `title` (`TEXT`, Required)
   * `description` (`TEXT`, Optional)
   * `completed` (`BOOLEAN`, Default `false`)
   * `category_id` (`BIGINT`, Foreign Key referencing `categories.id`)

## Relationship Between Tasks and Categories
There is a **one-to-many (1:N)** relationship between `categories` and `tasks`:
* One category can contain multiple tasks.
* Each task belongs to one category via the `category_id` foreign key column (`ON DELETE SET NULL`).

## Example REST API Requests
All requests are sent to `https://cesjekguzstrkczhicqn.supabase.co/rest/v1` with the public `apikey` header:

* **Get all categories:** `GET /categories?select=*`
* **Create a category:** `POST /categories` with body `{"name": "Urgent"}`
* **Get tasks with category names:** `GET /tasks?select=*,categories(name)`
* **Filter tasks by category:** `GET /tasks?category_id=eq.1`
* **Filter incomplete tasks:** `GET /tasks?completed=eq.false`
* **Update a task (including category):** `PATCH /tasks?id=eq.1` with body `{"category_id": 2}`

## Merged Pull Requests
* **Partner's contribution to this repository (`statistics.html`):** https://github.com/Kamal-Abbasli-73740/vistula-task-manager-extended/pull/1
* **My contribution to partner's repository (`statistics.html`):** https://github.com/vistula-team-project-74025/vistula-task-manager-extended/pull/1
