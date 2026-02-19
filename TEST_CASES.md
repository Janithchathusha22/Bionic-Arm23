# Bionic Arm MERN App - Full Test Cases (Backend + Frontend)

## 1. Scope
This document defines complete test cases for:
- Backend APIs
- Frontend pages and UX flows
- End-to-end business process (order -> admin approval -> payment)
- Regression checks for known issues

## 2. Test Environment
## 2.1 Required services
1. MongoDB running and reachable via `MONGO_URI`
2. Backend API running (`backend`)
3. Frontend app running (`frontend`)

## 2.2 Startup commands
1. Backend:
```bash
cd backend
npm start
```
2. Frontend:
```bash
cd frontend
npm run dev
```

## 2.3 Seed data (recommended)
```bash
cd backend
npm run seed
```

Expected seed users:
- Admin: `admin / admin123`
- User: `john_doe / user123`

## 2.4 Base URLs
- Backend API: `http://localhost:5000/api`
- Frontend: `http://localhost:5173`

## 3. Backend API Test Cases

## 3.1 Authentication & User
| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-AUTH-001 | `/users/register` | POST | Unique username/email | Send valid payload | `201`, `success=true`, token returned |
| BE-AUTH-002 | `/users/register` | POST | Existing username/email | Register duplicate | `400`, duplicate error |
| BE-AUTH-003 | `/users/login` | POST | Valid credentials | Login with username | `200`, token + role returned |
| BE-AUTH-004 | `/users/login` | POST | Valid credentials | Login with email in `username` field | `200`, token returned |
| BE-AUTH-005 | `/users/login` | POST | Invalid password | Login | `401`, invalid credentials |
| BE-AUTH-006 | `/users/profile` | GET | No token | Call endpoint | `401`, access denied |
| BE-AUTH-007 | `/users/profile` | GET | User token | Call endpoint | `200`, user profile returned |
| BE-AUTH-008 | `/users` | GET | User token (not admin) | Call admin list | `403`, admin required |
| BE-AUTH-009 | `/users` | GET | Admin token | Call admin list | `200`, user list returned |
| BE-AUTH-010 | `/users/change-password` | PUT | Logged in user | Send valid current/new password | `200`, success message |

## 3.2 Product APIs
| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-PROD-001 | `/products` | GET | None | Fetch products | `200`, list returned |
| BE-PROD-002 | `/products/featured` | GET | Seeded featured products | Fetch featured | `200`, featured list |
| BE-PROD-003 | `/products/categories` | GET | None | Fetch categories | `200`, categories list |
| BE-PROD-004 | `/products/:id` | GET | Valid product id | Fetch one product | `200`, product returned |
| BE-PROD-005 | `/products/product-id/:productId` | GET | Valid productId | Fetch by productId | `200`, product returned |
| BE-PROD-006 | `/products` | POST | Admin token | Create product with valid payload | `201`, created product |
| BE-PROD-007 | `/products` | POST | User token | Create product | `403`, admin required |
| BE-PROD-008 | `/products/:id` | PUT | Admin token + valid id | Update product fields | `200`, updated product |
| BE-PROD-009 | `/products/:id` | DELETE | Admin token + valid id | Delete product | `200`, success message |
| BE-PROD-010 | `/products/:id/reviews` | POST | User token + valid id | Add review | `201/200`, review saved |

## 3.3 Cart APIs
| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-CART-001 | `/cart` | GET | User token | Fetch empty/new cart | `200`, valid cart object |
| BE-CART-002 | `/cart/add` | POST | User token + valid product | Add quantity 1 | `200`, item added |
| BE-CART-003 | `/cart/add` | POST | User token + invalid product | Add invalid id | `404` or `400` |
| BE-CART-004 | `/cart/update/:productId` | PUT | Item exists | Update quantity | `200`, updated quantity |
| BE-CART-005 | `/cart/remove/:productId` | DELETE | Item exists | Remove item | `200`, item removed |
| BE-CART-006 | `/cart/clear` | DELETE | Cart has items | Clear cart | `200`, cart empty |
| BE-CART-007 | `/cart/count` | GET | User token | Fetch count | `200`, count matches cart |
| BE-CART-008 | `/cart/coupon` | POST | User token + coupon | Apply coupon | `200` or `400` if invalid |
| BE-CART-009 | `/cart/coupon` | DELETE | Coupon applied | Remove coupon | `200`, discount reset |

## 3.4 Order Catalog & Payment Option CRUD
This includes payment option management stored in `OrderCatalog` collection.

| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-CAT-001 | `/orders/catalog` | GET | User token | Fetch catalog | `200`, includes `paymentMethods` |
| BE-CAT-002 | `/orders/admin/catalog` | GET | Admin token | Fetch admin catalog | `200`, full catalog |
| BE-CAT-003 | `/orders/admin/catalog` | PUT | Admin token | Replace `paymentMethods` array | `200`, updated list |
| BE-CAT-004 | `/orders/admin/catalog/paymentMethods` | POST | Admin token | Add one option (`Stripe`) | `201` (or `200` if exists) |
| BE-CAT-005 | `/orders/admin/catalog/paymentMethods/Stripe` | DELETE | Admin token + existing option | Delete option | `200`, removed |
| BE-CAT-006 | `/orders/admin/catalog/:field` | POST | Admin token + invalid field | Add option | `400`, invalid field |
| BE-CAT-007 | `/orders/admin/catalog` | PUT | Admin token + empty array for one field | Update | `400`, at least one option required |
| BE-CAT-008 | `/orders/admin/catalog` | PUT | User token | Update catalog | `403`, admin required |

## 3.5 Order Approval & Payment Workflow
| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-ORD-001 | `/orders` | POST | User token + non-empty cart + valid form values | Create order | `201`, `approvalStatus=pending`, `paymentStatus=not_allowed` |
| BE-ORD-002 | `/orders` | POST | User token + empty cart | Create order | `400`, cart empty message |
| BE-ORD-003 | `/orders/my` | GET | User token | Fetch own orders | `200`, newest first |
| BE-ORD-004 | `/orders/my/:id` | GET | User token + own order id | Fetch one | `200`, order data |
| BE-ORD-005 | `/orders/my/:id` | GET | User token + other user's id | Fetch one | `404` |
| BE-ORD-006 | `/orders/admin/list` | GET | Admin token | Fetch admin queue | `200`, summary counts included |
| BE-ORD-007 | `/orders/admin/notifications` | GET | Admin token | Fetch pending count | `200`, pending count + latest orders |
| BE-ORD-008 | `/orders/admin/:id/approve` | PATCH | Admin token + pending order | Approve with/without note | `200`, `approvalStatus=approved`, `paymentStatus=pending` |
| BE-ORD-009 | `/orders/admin/:id/reject` | PATCH | Admin token + pending order | Reject with/without note | `200`, `approvalStatus=rejected`, `paymentStatus=not_allowed` |
| BE-ORD-010 | `/orders/admin/:id/approve` | PATCH | Admin token + already approved/rejected | Approve again | `400`, only pending allowed |
| BE-ORD-011 | `/orders/:id/pay` | PATCH | User token + approved order + valid paymentMethod | Pay | `200`, `paymentStatus=completed`, reference generated |
| BE-ORD-012 | `/orders/:id/pay` | PATCH | User token + pending order | Pay before approval | `403`, approval required |
| BE-ORD-013 | `/orders/:id/pay` | PATCH | User token + approved + invalid method | Pay | `400`, invalid payment method |

## 3.6 Chatbot & Bionic Dashboard
| TC ID | Endpoint | Method | Preconditions | Steps | Expected |
|---|---|---|---|---|---|
| BE-CHAT-001 | `/chatbot` | GET | None | Fetch chatbot info | `200`, service metadata |
| BE-CHAT-002 | `/chatbot/message` | POST | Valid message | Send chat message | `200`, bot response |
| BE-CHAT-003 | `/chatbot/message` | POST | Empty message | Send invalid message | `400`, validation error |
| BE-BIONIC-001 | `/bionic-arm/dashboard` | GET | None | Fetch dashboard summary | `200`, dashboard payload |

## 4. Frontend Test Cases

## 4.1 Authentication UI
| TC ID | Page | Preconditions | Steps | Expected |
|---|---|---|---|---|
| FE-AUTH-001 | `/register` | None | Fill valid form and submit | Success message; can login |
| FE-AUTH-002 | `/login` | Existing user | Login with valid credentials | Redirect to app, token/user in localStorage |
| FE-AUTH-003 | `/login` | Invalid credentials | Submit invalid password | Error alert shown |
| FE-AUTH-004 | Navbar | Logged in | Click logout | Token removed, UI returns to guest state |

## 4.2 Product & Cart UI
| TC ID | Page | Preconditions | Steps | Expected |
|---|---|---|---|---|
| FE-PROD-001 | `/products` | Backend up | Open page | Product cards render |
| FE-PROD-002 | `/product/:id` | Valid id | Open details | Details render, image fallback works |
| FE-CART-001 | `/products` + `/cart` | Logged in | Add product, open cart | Item appears in cart |
| FE-CART-002 | `/cart` | Cart has item | Increase/decrease quantity | Totals update correctly |
| FE-CART-003 | `/cart` | Cart has item | Remove item | Item removed from list |
| FE-CART-004 | `/cart` | Cart has items | Clear cart | Empty state shown |

