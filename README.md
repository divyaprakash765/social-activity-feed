# Social Activity Feed API

A simple Node.js + Express + MongoDB backend for a social activity feed with:

- Signup / Login
- Posts
- Likes
- Follows
- Block users (hide their posts & activities from your view)
- Roles: `user`, `admin`, `owner`
- Admin can delete users/posts
- Owner can do everything an admin can do, plus create/delete admins
- Global activity wall

## Tech stack

- Node.js, Express
- MongoDB with Mongoose
- JWT auth
- Bcrypt password hashing

## Getting started

```bash
git clone <your-fork-url>
cd social-activity-feed
cp .env.example .env
# edit .env for your Mongo URI and JWT secret

npm install
npm run dev
```

Server runs on http://localhost:4000 by default.

## Roles

- The **first user who signs up** becomes `owner`.
- Everyone else signs up as `user`.
- Owner can promote/demote admins.

## Main endpoints

### Auth

- `POST /api/auth/signup` – body: `{ name, username, email, password }`
- `POST /api/auth/login` – body: `{ emailOrUsername, password }`

Returns `{ token, user }`.

### Users

- `GET /api/users/me` – current profile
- `POST /api/users/:id/follow` – follow user
- `POST /api/users/:id/block` – block user
- `POST /api/users/:id/unblock` – unblock user
- `DELETE /api/users/:id` – **admin/owner** delete user. Activity: `User deleted by Owner/Admin`.

### Posts

- `POST /api/posts` – create post. Activity: `'ABC made a post'`
- `GET /api/posts` – global post feed (filtered by your blocked users)
- `POST /api/posts/:id/like` – like post. Activity: `'PQR liked ABC's post'`
- `POST /api/posts/:id/unlike` – remove the like
- `DELETE /api/posts/:id` – author or admin/owner can delete. Activity: `'Post deleted by Admin/Owner'` when deleted by admin/owner.

### Activities

- `GET /api/activities` – global activity wall:

  - `'ABC made a post'`
  - `'DEF followed ABC'`
  - `'PQR liked ABC's post'`
  - `'User XYZ deleted by Owner'`
  - `'A post was deleted by Admin'`

All activities are filtered by your `blockedUsers` list.

### Admin (owner only)

- `POST /api/admin/admins/:id` – promote user to admin
- `DELETE /api/admin/admins/:id` – demote admin to user

## Postman collection

A Postman collection JSON is included at: `postman_collection.json`.

In Postman:
1. Click **Import**
2. Select **File** and choose `postman_collection.json`
3. Update the `{{baseUrl}}` variable if required (defaults to `http://localhost:4000`).

