# Bionic Arm - MERN Stack E-Commerce Application

A comprehensive full-stack web application for selling bionic arm prosthetics, built with the MERN stack (MongoDB, Express, React, Node.js).

## Features

### User Features
- **Authentication**: Login/Register with JWT-based authentication
- **Product Browsing**: View products with filtering and search capabilities
- **Shopping Cart**: Add/remove products, update quantities
- **Product Details**: View detailed product information with images and specifications
- **User Profile**: Manage personal information and change password
- **Live Performance**: Watch live demonstrations of products
- **Feedback**: Submit feedback and view testimonials

### Admin Features
- **Dashboard**: Overview of store statistics
- **Product Management**: CRUD operations for products with image upload
- **User Management**: View, activate/deactivate, delete users, reset passwords
- **Order Management**: View and manage customer orders

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Multer** - File upload handling
- **CORS** - Cross-origin resource sharing

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **shadcn/ui** - UI components
- **React Router** - Navigation
- **Axios** - HTTP client
- **Lucide React** - Icons

## Project Structure

```
bionic-arm-app/
├── backend/
│   ├── config/
│   │   └── db.js              # Database configuration
│   ├── controllers/
│   │   ├── userController.js  # User-related operations
│   │   ├── productController.js # Product-related operations
│   │   └── cartController.js  # Cart-related operations
│   ├── middleware/
│   │   ├── auth.js            # Authentication middleware
│   │   ├── errorHandler.js    # Error handling
│   │   └── upload.js          # File upload middleware
│   ├── models/
│   │   ├── User.js            # User model
│   │   ├── Product.js         # Product model
│   │   └── Cart.js            # Cart model
│   ├── routes/
│   │   ├── userRoutes.js      # User routes
│   │   ├── productRoutes.js   # Product routes
│   │   └── cartRoutes.js      # Cart routes
│   ├── utils/
│   │   └── seedData.js        # Database seeding
│   ├── uploads/               # Uploaded files
│   ├── .env                   # Environment variables
│   ├── package.json
│   └── server.js              # Main server file
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── layout/        # Layout components
    │   │   └── ui/            # UI components
    │   ├── contexts/
    │   │   ├── AuthContext.tsx # Authentication context
    │   │   └── CartContext.tsx # Cart context
    │   ├── pages/
    │   │   ├── admin/         # Admin pages
    │   │   └── ...            # Public pages
    │   ├── services/
    │   │   └── api.ts         # API services
    │   ├── types/
    │   │   └── index.ts       # TypeScript types
    │   ├── App.tsx
    │   └── main.tsx
    ├── package.json
    └── vite.config.ts
```

## Admin Credentials

After running the seed script, the following admin account will be created:

- **Username**: `admin`
- **Email**: `admin@bionicarm.com`
- **Password**: `admin123`
- **Role**: `admin`

## Default User Account

A sample user account is also created:

- **Username**: `john_doe`
- **Email**: `john@example.com`
- **Password**: `user123`
- **Role**: `user`

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- MongoDB (running locally or MongoDB Atlas)
- npm or yarn

### Step 1: Clone and Navigate
```bash
cd bionic-arm-app
```

### Step 2: Setup Backend
```bash
cd backend
npm install
```

### Step 3: Configure Environment Variables
The `.env` file is already configured for local development:
```env
NODE_ENV=development
PORT=5000
HOST=localhost
MONGODB_URI=mongodb://localhost:27017/bionicarm
JWT_SECRET=bionic-arm-secret-key-2024-secure-jwt-token-change-in-production
```

### Step 4: Seed the Database
```bash
npm run seed
```

### Step 5: Start Backend Server
```bash
npm run dev
```
The backend will run on `http://localhost:5000`

### Step 6: Setup Frontend (New Terminal)
```bash
cd ../frontend
npm install
```

### Step 7: Start Frontend Development Server
```bash
npm run dev
```
The frontend will run on `http://localhost:5173`

## API Endpoints

### Authentication
- `POST /api/users/register` - Register new user
- `POST /api/users/login` - Login user
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `PUT /api/users/change-password` - Change password

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get single product
- `GET /api/products/featured` - Get featured products
- `POST /api/products` - Create product (Admin only)
- `PUT /api/products/:id` - Update product (Admin only)
- `DELETE /api/products/:id` - Delete product (Admin only)

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart/add` - Add item to cart
- `PUT /api/cart/update/:productId` - Update cart item quantity
- `DELETE /api/cart/remove/:productId` - Remove item from cart
- `DELETE /api/cart/clear` - Clear cart

## Pages

### Public Pages
- **Home** (`/`) - Landing page with featured products
- **Products** (`/products`) - Product listing with filters
- **Product Detail** (`/products/:id`) - Individual product page
- **Live Performance** (`/live-performance`) - Live demo streams
- **Feedback** (`/feedback`) - Customer feedback and testimonials
- **Login** (`/login`) - User authentication
- **Register** (`/register`) - User registration

### Protected Pages
- **Cart** (`/cart`) - Shopping cart
- **Profile** (`/profile`) - User profile management

### Admin Pages
- **Dashboard** (`/admin`) - Admin overview
- **Products** (`/admin/products`) - Product management
- **Add Product** (`/admin/products/add`) - Create new product
- **Edit Product** (`/admin/products/edit/:id`) - Edit product
- **Users** (`/admin/users`) - User management

## Default Password for New Users

When an admin creates a new user, the default password is: **user123**

Users can change their password after logging in through their profile page.

## Security Features

- JWT-based authentication
- Password hashing with bcrypt (12 rounds)
- Role-based access control (RBAC)
- Protected routes on both frontend and backend
- Input validation and sanitization
- File upload restrictions (images only, max 5MB)

## Additional Features

- Responsive design for mobile and desktop
- Image upload for products
- Cart persistence
- Real-time stock checking
- Coupon code system (placeholder)
- Product reviews and ratings
- Search and filter functionality

## Development

### Backend Development
```bash
cd backend
npm run dev  # Uses nodemon for auto-restart
```

### Frontend Development
```bash
cd frontend
npm run dev  # Uses Vite for fast HMR
```

### Build for Production
```bash
cd frontend
npm run build
```

## Troubleshooting

### MongoDB Connection Issues
- Ensure MongoDB is running: `mongod`
- Check connection string in `.env`
- Verify network access if using MongoDB Atlas

### Port Already in Use
- Backend: Change `PORT` in `.env`
- Frontend: Vite will automatically find an available port

### CORS Issues
- Backend CORS is configured for `localhost:3000`, `localhost:5173`, and `localhost:4173`
- Add additional origins in `backend/server.js` if needed

## License

MIT License

## Support

For support, email support@bionicarm.com or visit our website.