## 4.3 Order + Admin Approval UI
| TC ID | Page | Preconditions | Steps | Expected |
|---|---|---|---|---|
| FE-ORD-001 | `/order` | Logged in + empty cart | Open form | Submit button disabled; validation hint shown |
| FE-ORD-002 | `/order` | Logged in + items in cart | Fill all required fields and submit | Success alert; new row appears in `My Orders` |
| FE-ORD-003 | `/admin` Orders tab | Admin logged in | Check queue after user submit | New pending order appears |
| FE-ORD-004 | `/admin` Orders tab | Pending order exists | Click Approve | Status changes to approved |
| FE-ORD-005 | `/admin` Orders tab | Pending order exists | Click Reject | Status changes to rejected |
| FE-ORD-006 | `/order` | Same user as submitted order | Wait up to 10s or click refresh | Status updates automatically/manual refresh works |
| FE-ORD-007 | `/order` | Approved order | Check action column | `Go to Payment` button visible |
| FE-ORD-008 | `/order` | Rejected order | Check action column | `No action` shown |

## 4.4 Payment UI
| TC ID | Page | Preconditions | Steps | Expected |
|---|---|---|---|---|
| FE-PAY-001 | `/payment/:id` | Order approved | Open page | Payment methods dropdown populated from catalog |
| FE-PAY-002 | `/payment/:id` | Order approved | Select method and confirm payment | Success alert; status becomes completed |
| FE-PAY-003 | `/payment/:id` | Order pending | Open page | Shows approval pending message; no pay action |
| FE-PAY-004 | `/payment/:id` | Order completed | Open page | Shows completed message/reference |

## 4.5 Admin Product/User Management UI
| TC ID | Page | Preconditions | Steps | Expected |
|---|---|---|---|---|
| FE-ADM-001 | `/admin` Products | Admin logged in | Add product via modal | Product appears in table |
| FE-ADM-002 | `/admin` Products | Existing product | Edit product | Updated values shown |
| FE-ADM-003 | `/admin` Products | Existing product | Delete product | Product removed |
| FE-ADM-004 | `/admin` Users | Admin logged in | Reset a user password | Success alert shown |
| FE-ADM-005 | `/admin` User Preview mode | Admin page open | Switch to User Preview | Edit actions disabled/read-only hints shown |

## 5. End-to-End Scenarios (Must Pass)

## 5.1 E2E-01: Submit -> Approve -> Pay
1. Login as normal user.
2. Add one product to cart.
3. Open `/order`, fill form, submit.
4. Login as admin in another browser/session and approve order.
5. Return to user `/order`, verify status becomes approved.
6. Open payment and complete payment.
7. Verify final state is `approvalStatus=approved`, `paymentStatus=completed`.

## 5.2 E2E-02: Submit -> Reject
1. User submits order.
2. Admin rejects order with optional note.
3. User sees rejected status and cannot pay.

## 5.3 E2E-03: Payment Method CRUD Impact
1. Admin adds new payment option via admin catalog API.
2. User opens `/payment/:id`.
3. New option appears in dropdown.
4. Admin removes same option.
5. User refreshes payment page and option no longer appears.

## 6. Regression Checklist
| ID | Regression Item | Pass Criteria |
|---|---|---|
| REG-001 | Missing upload image does not crash app | API returns controlled 404 JSON for missing upload path |
| REG-002 | Duplicate index warnings resolved | Startup logs do not show duplicate index warning |
| REG-003 | Mongo deprecation warnings resolved | No `useNewUrlParser`/`useUnifiedTopology` warnings |
| REG-004 | Port conflict handling | If 5000 busy, server retries next port instead of crashing |
| REG-005 | Order submit does not force navigation away | User stays on order page and sees validation/errors |
| REG-006 | Admin/user status sync | Status updates via polling or manual refresh correctly |

## 7. Test Execution Report Template
Use this template for each run:
```text
Date:
Tester:
Environment:
Backend commit:
Frontend commit:

Total Cases:
Passed:
Failed:
Blocked:

Failed Case IDs:
Notes:
```

## 8. Recommended Automation Next Step
1. Backend: add `jest + supertest` integration tests for auth, cart, orders, catalog CRUD.
2. Frontend: add `vitest + react-testing-library` for critical pages.
3. E2E: add `playwright` for submit/approve/pay flow.
